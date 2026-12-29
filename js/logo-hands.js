/* TOTEM — two open hands holding up the logo on the home page.
   Drawn like the animals: soft stars on the surface of a 3D shape, joined by thin
   blue lines. A black body inside each hand hides the stars on its far side, so the
   fingers read clearly. The right hand is the mirror image of the left one.
   Needs Three.js. */
(function () {
  var T = window.THREE, hero = document.querySelector('.hero'), title = document.querySelector('.title');
  if (!T || !hero || !title) return;

  // ── tweak zone ──────────────────────────────────────────
  var SWAY = 0.30;         // how far they turn to each side around the Y axis, in radians (0.30 ≈ 17°)
  var SWAY_SECONDS = 11;   // one full turn there and back
  var REST = 0.12;         // the angle they turn around
  var STARS = 1, LINES = 0.34;   // brightness
  // ────────────────────────────────────────────────────────

  // Each part is a tube: [x, y, z, half width, half depth] along its middle.
  // x and y were traced from the reference drawing (y points down), z is towards the viewer.
  // `n` = stars along it, `m` = stars around it.
  var PARTS = [
    { n: 25, m: 15, p: [[208,1243,0,139,112],[295,1020,0,118,100],[360,850,0,115,102],[418,715,0,130,118],[500,622,0,158,142],[630,572,0,180,172],[770,548,0,172,186],[880,560,10,128,176],[960,580,20,70,150]] },   // forearm and palm
    { n: 13, m: 8, p: [[800,625,120,66,60],[905,570,160,60,56],[955,470,176,50,48],[958,360,172,43,43],[950,260,160,36,36],[950,184,148,14,14]] },     // little finger
    { n: 15, m: 8, p: [[930,612,60,68,60],[1050,548,74,60,54],[1128,455,78,51,50],[1150,335,66,45,45],[1163,225,50,38,38],[1185,148,36,14,14]] },     // ring finger
    { n: 16, m: 8, p: [[950,600,-30,68,60],[1080,535,-34,58,54],[1170,430,-40,50,50],[1205,300,-52,45,45],[1230,180,-66,38,38],[1268,78,-80,13,13]] },  // middle finger
    { n: 14, m: 8, p: [[930,560,-120,64,58],[1075,480,-140,54,52],[1200,365,-150,47,46],[1295,262,-160,38,38],[1380,186,-170,12,12]] },                // index finger
    { n: 14, m: 9, p: [[560,520,-90,95,80],[700,455,-150,82,70],[840,392,-190,62,58],[950,345,-200,46,46],[1045,318,-200,16,16]] }                      // thumb
  ];
  var MID = [735, 690], TALL = 1240;      // middle and height of the drawing

  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return; }
  var canvas = renderer.domElement;
  canvas.className = 'hands';
  canvas.setAttribute('aria-hidden', 'true');
  hero.insertBefore(canvas, hero.firstChild);
  var scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 10, 6000), DIST = 1400;
  camera.position.z = DIST;

  // same soft star as on the animals
  var sc = document.createElement('canvas');
  sc.width = sc.height = 64;
  var ctx = sc.getContext('2d'), sg = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  sg.addColorStop(0, 'rgba(255,255,255,1)');
  sg.addColorStop(0.3, 'rgba(220,235,255,0.9)');
  sg.addColorStop(0.7, 'rgba(180,210,255,0.3)');
  sg.addColorStop(1, 'rgba(150,190,255,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, 64, 64);
  var STAR = new T.CanvasTexture(sc);

  // always the same hands: a small seeded random
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

  // a point on a tube: t along it (0–1), a around it
  function tube(part) {
    var mid = new T.CatmullRomCurve3(part.p.map(function (q) { return new T.Vector3(q[0] - MID[0], MID[1] - q[1], q[2]); }));
    var size = new T.CatmullRomCurve3(part.p.map(function (q) { return new T.Vector3(q[3], q[4], 0); }));
    return function (t, a, k) {
      var c = mid.getPoint(t), d = mid.getTangent(t), s = size.getPoint(t), len = Math.hypot(d.x, d.y);
      return new T.Vector3(c.x - d.y / len * s.x * k * Math.cos(a), c.y + d.x / len * s.x * k * Math.cos(a), c.z + s.y * k * Math.sin(a));
    };
  }

  function geometry(list) {
    return new T.BufferGeometry().setFromPoints(list);
  }

  var small = [], med = [], large = [], edges = [], bodies = [];
  PARTS.forEach(function (part, which) {
    var at = tube(part), n = part.n, m = part.m, rows = [], i, j;
    for (i = 0; i < n; i++) {
      var row = [];
      for (j = 0; j < m; j++) {
        var t = Math.min(1, Math.max(0, (i + (i && i < n - 1 ? (rnd() - 0.5) * 0.55 : 0)) / (n - 1)));
        var p = at(t, (j + (i % 2) / 2 + (rnd() - 0.5) * 0.5) / m * Math.PI * 2, 1);
        row.push(p);
        var r = rnd();
        (r > 0.965 ? large : r > 0.8 ? med : small).push(p);
      }
      rows.push(row);
    }
    if (which) large.push(at(1, 0, 0));       // a bright star on each fingertip
    for (i = 0; i < n; i++) for (j = 0; j < m; j++) {
      edges.push(rows[i][j], rows[i][(j + 1) % m]);
      if (i < n - 1) edges.push(rows[i][j], rows[i + 1][j], rows[i][j], rows[i + 1][(j + (i % 2 ? 1 : m - 1)) % m]);
    }
    // the black body, a little inside the stars
    var U = 48, V = 20, pos = [], idx = [];
    for (i = 0; i <= U; i++) for (j = 0; j < V; j++) pos.push(at(i / U, j / V * Math.PI * 2, 0.93));
    for (i = 0; i < U; i++) for (j = 0; j < V; j++) {
      var a = i * V + j, b = i * V + (j + 1) % V;
      idx.push(a, b, a + V, b, b + V, a + V);
    }
    var g = geometry(pos);
    g.setIndex(idx);
    bodies.push(g);
  });

  var black = new T.MeshBasicMaterial({ color: 0x02050b, side: T.DoubleSide });
  var lines = new T.LineBasicMaterial({ color: 0x8ab4ff, transparent: true, opacity: LINES, depthWrite: false });
  function stars(px, opacity) {
    var mat = new T.PointsMaterial({ color: 0xffffff, map: STAR, transparent: true, opacity: opacity * STARS, alphaTest: 0.01, depthWrite: false });
    mat.userData.px = px;
    return mat;
  }
  var sizes = [[geometry(small), stars(2.3, 0.75)], [geometry(med), stars(3.6, 0.9)], [geometry(large), stars(6.5, 1)]];
  var web = geometry(edges);

  function hand(side) {
    var g = new T.Group();
    bodies.forEach(function (b) { g.add(new T.Mesh(b, black)); });
    g.add(new T.LineSegments(web, lines));
    sizes.forEach(function (s) { g.add(new T.Points(s[0], s[1])); });
    var flip = new T.Group(), turn = new T.Group();
    flip.add(g);
    flip.scale.x = side;
    turn.add(flip);
    turn.userData.side = side;
    scene.add(turn);
    return turn;
  }
  var hands = [hand(1), hand(-1)];

  // one css pixel = one unit, so the hands can be placed against the logo
  var baseY = 0;
  function fit() {
    var W = hero.clientWidth, H = hero.offsetHeight + 40, phone = W < 720;
    canvas.style.height = H + 'px';
    renderer.setPixelRatio(Math.min(3, Math.max(2, window.devicePixelRatio || 1)));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.fov = 2 * Math.atan(H / 2 / DIST) * 180 / Math.PI;
    camera.updateProjectionMatrix();
    var range = document.createRange();
    range.selectNodeContents(title);
    var word = range.getBoundingClientRect(), top = hero.getBoundingClientRect().top;
    var tall = phone ? Math.min(130, (W - word.width) * 0.6) : Math.min(H * 0.74, (W - word.width) * 0.36);
    var wide = tall * 1.05;
    var x = word.width / 2 + (phone ? 8 : Math.max(26, W * 0.03)) + wide / 2;
    baseY = H / 2 - (word.top - top + word.height * (phone ? 1.05 : 0.8));
    hands.forEach(function (h) {
      h.position.x = -h.userData.side * x;
      h.scale.setScalar(tall / TALL);
    });
    // smaller hands get smaller stars
    var k = Math.min(1, Math.max(0.5, tall / 260));
    sizes.forEach(function (s) { s[1].size = s[1].userData.px * k * DIST / (H / 2); });
  }

  var visible = true, raf = 0;
  function draw(now) {
    raf = visible ? requestAnimationFrame(draw) : 0;
    var t = reduce ? 0 : now / 1000 * Math.PI * 2 / SWAY_SECONDS;
    hands.forEach(function (h) {
      h.rotation.y = h.userData.side * (REST + SWAY * Math.sin(t));
      h.position.y = baseY + Math.sin(t * 0.7) * 3 * (reduce ? 0 : 1);
    });
    renderer.render(scene, camera);
  }
  new ResizeObserver(fit).observe(hero);
  new IntersectionObserver(function (e) {
    visible = e[e.length - 1].isIntersecting;
    if (visible && !raf) raf = requestAnimationFrame(draw);
  }).observe(canvas);
  if (document.fonts) document.fonts.ready.then(fit);
  fit();
  raf = requestAnimationFrame(draw);
})();
