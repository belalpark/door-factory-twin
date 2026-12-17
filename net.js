/* Network plan for the camera layout: which cabinet each camera goes to, cable and conduit quantities.
   Shared by the page and the offline scripts. All lengths in metres; positions use the plan's metres.
   Routing model (an estimate, stated on the page):
   - cables run in conduit at tray height, along straight lines parallel to the walls (Manhattan distance);
   - each run = horizontal path + rise from the cabinet to the tray + drop from the tray to the camera
     + service loops at both ends, then a waste allowance;
   - the conduit of one cabinet follows a rectilinear minimum spanning tree over its camera points;
     a stretch that carries more cables than one conduit holds gets another conduit beside it. */
(function (root) {
  var N = {};
  N.P = {
    cabH: 2.0,        // cabinet height above the floor (wall-mounted 2U)
    trayH: 5.0,       // height the conduit runs at (under the roof steel)
    slackCab: 3.0,    // service loop inside the cabinet
    slackCam: 1.5,    // service loop at the camera
    waste: 0.10,      // cutting and routing allowance
    maxRun: 90,       // Cat6 permanent link limit (100 m channel incl. patch cords)
    maxPerCab: 24,    // one 1U PoE switch + one 1U patch panel in a 2U cabinet
    box: 305,         // one Cat6 box
    conduitCap: 24,   // Cat6 cables a 2-inch flexible conduit takes at a safe fill
    fiberSlack: 10,   // fibre service loop each end
    poeW: 8           // watts per camera, infrared on
  };
  function man(a, b) { return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]); }
  N.man = man;
  N.runLen = function (cam, cab, P) {
    P = P || N.P;
    var h = man([cam.x, cam.y], cab) + (P.trayH - P.cabH) + Math.abs(P.trayH - (cam.h || P.trayH)) + P.slackCab + P.slackCam;
    return h * (1 + P.waste);
  };
  // Cabinet positions to choose from: column lines and the inside face of walls, away from ovens and unknown rooms.
  N.candidates = function (M, objects, dust, clear) {
    var out = [], seen = {};
    function ok(x, y) {
      if (x < 0.3 || y < 0.3 || x > M.W - 0.3 || y > M.H - 0.3) return false;
      for (var i = 0; i < objects.length; i++) { var o = objects[i]; if (x > Math.min(o.x1, o.x2) - 0.3 && x < Math.max(o.x1, o.x2) + 0.3 && y > Math.min(o.y1, o.y2) - 0.3 && y < Math.max(o.y1, o.y2) + 0.3) return false; }
      for (var j = 0; j < dust.length; j++) { var b = dust[j], dx = Math.max(Math.min(b.x1, b.x2) - x, 0, x - Math.max(b.x1, b.x2)), dy = Math.max(Math.min(b.y1, b.y2) - y, 0, y - Math.max(b.y1, b.y2)); if (Math.hypot(dx, dy) < clear) return false; }
      for (var z = 0; z < M.zones.length; z++) { var Z = M.zones[z]; if (Z[0] === 'sr' && x >= Z[2] && x <= Z[4] && y >= Z[3] && y <= Z[5]) return false; }
      return true;
    }
    function add(x, y, kind) { var k = Math.round(x * 2) + ',' + Math.round(y * 2); if (seen[k] || !ok(x, y)) return; seen[k] = 1; out.push([+x.toFixed(2), +y.toFixed(2), kind]); }
    M.GX.forEach(function (gx) { M.GY.forEach(function (gy) { add(gx, gy, 'col'); }); });
    M.walls.forEach(function (w) {
      var L = Math.hypot(w[2] - w[0], w[3] - w[1]); if (L < 1) return;
      var ux = (w[2] - w[0]) / L, uy = (w[3] - w[1]) / L, n = Math.max(1, Math.round(L / 4));
      for (var k = 0; k <= n; k++) { var s = Math.min(L - 0.5, Math.max(0.5, k * L / n));
        [1, -1].forEach(function (side) { add(w[0] + ux * s - uy * side * 0.3, w[1] + uy * s + ux * side * 0.3, 'wall'); }); }
    });
    return out;
  };
  // Nearest-cabinet assignment, then move cameras off any cabinet over capacity (smallest extra length first).
  N.assign = function (cams, cabs, P) {
    P = P || N.P;
    var a = cams.map(function (c) { var best = 0, bl = 1e9; cabs.forEach(function (cb, i) { var l = N.runLen(c, cb, P); if (l < bl) { bl = l; best = i; } }); return best; });
    for (var guard = 0; guard < 200; guard++) {
      var cnt = cabs.map(function () { return 0; }); a.forEach(function (i) { cnt[i]++; });
      var over = cnt.findIndex(function (n) { return n > P.maxPerCab; }); if (over < 0) break;
      var bestC = -1, bestTo = -1, bestD = 1e9;
      cams.forEach(function (c, ci) { if (a[ci] !== over) return; var base = N.runLen(c, cabs[over], P);
        cabs.forEach(function (cb, j) { if (j === over || cnt[j] >= P.maxPerCab) return; var d = N.runLen(c, cb, P) - base; if (d < bestD) { bestD = d; bestC = ci; bestTo = j; } }); });
      if (bestC < 0) break; a[bestC] = bestTo;
    }
    return a;
  };
  N.mainIndex = function (cabs, server) { var m = 0; cabs.forEach(function (c, i) { if (man(c, server) < man(cabs[m], server)) m = i; }); return m; };
  N.fiberLen = function (a, b, P) { P = P || N.P; return (man(a, b) + 2 * (P.trayH - P.cabH) + 2 * P.fiberSlack) * (1 + P.waste); };
  N.cost = function (cams, cabs, server, P) {
    P = P || N.P; var a = N.assign(cams, cabs, P), t = 0, cnt = cabs.map(function () { return 0; });
    cams.forEach(function (c, i) { var l = N.runLen(c, cabs[a[i]], P); t += l; if (l > P.maxRun) t += 1000 + 50 * (l - P.maxRun); cnt[a[i]]++; });
    cnt.forEach(function (n) { if (n > P.maxPerCab) t += 5000; if (n === 0) t += 300; });
    var m = N.mainIndex(cabs, server); cabs.forEach(function (c, i) { t += 0.25 * N.fiberLen(i === m ? server : cabs[m], c, P); });
    return t;
  };
  // Choose k cabinet positions: several starts, then swap each cabinet for any candidate while that lowers the cost.
  N.optimize = function (cams, cands, k, server, P, starts) {
    P = P || N.P; starts = starts || 12; var best = null, bestCost = 1e18, seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var s = 0; s < starts; s++) {
      var cur = [];
      // spread starting points: k-means++ style on camera positions, snapped to the nearest candidate
      var first = cams[Math.floor(rnd() * cams.length)]; cur.push(nearestCand([first.x, first.y]));
      while (cur.length < k) {
        var d = cams.map(function (c) { return Math.min.apply(null, cur.map(function (cb) { return man([c.x, c.y], cb); })); }), tot = d.reduce(function (x, y) { return x + y * y; }, 0), r = rnd() * tot, i = 0;
        for (; i < d.length - 1; i++) { r -= d[i] * d[i]; if (r <= 0) break; }
        cur.push(nearestCand([cams[i].x, cams[i].y]));
      }
      var cost = N.cost(cams, cur, server, P), improved = true, it = 0;
      while (improved && it++ < 40) {
        improved = false;
        for (var j = 0; j < k; j++) for (var q = 0; q < cands.length; q++) {
          var trial = cur.slice(); trial[j] = cands[q]; var tc = N.cost(cams, trial, server, P);
          if (tc < cost - 1e-6) { cost = tc; cur = trial; improved = true; }
        }
      }
      if (cost < bestCost) { bestCost = cost; best = cur; }
    }
    function nearestCand(p) { var b = cands[0], bd = 1e9; cands.forEach(function (c) { var d = man(c, p); if (d < bd) { bd = d; b = c; } }); return b; }
    return best.map(function (c) { return [c[0], c[1]]; });
  };
  // Rectilinear minimum spanning tree over the cabinet and its camera points; returns edges with the cables each carries.
  N.tree = function (cab, pts) {
    var nodes = [cab].concat(pts.map(function (p) { return [p.x, p.y, p.n]; })), n = nodes.length, inT = [true], par = [-1], dist = [0];
    for (var i = 1; i < n; i++) { inT[i] = false; dist[i] = man(nodes[i], nodes[0]); par[i] = 0; }
    for (var step = 1; step < n; step++) {
      var b = -1, bd = 1e18; for (var v = 1; v < n; v++) if (!inT[v] && dist[v] < bd) { bd = dist[v]; b = v; }
      inT[b] = true; for (var w = 1; w < n; w++) if (!inT[w]) { var d = man(nodes[w], nodes[b]); if (d < dist[w]) { dist[w] = d; par[w] = b; } }
    }
    var load = nodes.map(function (nd, i) { return i ? nd[2] : 0; }), order = [];
    // accumulate cable counts from the leaves up
    var depth = nodes.map(function (_, i) { var d = 0, c = i; while (par[c] >= 0) { c = par[c]; d++; } return d; });
    order = nodes.map(function (_, i) { return i; }).sort(function (x, y) { return depth[y] - depth[x]; });
    order.forEach(function (i) { if (par[i] >= 0) load[par[i]] += load[i]; });
    var edges = []; for (var e = 1; e < n; e++) edges.push({ a: nodes[par[e]], b: nodes[e], len: man(nodes[par[e]], nodes[e]), cables: load[e] });
    return edges;
  };
  function pack(runs, box) { var bins = []; runs.slice().sort(function (x, y) { return y - x; }).forEach(function (r) { for (var i = 0; i < bins.length; i++) if (bins[i] >= r) { bins[i] -= r; return; } bins.push(box - r); }); return bins.length; }
  // Smallest switch that leaves two spare ports; a 2U cabinet holds a 24-port patch panel, so up to 24 cameras take a 24-port switch.
  N.switchFor = function (n) { var need = n + 2; if (need <= 8) return 8; if (need <= 16) return 16; if (n <= 24) return 24; return 48; };
  // Full plan for given cabinets and server.
  N.plan = function (cams, cabs, server, P) {
    P = P || N.P;
    var a = N.assign(cams, cabs, P), main = N.mainIndex(cabs, server), runs = [], per = [];
    cabs.forEach(function (cb, i) {
      var mine = cams.filter(function (c, ci) { return a[ci] === i; }), rl = mine.map(function (c) { return N.runLen(c, cb, P); });
      var pts = {}; mine.forEach(function (c) { var k = c.x.toFixed(1) + ',' + c.y.toFixed(1); if (!pts[k]) pts[k] = { x: c.x, y: c.y, h: c.h, n: 0 }; pts[k].n++; });
      var plist = Object.keys(pts).map(function (k) { return pts[k]; }), edges = N.tree(cb, plist), cond = 0, maxLoad = 0;
      edges.forEach(function (e) { cond += e.len * Math.max(1, Math.ceil(e.cables / P.conduitCap)); maxLoad = Math.max(maxLoad, e.cables); });
      cond += (P.trayH - P.cabH); plist.forEach(function (p) { cond += Math.abs(P.trayH - (p.h || P.trayH)) + 0.5; });
      cond *= (1 + P.waste);
      runs = runs.concat(rl);
      per.push({ i: i, pos: cb, main: i === main, cams: mine.map(function (c) { return c.id; }), n: mine.length, runs: rl, cable: rl.reduce(function (x, y) { return x + y; }, 0),
        maxRun: rl.length ? Math.max.apply(null, rl) : 0, over: rl.filter(function (l) { return l > P.maxRun; }).length, conduit: cond, edges: edges, maxLoad: maxLoad,
        sw: N.switchFor(mine.length), sfp: i === main ? cabs.length : 1, poe: mine.length * P.poeW });
    });
    var fibers = []; cabs.forEach(function (cb, i) { if (i !== main) fibers.push({ from: i, to: main, len: N.fiberLen(cb, cabs[main], P) }); });
    fibers.push({ from: main, to: 'server', len: N.fiberLen(cabs[main], server, P) });
    var fiberConduit = fibers.reduce(function (t, f) { return t + (f.len / (1 + P.waste) - 2 * P.fiberSlack) * (1 + P.waste); }, 0);
    var cable = runs.reduce(function (x, y) { return x + y; }, 0);
    return { assign: a, main: main, per: per, fibers: fibers, P: P,
      totals: { cams: cams.length, ext: cams.filter(function (c) { return c.ext; }).length, cabs: cabs.length, cable: cable, boxes: pack(runs, P.box),
        conduitCam: per.reduce(function (t, c) { return t + c.conduit; }, 0), conduitFiber: fiberConduit,
        fiber: fibers.reduce(function (t, f) { return t + f.len; }, 0), sfp: 2 * fibers.length, maxRun: runs.length ? Math.max.apply(null, runs) : 0,
        over: runs.filter(function (l) { return l > P.maxRun; }).length } };
  };
  root.NET = N;
  if (typeof module !== 'undefined') module.exports = N;
})(typeof window !== 'undefined' ? window : globalThis);
