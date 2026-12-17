/* Coverage engine shared by the page and the offline placement script.
   A floor cell counts as seen by a camera when it is inside the lens frustum, within range,
   and the straight line from the lens to the cell (at the analysis height) clears every wall and equipment box. */
(function (root) {
  var E = {};
  E.CELL = 0.5;
  E.RESW = 2688;          // horizontal pixels of the assumed 4 MP camera
  E.FISH_D = 2048;        // image circle diameter in pixels for the 360° option
  E.LENS = {
    '2.8': { n: '2.8 mm', hf: 103, vf: 55 },
    '4': { n: '4 mm', hf: 84, vf: 45 },
    '6': { n: '6 mm', hf: 52, vf: 28 },
    'fish': { n: '360°', hf: 360, vf: 180 }
  };
  E.DORI = [[250, 'تعريف'], [125, 'تمييز'], [62.5, 'ملاحظة'], [25, 'كشف']];
  var D2R = Math.PI / 180;

  E.init = function (M) {
    E.M = M; E.NX = Math.ceil(M.W / E.CELL); E.NY = Math.ceil(M.H / E.CELL);
  };

  E.zoneAt = function (x, y) {
    var Z = E.M.zones;
    for (var i = 0; i < Z.length; i++) if (x >= Z[i][2] && x < Z[i][4] && y >= Z[i][3] && y < Z[i][5]) return i;
    return -1;
  };

  // heights: {cat: h}; t: analysis height. Returns occluders and the per-cell zone index (-1 = not assessed).
  // objects: [{cat,x1,y1,x2,y2,h?}], walls: [[x1,y1,x2,y2,kind]]
  E.build = function (heights, t, objects, walls) {
    var M = E.M, boxes = [], NX = E.NX, NY = E.NY, i, j;
    objects.forEach(function (o) {
      var h = (o.h != null && o.h !== '') ? +o.h : heights[o.cat];
      if (h > t + 0.05) boxes.push([Math.min(o.x1, o.x2), Math.min(o.y1, o.y2), Math.max(o.x1, o.x2), Math.max(o.y1, o.y2), h]);
    });
    var cellZone = new Int8Array(NX * NY);
    for (j = 0; j < NY; j++) for (i = 0; i < NX; i++) {
      var x = (i + 0.5) * E.CELL, y = (j + 0.5) * E.CELL, z = E.zoneAt(x, y);
      if (z >= 0 && M.skipZones[M.zones[z][0]]) z = -1;
      if (z >= 0) for (var k = 0; k < boxes.length; k++) {
        var b = boxes[k];
        if (x > b[0] && x < b[2] && y > b[1] && y < b[3]) { z = -1; break; }
      }
      cellZone[j * NX + i] = z;
    }
    return { walls: walls, boxes: boxes, cellZone: cellZone, t: t };
  };

  function blocked(cx, cy, ch, px, py, t, occ) {
    var dx = px - cx, dy = py - cy, W = occ.walls, B = occ.boxes, i;
    for (i = 0; i < W.length; i++) {
      var w = W[i], ex = w[2] - w[0], ey = w[3] - w[1];
      var den = dx * ey - dy * ex;
      if (den === 0) continue;
      var s = ((w[0] - cx) * ey - (w[1] - cy) * ex) / den;
      if (s <= 0.001 || s >= 0.999) continue;
      var u = ((w[0] - cx) * dy - (w[1] - cy) * dx) / den;
      if (u >= 0 && u <= 1) return true;
    }
    for (i = 0; i < B.length; i++) {
      var b = B[i], s0 = 0, s1 = 1, a, c, tmp;
      if (dx !== 0) { a = (b[0] - cx) / dx; c = (b[2] - cx) / dx; if (a > c) { tmp = a; a = c; c = tmp; } if (a > s0) s0 = a; if (c < s1) s1 = c; }
      else if (cx <= b[0] || cx >= b[2]) continue;
      if (s0 >= s1) continue;
      if (dy !== 0) { a = (b[1] - cy) / dy; c = (b[3] - cy) / dy; if (a > c) { tmp = a; a = c; c = tmp; } if (a > s0) s0 = a; if (c < s1) s1 = c; }
      else if (cy <= b[1] || cy >= b[3]) continue;
      if (s0 >= s1 - 1e-9) continue;
      var zlow = ch > t ? ch + (t - ch) * s1 : ch + (t - ch) * s0;
      if (zlow < b[4] - 0.02) return true;
    }
    return false;
  }
  E.blocked = blocked;

  // Returns Float32Array of pixel density (px/m) per cell, 0 where the camera does not see the cell.
  E.camMask = function (cam, occ) {
    var NX = E.NX, NY = E.NY, out = new Float32Array(NX * NY), t = occ.t, C = E.CELL;
    var L = E.LENS[cam.lens] || E.LENS['2.8'], R = cam.range, ch = cam.h;
    if (ch <= t + 0.2) return out;
    var i0 = Math.max(0, Math.floor((cam.x - R) / C)), i1 = Math.min(NX - 1, Math.ceil((cam.x + R) / C));
    var j0 = Math.max(0, Math.floor((cam.y - R) / C)), j1 = Math.min(NY - 1, Math.ceil((cam.y + R) / C));
    var fish = cam.lens === 'fish';
    var yaw = cam.yaw * D2R, tl = cam.tilt * D2R;
    var fx = Math.cos(tl) * Math.cos(yaw), fy = Math.cos(tl) * Math.sin(yaw), fz = -Math.sin(tl);
    var rx = Math.sin(yaw), ry = -Math.cos(yaw);
    var ux = Math.sin(tl) * Math.cos(yaw), uy = Math.sin(tl) * Math.sin(yaw), uz = Math.cos(tl);
    var th = Math.tan(L.hf / 2 * D2R), tv = Math.tan(L.vf / 2 * D2R), dz = t - ch;
    for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++) {
      var px = (i + 0.5) * C, py = (j + 0.5) * C, dx = px - cam.x, dy = py - cam.y;
      var d3 = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d3 > R) continue;
      var ppm;
      if (fish) {
        if (Math.sqrt(dx * dx + dy * dy) > -dz * Math.tan(80 * D2R)) continue;
        ppm = E.FISH_D / Math.PI / d3;
      } else {
        var z = dx * fx + dy * fy + dz * fz;
        if (z < 0.3) continue;
        var xc = dx * rx + dy * ry, yc = dx * ux + dy * uy + dz * uz;
        if (Math.abs(xc) > z * th || Math.abs(yc) > z * tv) continue;
        ppm = E.RESW / (2 * z * th);
      }
      if (blocked(cam.x, cam.y, ch, px, py, t, occ)) continue;
      out[j * NX + i] = ppm;
    }
    return out;
  };

  // masks: array of Float32Array. Returns best ppm, camera count per cell and totals.
  E.combine = function (masks, occ, minPpm) {
    var n = E.NX * E.NY, best = new Float32Array(n), cnt = new Uint8Array(n), a = E.CELL * E.CELL;
    for (var m = 0; m < masks.length; m++) { var k = masks[m]; for (var i = 0; i < n; i++) if (k[i] >= minPpm) { cnt[i]++; if (k[i] > best[i]) best[i] = k[i]; } }
    var Z = E.M.zones, zs = Z.map(function () { return { total: 0, cov: 0, cov2: 0 }; }), tot = 0, cov = 0, cov2 = 0;
    var q = [0, 0, 0, 0];
    for (i = 0; i < n; i++) {
      var z = occ.cellZone[i]; if (z < 0) continue;
      tot += a; zs[z].total += a;
      if (cnt[i]) { cov += a; zs[z].cov += a; for (var d = 0; d < 4; d++) if (best[i] >= E.DORI[d][0]) { q[d] += a; break; } }
      if (cnt[i] > 1) { cov2 += a; zs[z].cov2 += a; }
    }
    return { best: best, cnt: cnt, total: tot, cov: cov, cov2: cov2, zones: zs, q: q };
  };

  // Connected uncovered patches (4-neighbour), at least minArea m2.
  E.blind = function (res, occ, minArea) {
    var NX = E.NX, NY = E.NY, n = NX * NY, seen = new Uint8Array(n), out = [], a = E.CELL * E.CELL;
    for (var s = 0; s < n; s++) {
      if (seen[s] || occ.cellZone[s] < 0 || res.cnt[s]) continue;
      var st = [s], c = 0, sx = 0, sy = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, zc = {};
      seen[s] = 1;
      while (st.length) {
        var k = st.pop(), i = k % NX, j = (k - i) / NX; c++; sx += i; sy += j;
        if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j;
        zc[occ.cellZone[k]] = (zc[occ.cellZone[k]] || 0) + 1;
        var nb = [i > 0 ? k - 1 : -1, i < NX - 1 ? k + 1 : -1, j > 0 ? k - NX : -1, j < NY - 1 ? k + NX : -1];
        for (var q = 0; q < 4; q++) { var m = nb[q]; if (m >= 0 && !seen[m] && occ.cellZone[m] >= 0 && !res.cnt[m]) { seen[m] = 1; st.push(m); } }
      }
      if (c * a >= minArea) {
        var bz = -1, bc = 0; for (var z in zc) if (zc[z] > bc) { bc = zc[z]; bz = +z; }
        out.push({ area: c * a, x: (sx / c + 0.5) * E.CELL, y: (sy / c + 0.5) * E.CELL, x0: x0 * E.CELL, x1: (x1 + 1) * E.CELL, y0: y0 * E.CELL, y1: (y1 + 1) * E.CELL, zone: bz });
      }
    }
    out.sort(function (p, q) { return q.area - p.area; });
    return out;
  };

  E.gridRef = function (x, y) {
    var M = E.M, bi = 0, bj = 0, i;
    for (i = 0; i < M.GX.length; i++) if (Math.abs(M.GX[i] - x) < Math.abs(M.GX[bi] - x)) bi = i;
    for (i = 0; i < M.GY.length; i++) if (Math.abs(M.GY[i] - y) < Math.abs(M.GY[bj] - y)) bj = i;
    return M.GXL[bi] + '-' + M.GYL[bj];
  };

  root.ENGINE = E;
  if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
