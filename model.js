/* Factory model: coordinates in metres, origin at the SW corner of the dimensioned outline (x east, y north).
   Walls and equipment boxes were read from factory1.dwg; names and heights are assumptions (the drawing has no labels). */
(function (root) {
  var M = {};
  M.W = 135.45; M.H = 40.15;
  M.GX = [0.12, 8.6, 33.95, 42.4, 50.85, 59.3, 67.75, 76.2, 84.65, 93.1, 101.55, 110.0, 118.45, 126.9, 135.35];
  M.GY = [0.14, 6.4, 20.13, 25.65, 30.68, 35.71, 40.02];
  M.GXL = 'ABCDEFGHIJKLMNO'.split(''); M.GYL = ['1', '2', '3', '4', '5', '6', '7'];

  // Full-height walls [x1,y1,x2,y2,kind]  kind: p perimeter, i interior
  M.walls = [
    [0, 0, 135.45, 0, 'p'], [135.45, 0, 135.45, 40.15, 'p'], [0, 40.15, 135.45, 40.15, 'p'],
    [0, 0, 0, 17.2, 'p'], [0, 23.0, 0, 40.15, 'p'],
    // south-west workshop
    [8.5, 17.2, 34.0, 17.2, 'i'], [34.0, 0, 34.0, 17.2, 'i'],
    // office block
    [0, 26.0, 8.5, 26.0, 'i'], [10.6, 26.0, 12.9, 26.0, 'i'],
    [17.0, 30.4, 17.0, 34.6, 'i'], [17.0, 35.5, 17.0, 36.3, 'i'], [17.0, 37.3, 17.0, 40.15, 'i'],
    [0, 35.6, 5.2, 35.6, 'i'], [6.2, 35.6, 8.5, 35.6, 'i'], [11.5, 35.6, 17.0, 35.6, 'i'],
    [8.5, 35.6, 8.5, 40.15, 'i'], [11.5, 35.6, 11.5, 40.15, 'i'],
    // unnamed enclosed area on the south wall
    [67.8, 5.5, 93.2, 5.5, 'i'], [67.8, 0, 67.8, 5.5, 'i'], [93.2, 0, 93.2, 5.5, 'i'], [72.9, 0, 72.9, 5.5, 'i'],
    // hall partitions drawn in blue on the 17 Dec sheet, confirmed by Belal as walls
    [12.9, 30.4, 12.9, 35.6, 'i'], [7.8, 30.4, 12.9, 30.4, 'i'],
    // office rooms seen on site (Belal's videos, 18 Dec 2026). kind o: office wall, g: glass above a 1 m panel,
    // f: frosted glass. Glass counts as a wall for coverage: at night a camera's infrared reflects on it, and a
    // camera is not planned to watch through it. Doors and the cabin's window side are estimates from the videos.
    // the glass office south-east of the office block (camera 8's room): glass to the hall and the corridor, frosted to the west
    [12.9, 26.0, 17.0, 26.0, 'g'], [17.0, 26.0, 17.0, 28.2, 'g'], [17.0, 29.2, 17.0, 30.4, 'g'],
    [12.9, 30.4, 16.3, 30.4, 'g'], [12.9, 26.0, 12.9, 30.4, 'f'],
    // the manager's office cabin, B01 in the drawing (camera 32's room): windows along the hall side. In the video
    // (IMG_0415) the black glass door stands beside the desk at one end of the window wall; which end is not visible,
    // so the east end is an estimate shared with the Blender room (tools: rooms_bl.py)
    [25.3, 38.4, 37.0, 38.4, 'o'], [25.3, 32.5, 25.3, 38.4, 'o'], [37.0, 32.5, 37.0, 38.4, 'o'],
    [25.3, 32.5, 35.3, 32.5, 'g'], [36.3, 32.5, 37.0, 32.5, 'g']
  ];
  // the U-shaped stair (Belal's video IMG_0418, 18 Dec 2026): the lower flight starts at the hall on the east side and
  // rises north to a landing at the north wall; the upper flight comes back south on the west side to a floor above
  // the offices, which the twin does not model. Heights are estimates: landing 1.8 m, upper floor 3.6 m.
  // [x1, y1, x2, y2, direction of rise n|s, z from, z to, steps]
  M.stairs = [
    [10.1, 35.6, 11.3, 38.4, 'n', 0, 1.8, 10],
    [8.6, 38.4, 11.3, 40.0, 'n', 1.8, 1.8, 1],
    [8.6, 35.6, 9.85, 38.4, 's', 1.8, 3.6, 10]
  ];
  // rooms with a ceiling: a camera inside is mounted under it
  M.rooms = [
    ['B01', 'مكتب المدير', 25.3, 32.5, 37.0, 38.4, 3.0],
    ['OF5', 'المكتب الزجاجي', 12.9, 26.0, 17.0, 30.4, 3.0]
  ];
  M.roomAt = function (x, y) {
    for (var i = 0; i < M.rooms.length; i++) { var r = M.rooms[i]; if (x >= r[2] && x <= r[4] && y >= r[3] && y <= r[5]) return r; }
    return null;
  };
  // objects that became something else and must not come back from an old saved copy
  // furniture of the two offices [x1,y1,x2,y2,z1,z2,colour], exported from the Blender rooms (rooms_bl.py --view export).
  // Drawn from the site videos: what stands there is real, where exactly it stands is an estimate.
  M.furn = [
    [34.45, 34.5, 35.35, 36.5, 0.72, 0.77, '#e9e7e2'], [34.45, 34.5, 35.35, 34.57, 0, 0.72, '#a8521f'], [34.45, 36.43, 35.35, 36.5, 0, 0.72, '#a8521f'], [35.35, 34.5, 36.35, 35.0, 0.7, 0.74, '#e9e7e2'],
    [35.65, 35.25, 36.13, 35.75, 0.44, 0.53, '#7a3a1c'], [36.13, 35.27, 36.2, 35.73, 0.56, 1.2, '#7a3a1c'], [33.52, 34.75, 34.0, 35.25, 0.44, 0.53, '#6f757e'], [33.45, 34.77, 33.52, 35.23, 0.56, 1.02, '#6f757e'],
    [33.52, 35.8, 34.0, 36.3, 0.44, 0.53, '#6f757e'], [33.45, 35.82, 33.52, 36.28, 0.56, 1.02, '#6f757e'], [32.7, 35.2, 33.3, 35.8, 0.04, 0.48, '#6b4425'], [36.35, 33.0, 36.85, 33.5, 0, 0.85, '#a9abad'],
    [31.55, 32.61, 32.85, 33.03, 0, 1.8, '#222326'], [32.01, 32.57, 32.39, 34.53, 0.44, 0.46, '#222326'], [29.09, 32.57, 30.11, 33.43, 0.06, 0.4, '#1c1b1b'], [29.09, 32.57, 30.11, 32.8, 0.4, 0.84, '#1c1b1b'],
    [29.09, 32.57, 29.29, 33.43, 0.4, 0.62, '#1c1b1b'], [29.91, 32.57, 30.11, 33.43, 0.4, 0.62, '#1c1b1b'], [27.99, 32.57, 29.01, 33.43, 0.06, 0.4, '#1c1b1b'], [27.99, 32.57, 29.01, 32.8, 0.4, 0.84, '#1c1b1b'],
    [27.99, 32.57, 28.19, 33.43, 0.4, 0.62, '#1c1b1b'], [28.81, 32.57, 29.01, 33.43, 0.4, 0.62, '#1c1b1b'], [25.39, 34.37, 26.25, 36.63, 0.06, 0.4, '#1c1b1b'], [25.39, 34.37, 25.62, 36.63, 0.4, 0.84, '#1c1b1b'],
    [25.39, 36.43, 26.25, 36.63, 0.4, 0.62, '#1c1b1b'], [25.39, 34.37, 26.25, 34.57, 0.4, 0.62, '#1c1b1b'], [27.09, 37.17, 28.11, 38.03, 0.06, 0.4, '#1c1b1b'], [27.09, 37.8, 28.11, 38.03, 0.4, 0.84, '#1c1b1b'],
    [27.91, 37.17, 28.11, 38.03, 0.4, 0.62, '#1c1b1b'], [27.09, 37.17, 27.29, 38.03, 0.4, 0.62, '#1c1b1b'], [26.49, 32.62, 27.51, 33.48, 0.06, 0.4, '#1c1b1b'], [26.49, 32.62, 27.51, 32.85, 0.4, 0.84, '#1c1b1b'],
    [26.49, 32.62, 26.69, 33.48, 0.4, 0.62, '#1c1b1b'], [27.31, 32.62, 27.51, 33.48, 0.4, 0.62, '#1c1b1b'], [26.95, 35.12, 28.16, 35.88, 0.43, 0.45, '#222326'], [25.55, 32.72, 25.89, 33.28, 0, 1.85, '#e9e7e2'],
    [14.7, 26.8, 16.2, 27.5, 0.72, 0.76, '#6b4425'], [14.7, 26.8, 14.74, 27.5, 0, 0.72, '#6b4425'], [16.16, 26.8, 16.2, 27.5, 0, 0.72, '#6b4425'], [15.87, 27.1, 16.07, 27.45, 0.76, 1.18, '#222326'],
    [14.7, 27.52, 16.2, 28.22, 0.72, 0.76, '#6b4425'], [16.16, 27.52, 16.2, 28.22, 0, 0.72, '#6b4425'], [14.7, 27.52, 14.74, 28.22, 0, 0.72, '#6b4425'], [14.83, 27.57, 15.03, 27.92, 0.76, 1.18, '#222326'],
    [15.2, 26.32, 15.7, 26.8, 0.44, 0.53, '#6f757e'], [15.22, 26.25, 15.68, 26.32, 0.56, 1.02, '#6f757e'], [15.2, 28.25, 15.7, 28.73, 0.44, 0.53, '#1c1b1b'], [15.22, 28.73, 15.68, 28.8, 0.56, 1.2, '#1c1b1b'],
    [14.07, 29.25, 14.55, 29.75, 0.44, 0.53, '#6f757e'], [14.0, 29.27, 14.07, 29.73, 0.56, 1.02, '#6f757e'], [13.08, 26.49, 13.58, 27.01, 0.42, 0.52, '#1c1b1b'], [13.02, 26.5, 13.1, 27.0, 0.5, 1.0, '#1c1b1b'],
    [13.08, 27.19, 13.58, 27.71, 0.42, 0.52, '#1c1b1b'], [13.02, 27.2, 13.1, 27.7, 0.5, 1.0, '#1c1b1b'], [13.08, 27.89, 13.58, 28.41, 0.42, 0.52, '#1c1b1b'], [13.02, 27.9, 13.1, 28.4, 0.5, 1.0, '#1c1b1b'],
    [14.34, 29.74, 14.86, 30.24, 0.42, 0.52, '#1c1b1b'], [14.35, 30.22, 14.85, 30.3, 0.5, 1.0, '#1c1b1b']
  ];
  // closed leaves of the room doors (dark glass in the videos): they stop a camera's view like the glass walls do,
  // but they are not drawn as walls and do not stop the walk
  M.doorLeaves = [[17.0, 28.2, 17.0, 29.2, 'd'], [16.3, 30.4, 17.0, 30.4, 'd'], [35.3, 32.5, 36.3, 32.5, 'd']];
  M.retired = { objs: { B01: 'صارت مكتب المدير' } };

  // Openings (for drawing and for entrance cameras) [x1,y1,x2,y2,type,label]
  M.doors = [
    [0, 17.2, 0, 23.0, 'gate', 'بوابة غربية'],
    [34.0, 40.15, 42.5, 40.15, 'gate', 'بوابة شمالية 1'],
    [93.1, 40.15, 101.6, 40.15, 'gate', 'بوابة شمالية 2'],
    [48.9, 40.15, 49.9, 40.15, 'door', 'باب أفراد 1'],
    [64.6, 40.15, 65.6, 40.15, 'door', 'باب أفراد 2'],
    [86.4, 40.15, 87.4, 40.15, 'door', 'باب أفراد 3'],
    [0.3, 17.2, 8.5, 17.2, 'gate', 'باب الورشة المنزلق'],
    // room doors: positions estimated from the videos, so drawn without a name
    [17.0, 28.2, 17.0, 29.2, 'door', ''], [16.3, 30.4, 17.0, 30.4, 'door', ''],
    [35.3, 32.5, 36.3, 32.5, 'door', '']
  ];

  // Zones for statistics [id,name,x1,y1,x2,y2] (first match wins)
  M.zones = [
    ['of1', 'مكتب (شمال غرب)', 0, 35.6, 8.5, 40.15],
    ['st', 'الدرج', 8.5, 35.6, 11.5, 40.15],
    ['of2', 'غرفة بجوار الدرج', 11.5, 35.6, 17.0, 40.15],
    ['OF5', 'المكتب الزجاجي', 12.9, 26.0, 17.0, 30.4],
    ['hall', 'القاعة بجوار المكاتب', 0, 26.0, 17.0, 35.6],
    ['sw', 'الورشة الجنوبية الغربية', 0, 0, 34.0, 17.2],
    ['sr', 'حيّز مغلق غير مسمّى (جنوب)', 67.8, 0, 93.2, 5.5],
    ['west', 'المدخل الغربي والممر', 0, 17.2, 18.5, 26.0],
    ['B01', 'مكتب المدير', 25.3, 32.5, 37.0, 38.4],
    ['p1', 'الإنتاج — غرب (C–G)', 17.0, 0, 67.75, 40.15],
    ['p2', 'الإنتاج — وسط (G–K)', 67.75, 0, 101.55, 40.15],
    ['p3', 'الدهان والتشطيب — شرق (K–O)', 101.55, 0, 135.45, 40.15]
  ];
  // zones not assessed (private / unknown enclosed rooms)
  M.skipZones = { of1: 1, sr: 1 };

  // Equipment categories: default height (m), colour, Arabic name
  M.cats = {
    machine: { h: 2.0, c: '#b5482f', n: 'ماكينة' },
    line: { h: 1.8, c: '#b5482f', n: 'خط إنتاج' },
    booth: { h: 3.2, c: '#2f5d9b', n: 'كابينة / فرن' },
    rack: { h: 2.5, c: '#6b6f76', n: 'أرفف تخزين' },
    conveyor: { h: 1.0, c: '#3d8f8a', n: 'سير / طاولة طويلة' },
    tank: { h: 1.5, c: '#7a5aa6', n: 'حوض / حامل' },
    stock: { h: 1.0, c: '#c9a227', n: 'موضع خامات' },
    bench: { h: 0.9, c: '#5e8fc4', n: 'طاولة عمل' }
  };

  // Equipment boxes [id,cat,x1,y1,x2,y2]
  M.objects = [
    ['M01', 'machine', 28.0, 28.2, 31.9, 30.3, '6 Hg star'], ['M02', 'machine', 32.8, 28.2, 36.7, 30.3, '7 Harsle'],
    ['M03', 'machine', 38.4, 33.7, 40.6, 37.0, '8 Door cutting machine'],
    ['M06', 'machine', 43.5, 37.7, 45.9, 39.0], ['M07', 'machine', 46.4, 37.7, 48.8, 39.0],
    ['M08', 'machine', 9.0, 3.4, 12.7, 5.9], ['M09', 'machine', 18.7, 3.4, 22.4, 5.9],
    ['M10', 'machine', 30.6, 10.5, 32.8, 14.3], ['M11', 'machine', 30.6, 2.6, 32.8, 6.9],
    ['R01', 'rack', 34.2, 2.2, 39.1, 8.7], ['R02', 'rack', 24.3, 17.4, 34.0, 19.0],
    ['L01', 'line', 50.3, 35.0, 75.3, 37.6],
    ['M12', 'machine', 51.2, 27.7, 64.7, 33.3, '9 Delta'],
    ['C01', 'conveyor', 47.3, 24.1, 64.4, 25.4],
    ['M13', 'machine', 71.4, 23.9, 81.4, 28.3],
    ['M14', 'machine', 85.7, 28.9, 92.7, 33.6],
    ['B02', 'booth', 118.1, 34.6, 124.2, 38.8, 'فرن B02'],
    ['B03', 'booth', 127.9, 13.9, 133.1, 27.0, 'فرن B03'],
    ['M15', 'machine', 126.6, 22.3, 127.9, 24.5], ['M16', 'machine', 133.1, 22.3, 134.4, 24.5],
    ['M17', 'machine', 126.6, 14.5, 127.9, 16.8], ['M18', 'machine', 133.1, 14.5, 134.4, 16.8],
    ['T01', 'tank', 113.5, 19.5, 114.4, 26.1], ['T02', 'tank', 116.1, 19.5, 117.0, 26.1],
    ['T03', 'tank', 118.8, 19.5, 119.6, 26.1], ['T04', 'tank', 121.4, 19.5, 122.2, 26.1],
    ['C02', 'conveyor', 101.0, 6.1, 129.0, 8.5],
    ['M19', 'machine', 110.8, 5.7, 119.3, 8.9],
    // machines added on the 17 Dec marked sheets (positions read from photos, sizes assumed)
    ['N1', 'machine', 17.3, 29.3, 20.3, 31.3, '1 Harsle'], ['N2', 'machine', 17.3, 33.8, 20.3, 35.8, '2 Door bending machine'],
    ['N3', 'machine', 18.0, 37.5, 20.0, 39.1, '3 Bending BST'], ['N4', 'machine', 20.0, 37.5, 22.0, 39.1, '4 Bending BST'],
    ['N5', 'machine', 24.0, 28.8, 27.0, 30.8, '5 Press brake'], ['N6', 'machine', 0.4, 2.1, 7.5, 6.5, 'Hg star (الورشة)']
  ];
  // DWG linework of machines removed on the 17 Dec sheets (crossed out): hidden in the plan
  // ovens / dust sources confirmed by Belal (17 Dec): keep cameras at least M.dustClear metres away
  M.dustIds = ['B02', 'B03']; M.dustClear = 8;
  M.hidePlan = [[38.4, 29.0, 40.6, 32.3], [38.4, 24.3, 40.6, 27.8]];
  var stock = [[27.97, 3.19, 29.46, 5.5], [28.01, 11.01, 29.49, 13.32], [29.35, 25.32, 30.84, 27.62], [33.77, 25.09, 35.26, 27.62], [41.5, 24.31, 42.98, 26.85], [41.74, 29.2, 43.22, 31.74], [41.74, 33.89, 43.22, 36.43]];
  stock.forEach(function (s, i) { M.objects.push(['S' + ('0' + (i + 1)).slice(-2), 'stock', s[0], s[1], s[2], s[3]]); });
  var bx = [42.01, 49.31, 53.41, 60.72, 64.82], by = [3.73, 9.38, 15.04], n = 0;
  var benches = [];
  bx.forEach(function (x) { by.forEach(function (y) { benches.push([x, y]); }); });
  [72.09, 76.19, 83.49, 87.59].forEach(function (x) { [9.38, 15.04].forEach(function (y) { benches.push([x, y]); }); });
  [[72.32, 30.14], [76.84, 30.18], [81.53, 30.18], [77.53, 34.96], [81.48, 34.96], [85.24, 34.92], [89.19, 34.92],
   [105.31, 28.74], [109.26, 28.74], [112.73, 28.74], [116.54, 28.74], [120.34, 28.74]].forEach(function (b) { benches.push(b); });
  benches.forEach(function (b) { n++; M.objects.push(['W' + ('0' + n).slice(-2), 'bench', b[0], b[1], b[0] + 1.3, b[1] + 2.65]); });

  // Steel frame / overhead track lines in the finishing area (drawn, not treated as obstacles)
  M.frames = [
    [123.9, 2.5, 123.9, 33.2], [126.8, 13.9, 126.8, 33.2], [123.9, 33.2, 133.1, 33.2], [123.9, 13.9, 127.9, 13.9],
    [127.9, 2.5, 127.9, 13.9], [133.1, 2.5, 133.1, 14.8], [123.9, 2.5, 133.1, 2.5],
    [111.8, 18.9, 126.8, 18.9], [111.8, 26.8, 126.8, 26.8], [111.8, 18.9, 111.8, 26.8], [114.8, 18.9, 114.8, 26.8],
    [117.8, 18.9, 117.8, 26.8], [120.8, 18.9, 120.8, 26.8],
    [104.4, 34.5, 118.1, 34.5], [104.4, 38.3, 118.1, 38.3], [104.4, 34.5, 104.4, 40.0]
  ];

  root.MODEL = M;
  if (typeof module !== 'undefined') module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
