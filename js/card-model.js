/* TOTEM — the live 3D constellation on a revealed card.
   Uses the same model code as the animal's own page: the page is fetched and its
   #totem-model-data block is run, so a model only ever has to be changed there.
   The canvas is transparent and covers the whole card, so there is no box around
   the animal. Needs Three.js. */
window.TotemModel = (function () {
  var T = window.THREE;
  if (!T) return null;
  var W = 288, H = 480;             // the card's own size, in css px
  var SWAY = 0.45, FIT = 0.86;      // how far it turns to each side, how much of the width it fills
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return null; }
  var canvas = renderer.domElement;
  canvas.className = 'model';
  canvas.setAttribute('aria-hidden', 'true');
  var scene = new T.Scene();
  var camera = new T.PerspectiveCamera(50, W / H, 0.1, 200);
  camera.position.z = 8;
  var HALF_H = Math.tan(25 * Math.PI / 180) * 8, HALF_W = HALF_H * W / H, UNIT = HALF_H * 2 / H; // world units per css px

  // same soft star as on the animal pages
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

  function points(arr, size, opacity) {
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(arr, 3));
    return new T.Points(g, new T.PointsMaterial({ color: 0xffffff, size: size, map: STAR, transparent: true, opacity: opacity, alphaTest: 0.01, depthWrite: false }));
  }
  var far = [];
  for (var i = 0; i < 260; i++) far.push((Math.random() - 0.5) * 34, (Math.random() - 0.5) * 44, -6 - Math.random() * 24);
  scene.add(points(far, 0.09, 0.4));

  // Runs one animal's model code and returns it as a group, centred and scaled to the card
  function build(code) {
    var animal = new T.Group(), restY = 0, restX = 0;
    function sampleSurface(geo, count) {
      var pos = geo.attributes.position, pts = [];
      for (var i = 0; i < count; i++) pts.push(new T.Vector3().fromBufferAttribute(pos, Math.floor(Math.random() * pos.count)));
      return pts;
    }
    function addPart(geo, position, scale, count, size, s, m, l, g) {
      var c = geo.clone(), mx = new T.Matrix4();
      if (position) mx.setPosition(position[0], position[1], position[2]);
      if (scale) mx.multiply(new T.Matrix4().makeScale(scale[0], scale[1], scale[2]));
      c.applyMatrix4(mx);
      var pts = sampleSurface(c, count || 20), to = size === 'large' ? l : size === 'med' ? m : s;
      pts.forEach(function (p) { to.push(p.x, p.y, p.z); });
      g.push(pts);
      return pts;
    }
    function buildStars(small, med, large) {
      [[small, 0.075, 0.85], [med, 0.12, 0.9], [large, 0.19, 1]].forEach(function (d) { if (d[0].length) animal.add(points(d[0], d[1], d[2])); });
    }
    function buildEdges(groups) {
      var e = [], all = [];
      function link(list, max) {
        for (var i = 0; i < list.length; i++) for (var j = i + 1; j < list.length; j++)
          if (list[i].distanceTo(list[j]) < max) e.push(list[i].x, list[i].y, list[i].z, list[j].x, list[j].y, list[j].z);
      }
      groups.forEach(function (pts) { link(pts, 0.55); all = all.concat(pts); });
      link(all, 0.35);
      var g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(e, 3));
      animal.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: 0x8ab4ff, transparent: true, opacity: 0.18, depthWrite: false })));
    }
    function connect(pts, opacity) {
      var g = new T.BufferGeometry().setFromPoints(pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); }));
      animal.add(new T.Line(g, new T.LineBasicMaterial({ color: 0xaaccff, transparent: true, opacity: opacity || 0.45, depthWrite: false })));
    }
    function setupInteraction(y, x) { restY = y || 0; restX = x || 0; return function () {}; }

    new Function('THREE', 'animalGroup', 'STAR_TEX', 'sampleSurface', 'addPart', 'buildStars', 'buildEdges', 'connect', 'setupInteraction', code)
      (T, animal, STAR, sampleSurface, addPart, buildStars, buildEdges, connect, setupInteraction);

    var box = new T.Box3().setFromObject(animal);
    if (box.isEmpty()) throw new Error('empty model');
    var mid = box.getCenter(new T.Vector3());
    animal.position.copy(mid).negate();
    var turn = new T.Group();
    turn.add(animal);

    // Half the width and height it takes up on the card at a given turn
    var rot = new T.Euler(), v = new T.Vector3();
    function extent(y) {
      var w = 0, h = 0;
      rot.set(restX, y, 0);
      animal.children.forEach(function (o) {
        var p = o.geometry.attributes.position;
        for (var i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).sub(mid).applyEuler(rot); w = Math.max(w, Math.abs(v.x)); h = Math.max(h, Math.abs(v.y)); }
      });
      return { w: w, h: h };
    }
    // The card is only seen for a moment, so show the animal from its broadest side
    // (profile for most, open wings for the bat), the one closest to its usual pose.
    restX = Math.max(-0.25, Math.min(0.25, restX));
    var facing = restY, most = 0;
    for (var k = 0; k <= 12; k++) [1, -1].forEach(function (dir) {
      var y = restY + dir * k * Math.PI / 24, e = extent(y);
      if (e.w > most * 1.02) { most = e.w; facing = y; }
    });
    restY = facing;
    var w = 0, h = 0;
    [-SWAY, 0, SWAY].forEach(function (d) { var e = extent(restY + d); w = Math.max(w, e.w); h = Math.max(h, e.h); });
    turn.userData = { w: w, h: h, restY: restY, restX: restX };
    return turn;
  }

  var cache = {}, current = null, raf = 0, t0 = 0, baseY = 0;

  function load(slug) {
    return cache[slug] || (cache[slug] = fetch('totems/' + slug + '.html')
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function (html) { return build(new DOMParser().parseFromString(html, 'text/html').getElementById('totem-model-data').textContent); })
      .catch(function (e) { delete cache[slug]; throw e; }));
  }

  function draw(now) {
    raf = requestAnimationFrame(draw);
    var t = reduce ? 0 : (now - t0) / 1000, u = current.userData;
    current.rotation.set(u.restX, u.restY - SWAY * Math.cos(t * 0.55), 0);
    current.position.y = baseY + Math.sin(t) * 0.05;
    renderer.render(scene, camera);
  }

  // Puts the animal on a card face. `slot` is the space it should fill; `zoom` is
  // how much the card is enlarged on screen, so that the canvas is drawn sharp.
  function show(slug, face, slot, zoom) {
    return load(slug).then(function (model) {
      if (!face.contains(slot)) return;           // the visitor already went back
      hide();
      current = model;
      scene.add(model);
      renderer.setPixelRatio(Math.min(4, Math.max(2, (window.devicePixelRatio || 1) * zoom * 1.25)));
      renderer.setSize(W, H, false);
      var u = model.userData;
      model.scale.setScalar(Math.min(HALF_W * FIT / u.w, slot.offsetHeight / 2 * UNIT * 0.94 / u.h));
      baseY = (H / 2 - (slot.offsetTop + slot.offsetHeight / 2)) * UNIT;
      face.insertBefore(canvas, face.firstChild);
      t0 = performance.now();
      draw(t0);
    });
  }

  function hide() {
    cancelAnimationFrame(raf);
    if (current) scene.remove(current);
    current = null;
    canvas.remove();
  }

  return { load: load, show: show, hide: hide };
})();
