/* TOTEM — two open hands holding up the logo on the home page, and an animal
   floating in each corner of the screen, which stays there while the page is scrolled.
   The animals are picked at random on every load.
   The hands are drawn like the animals: soft stars on the surface of a 3D shape,
   joined by thin blue lines. A black body inside each hand hides the stars on its far
   side, so the fingers read clearly. The right hand mirrors the left one, with its own
   finger pose. Needs Three.js. The animals come from js/card-model.js, and
   their names from the links to their pages in the footer. */
(function () {
  var T = window.THREE, hero = document.querySelector('.hero'), title = document.querySelector('.title');
  if (!T || !hero || !title) return;

  // ── tweak zone ──────────────────────────────────────────
  var SWAY = 0.30;         // how far they turn to each side around the Y axis, in radians (0.30 ≈ 17°)
  var SWAY_SECONDS = 11;   // one full turn there and back
  var REST = 0.12;         // the angle they turn around
  var FINGERS = 1;         // how much the fingers move, 0 = still
  var ANIMAL_SIZE = 0.37, ANIMAL_SIZE_PHONE = 0.48;   // 1 = fills all the room above the hand
  var ANIMAL_PAD = 2;      // their distance from the edges of the screen, in rem
  var ANIMAL_SWAY = 0.45;  // how far the animals turn to each side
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
  // the right hand: same palm, fingers a little more open, thumb raised
  var OTHER = [
    null,
    [[800,625,120,66,60],[905,575,160,60,56],[968,480,176,50,48],[994,375,172,43,43],[1010,280,160,36,36],[1026,205,148,14,14]],
    [[930,612,60,68,60],[1050,550,74,60,54],[1136,464,78,51,50],[1184,352,66,45,45],[1216,248,50,38,38],[1250,176,36,14,14]],
    [[950,600,-30,68,60],[1085,538,-34,58,54],[1184,442,-40,50,50],[1240,320,-52,45,45],[1288,206,-66,38,38],[1342,112,-80,13,13]],
    [[930,560,-120,64,58],[1080,492,-140,54,52],[1212,398,-150,47,46],[1312,312,-160,38,38],[1408,254,-170,12,12]],
    [[560,520,-90,95,80],[700,450,-150,82,70],[838,374,-190,62,58],[942,308,-200,46,46],[1026,256,-200,16,16]]
  ];
  // the slow bend of each finger, for the left and the right hand: [radians, seconds]
  var BEND = [
    [null, [0.075, 7], [0.03, 9], [0.025, 11], [0.04, 13], [0.02, 10]],
    [null, [0.03, 10], [0.035, 12], [0.03, 9], [0.085, 8], [0.045, 14]]
  ];
  var MID = [735, 690], TALL = 1240;      // middle and height of the drawing

  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return; }
  var canvas = renderer.domElement;
  canvas.className = 'hands';
  canvas.setAttribute('aria-hidden', 'true');
  hero.insertBefore(canvas, hero.firstChild);
  var scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 1000, 9000), DIST = 4000;
  camera.position.z = DIST;

  // The animals are fixed to the window, over the page. Each corner has a small canvas of its own
  // (one canvas over the whole window is heavy to draw); one hidden renderer draws them in turn.
  var air = null, sheet = document.createElement('canvas'), corners = [], airScene = new T.Scene(), airCamera = new T.PerspectiveCamera(30, 1, 1000, 9000);
  try { air = new T.WebGLRenderer({ canvas: sheet, antialias: true, alpha: true }); } catch (e) {}
  airCamera.position.z = DIST;
  if (air) for (var q = 0; q < 4; q++) {
    var el = document.createElement('canvas');
    el.className = 'corner';
    el.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(el, document.querySelector('.c-page_wrapper'));
    corners.push({ el: el, ctx: el.getContext('2d') });
  }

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

  // the stars, lines and black body of one part
  function shape(part, which) {
    var small = [], med = [], large = [], edges = [], at = tube(part), n = part.n, m = part.m, rows = [], i, j;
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
    var body = geometry(pos);
    body.setIndex(idx);
    return { body: body, web: geometry(edges), stars: [small, med, large].map(geometry) };
  }

  var black = new T.MeshBasicMaterial({ color: 0x02050b, side: T.DoubleSide, transparent: true });
  var lines = new T.LineBasicMaterial({ color: 0x8ab4ff, transparent: true, opacity: LINES, depthWrite: false });
  function stars(px, opacity) {
    var mat = new T.PointsMaterial({ color: 0xffffff, map: STAR, transparent: true, opacity: opacity * STARS, alphaTest: 0.01, depthWrite: false });
    mat.userData = { px: px, opacity: mat.opacity };
    return mat;
  }
  var dots = [stars(2.3, 0.75), stars(3.6, 0.9), stars(6.5, 1)];

  function hand(side, k) {
    var flip = new T.Group(), turn = new T.Group(), fingers = [];
    PARTS.forEach(function (part, which) {
      var own = k && OTHER[which] ? { n: part.n, m: part.m, p: OTHER[which] } : part, s = shape(own, which);
      // each finger bends around its own base
      var bx = own.p[0][0] - MID[0], by = MID[1] - own.p[0][1], joint = new T.Group(), g = new T.Group();
      joint.position.set(bx, by, 0);
      g.position.set(-bx, -by, 0);
      var body = new T.Mesh(s.body, black);
      body.renderOrder = -1;                  // always before the stars and lines it hides
      g.add(body, new T.LineSegments(s.web, lines));
      s.stars.forEach(function (q, i) { if (q.attributes.position.count) g.add(new T.Points(q, dots[i])); });
      joint.add(g);
      flip.add(joint);
      if (which) fingers.push({ joint: joint, bend: BEND[k][which], phase: which * 1.7 + k * 2.3 });
    });
    flip.scale.x = side;
    turn.add(flip);
    turn.userData = { side: side };
    scene.add(turn);
    return { turn: turn, side: side, fingers: fingers, y: 0 };
  }
  var hands = [hand(1, 0), hand(-1, 1)];

  // ── the animals ──
  var animals = [], spots = [];              // top left, top right, bottom left, bottom right
  function place(i) {
    var a = animals[i], s = spots[i];
    if (!a || !s) return;
    a.model.scale.setScalar(Math.min(s.w / 2 / a.u.w, s.h / 2 / a.u.h));
    a.model.position.x = s.x;
    a.mats.forEach(function (m) { if (m.isPointsMaterial) m.size = m.userData.size * 30 * s.dot * s.perPx; });
  }
  (function () {
    if (!window.TotemModel || !air) return;
    var names = [];
    document.querySelectorAll('.section-footer a[href*="totems/"]').forEach(function (a) {
      var slug = a.getAttribute('href').replace(/^.*totems\/|\.html$/g, '');
      if (names.indexOf(slug) < 0) names.push(slug);
    });
    // if a page can't be read, the next name gets its turn
    function pick(i) {
      if (!names.length) return;
      var slug = names.splice(Math.floor(Math.random() * names.length), 1)[0];
      window.TotemModel.load(slug).then(function (source) {
        var model = source.clone(), mats = [];     // the card may need the same animal
        model.traverse(function (o) {
          if (!o.material) return;
          o.material = o.material.clone();
          o.material.userData = { size: o.material.size, opacity: Math.min(1, o.material.opacity * (o.isPoints ? 1 : 0.9)) };
          o.material.opacity = 0;
          mats.push(o.material);
        });
        animals[i] = { model: model, u: source.userData, mats: mats, born: 0, slug: slug };
        place(i);
        airScene.add(model);
        corners[i].el.dataset.animal = slug;
      }).catch(function () { pick(i); });
    }
    for (var i = 0; i < 4; i++) pick(i);
  })();

  // one css pixel = one unit, so the hands can be placed against the logo
  function fit() {
    var W = hero.clientWidth, full = hero.offsetHeight, H = full + 60, phone = W < 720;
    var ratio = window.totemSlow ? 1 : Math.min(phone ? 2.5 : 2, Math.max(1.5, window.devicePixelRatio || 1));
    canvas.style.height = H + 'px';
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H, false);
    camera.fov = 2 * Math.atan(H / 2 / DIST) * 180 / Math.PI;
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    var range = document.createRange();
    function widthOf(el) { range.selectNodeContents(el); return el ? range.getBoundingClientRect().width : 0; }
    // on phones the hands reach up to the logo itself, elsewhere they also clear the line under it
    var word = phone ? widthOf(title) : Math.max(widthOf(title), widthOf(hero.querySelector('.catch')));
    var tall = phone ? Math.min(125, (W - word) * 0.6) : Math.min(full * 0.72, (W - word) * 0.34);
    var x = word / 2 + (phone ? 8 : Math.max(26, W * 0.03)) + tall * 0.525;
    var above = W < 1100 ? 60 : 16, gap = phone ? 28 : 10, high = phone ? 58 : 150;
    // the palm is a quarter of the hand's height above its middle
    var middle = phone ? above + high + gap + tall * 0.246 : full + 26 - tall * 0.5;
    var under = middle - tall * 0.246 - gap;
    high = Math.min(high, under - above);
    var broad = phone ? 92 : tall * 0.86;
    var size = phone ? ANIMAL_SIZE_PHONE : ANIMAL_SIZE;
    var wide = broad * size, tallest = high * size;
    var pad = ANIMAL_PAD * parseFloat(getComputedStyle(document.documentElement).fontSize);
    // on this page the sound button moves in beside the animal of its corner (.snd in index.html)
    document.documentElement.style.setProperty('--snd-right', Math.round(pad + wide + 14) + 'px');
    document.documentElement.style.setProperty('--snd-top', Math.round(pad + tallest / 2 - 22) + 'px');
    var aw = document.documentElement.clientWidth || W, ah = window.innerHeight;
    if (air) {
      // each small canvas holds its animal, with room for the glow of its stars and for floating
      var bw = Math.ceil(wide + 28), bh = Math.ceil(tallest + 28), edge = Math.round(pad - 14);
      air.setPixelRatio(ratio);
      air.setSize(bw, bh, false);
      corners.forEach(function (k, i) {
        k.el.width = sheet.width; k.el.height = sheet.height;
        k.el.style.cssText = 'width:' + bw + 'px;height:' + bh + 'px;' + (i % 2 ? 'right:' : 'left:') + edge + 'px;' + (i < 2 ? 'top:' : 'bottom:') + edge + 'px';
        k.view = [aw, ah, i % 2 ? aw - edge - bw : edge, i < 2 ? edge : ah - edge - bh, bw, bh];   // its part of the window
      });
      airCamera.fov = 2 * Math.atan(ah / 2 / DIST) * 180 / Math.PI;
      airCamera.aspect = aw / ah;
      airCamera.updateProjectionMatrix();
    }
    for (var c = 0; c < 4; c++) {
      spots[c] = {
        x: (c % 2 ? 1 : -1) * (aw / 2 - pad - wide / 2),
        y: (c < 2 ? 1 : -1) * (ah / 2 - pad - tallest / 2),
        w: wide, h: tallest, dot: phone ? 0.34 : 0.41, perPx: DIST / ((bh || ah) / 2)
      };
      place(c);
    }
    var perPx = DIST / (H / 2);        // turns a star's size in css pixels into the material's size
    hands.forEach(function (h) {
      h.turn.position.x = -h.side * x;
      h.y = H / 2 - middle;
      h.turn.scale.setScalar(tall / TALL);
    });
    // smaller hands get smaller stars
    var k = Math.min(1, Math.max(0.5, tall / 260));
    dots.forEach(function (m) { m.size = m.userData.px * k * perPx; });
  }

  var visible = true;                  // the hands scroll away with the heading, the animals stay
  var drew = 0, eased = false;
  function draw(now) {
    if (now) {
      requestAnimationFrame(draw);
      // they move slowly: 30 times a second is enough, on the frames when the sky isn't drawn
      var since = now - drew;
      if (window.totemSlow && !eased) { eased = true; fit(); }
      if (since < (eased ? 95 : 28) || (window.totemSkyDrew === now && since < (eased ? 190 : 60))) return;
      drew = now;
    }
    else now = performance.now();       // called by hand, right after a change of size
    var s = reduce ? 0 : now / 1000;
    // the page says when the hands and then the animals appear (open() in index.html)
    var reveal = window.totemReveal || { hands: 1, animals: 1 };
    if (visible) drawHands(s, reveal);
    if (air) drawAnimals(s, reveal, now);
  }
  function drawHands(s, reveal) {
    var t = s * Math.PI * 2 / SWAY_SECONDS;
    black.opacity = reveal.hands;
    lines.opacity = LINES * reveal.hands;
    dots.forEach(function (m) { m.opacity = m.userData.opacity * reveal.hands; });
    hands.forEach(function (h, i) {
      h.turn.visible = reveal.hands > 0;
      h.turn.rotation.y = h.side * (REST + SWAY * Math.sin(t + i * 0.5));
      h.turn.position.y = h.y + Math.sin(t * 0.7 + i) * (reduce ? 0 : 3);
      h.fingers.forEach(function (f) { f.joint.rotation.z = FINGERS * f.bend[0] * Math.sin(s * Math.PI * 2 / f.bend[1] + f.phase) * (reduce ? 0 : 1); });
    });
    renderer.render(scene, camera);
  }
  function drawAnimals(s, reveal, now) {
    var out = hero.style.opacity;       // they go out with the heading when a card is chosen
    animals.forEach(function (a, i) {
      a.born = a.born || now;                  // one that loads late still fades in
      var show = Math.min(reveal.animals, (now - a.born) / 1800);
      a.mats.forEach(function (m) { m.opacity = m.userData.opacity * show; });
      a.model.rotation.set(a.u.restX, a.u.restY + ANIMAL_SWAY * Math.sin(s * 0.5 + i * 2), 0);
      a.model.position.y = spots[i].y + Math.sin(s * 0.9) * (spots[i].h > 40 ? 4 : 2) * (reduce ? 0 : 1);
      animals.forEach(function (b) { b.model.visible = b === a; });
      var k = corners[i];
      if (k.el.style.opacity !== out) k.el.style.opacity = out;
      k.ctx.clearRect(0, 0, k.el.width, k.el.height);
      if (!(show > 0) || out === '0') return;
      airCamera.setViewOffset.apply(airCamera, k.view);
      air.render(airScene, airCamera);
      k.ctx.drawImage(sheet, 0, 0);
    });
  }
  var sizes = new ResizeObserver(function () { fit(); draw(); });
  sizes.observe(hero);
  addEventListener('resize', function () { fit(); draw(); });
  new IntersectionObserver(function (e) {
    visible = e[e.length - 1].isIntersecting;
  }).observe(canvas);
  if (document.fonts) document.fonts.ready.then(fit);
  fit();
  requestAnimationFrame(draw);
})();
