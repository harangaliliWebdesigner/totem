/* TOTEM — home page night sky.
   A random set of the TOTEM animal constellations (the same 3D models as the
   totem pages) sits on a ring around the viewer and turns very slowly around
   the Y axis, over a twinkling star field. Needs Three.js. */
(function () {
  var canvas = document.getElementById('sky');
  if (!canvas || !window.THREE) return;
  var T = THREE;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── tweak zone ──────────────────────────────────────────
  var RING_RADIUS = 38;        // distance of the constellations from the viewer
  var RING_SPEED = 0.010;      // radians per second (one turn ≈ 10 minutes)
  var FIELD_SPEED = 0.004;     // background stars turn slower, for depth
  var LINE_OPACITY = 0.26;
  var LABEL_OPACITY = 0.32;
  var FIELD_STARS = 1800;
  var COUNT = 12;              // how many animals are in the sky (max 48)
  var ANIMAL_SIZE = 9;         // width/height of each animal in the sky
  var DENSITY = 0.6;           // share of each model's stars to draw (1 = all)
  var STAR_SMALL = 3.2, STAR_MED = 4.6, STAR_LARGE = 7; // star sizes in pixels
  var HEIGHTS = [5, -6, 8, -3, 2, -8, 6, -5, 9, -2, 4, -7, 1, -4, 7, -1];
  // ────────────────────────────────────────────────────────

  var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  var scene = new T.Scene();
  var camera = new T.PerspectiveCamera(55, 1, 0.1, 400);
  camera.position.set(0, 0, 0);

  // Round, soft star points that twinkle at their own pace
  var starMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPR: { value: renderer.getPixelRatio() } },
    vertexShader:
      'attribute float aSize; attribute float aPhase; attribute float aTwinkle;' +
      'uniform float uTime; uniform float uPR; varying float vAlpha;' +
      'void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;' +
      ' float tw = 0.5 + 0.5 * sin(uTime * (0.6 + aTwinkle) + aPhase);' +
      ' vAlpha = mix(1.0, tw, aTwinkle * 0.8);' +
      ' gl_PointSize = aSize * uPR * (1.0 + 0.25 * tw * aTwinkle); }',
    fragmentShader:
      'varying float vAlpha;' +
      'void main(){ float d = length(gl_PointCoord - 0.5); float core = smoothstep(0.5, 0.0, d);' +
      ' float a = pow(core, 1.8) * vAlpha; if (a < 0.01) discard;' +
      ' gl_FragColor = vec4(mix(vec3(0.62, 0.74, 1.0), vec3(1.0), core), a); }'
  });

  function makeStars(positions, sizes, twinkle) {
    var n = positions.length / 3, phase = [], tw = [];
    for (var i = 0; i < n; i++) { phase.push(Math.random() * 6.283); tw.push(twinkle * (0.4 + Math.random() * 0.6)); }
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    g.setAttribute('aSize', new T.Float32BufferAttribute(sizes, 1));
    g.setAttribute('aPhase', new T.Float32BufferAttribute(phase, 1));
    g.setAttribute('aTwinkle', new T.Float32BufferAttribute(tw, 1));
    return new T.Points(g, starMat);
  }

  // ── background star field on a large sphere ──
  var field = new T.Group();
  (function () {
    var pos = [], size = [];
    for (var i = 0; i < FIELD_STARS; i++) {
      var u = Math.random() * 2 - 1, th = Math.random() * 6.283, r = 90 + Math.random() * 60;
      var s = Math.sqrt(1 - u * u);
      pos.push(r * s * Math.cos(th), r * u, r * s * Math.sin(th));
      var big = Math.random();
      size.push(big > 0.985 ? 7 + Math.random() * 4 : 1.5 + Math.random() * 3);
    }
    field.add(makeStars(pos, size, 1));
  })();
  scene.add(field);

  // ── ring of animal constellations (the same models as the totem pages) ──
  var ring = new T.Group();
  scene.add(ring);
  var sways = [];

  function label(text) {
    var c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = 512; c.height = 96;
    x.font = '300 44px Merriweather, Georgia, serif';
    x.fillStyle = '#cbd4e5';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    if ('letterSpacing' in x) x.letterSpacing = '10px';
    x.fillText(text.toUpperCase(), 256, 48);
    var sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, opacity: LABEL_OPACITY, depthWrite: false }));
    sp.scale.set(5.6, 1.05, 1);
    return sp;
  }

  // The helpers each model's code expects (same names as on the totem pages),
  // drawing into this sky's soft twinkling stars.
  function helpersFor(group) {
    return {
      sampleSurface: function (geo, count) {
        var pos = geo.attributes.position, pts = [];
        for (var i = 0; i < count; i++) {
          var k = Math.floor(Math.random() * pos.count);
          pts.push(new T.Vector3(pos.getX(k), pos.getY(k), pos.getZ(k)));
        }
        return pts;
      },
      addPart: null,
      buildStars: function (s, m, l) {
        var pos = [], size = [];
        function add(arr, px) { for (var i = 0; i < arr.length; i += 3) { pos.push(arr[i], arr[i + 1], arr[i + 2]); size.push(px * (0.8 + Math.random() * 0.4)); } }
        add(s, STAR_SMALL); add(m, STAR_MED); add(l, STAR_LARGE);
        if (pos.length) group.add(makeStars(pos, size, 0.45));
      },
      buildEdges: function (groups) {
        var ep = [], C = 0.55, X = 0.35, all = [];
        groups.forEach(function (pts) {
          for (var i = 0; i < pts.length; i++) {
            all.push(pts[i]);
            for (var j = i + 1; j < pts.length; j++) if (pts[i].distanceTo(pts[j]) < C) ep.push(pts[i].x, pts[i].y, pts[i].z, pts[j].x, pts[j].y, pts[j].z);
          }
        });
        for (var a = 0; a < all.length; a++) for (var b = a + 1; b < all.length; b++)
          if (all[a].distanceTo(all[b]) < X) ep.push(all[a].x, all[a].y, all[a].z, all[b].x, all[b].y, all[b].z);
        if (!ep.length) return;
        var g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(ep, 3));
        group.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: 0x8ab4ff, transparent: true, opacity: LINE_OPACITY, depthWrite: false })));
      },
      connect: function (pts, opacity) {
        if (!pts || pts.length < 2) return;
        var g = new T.BufferGeometry().setFromPoints(pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); }));
        group.add(new T.Line(g, new T.LineBasicMaterial({ color: 0xaaccff, transparent: true, opacity: (opacity || 0.45) * 0.7, depthWrite: false })));
      },
      setupInteraction: function (ry, rx) { group.rotation.y = ry || 0; group.rotation.x = rx || 0; return function () {}; }
    };
  }

  function buildAnimal(model, i, count) {
    var inner = new T.Group();
    var h = helpersFor(inner);
    h.addPart = function (geo, position, scale, n, sz, _s, _m, _l, _g) {
      var g = geo.clone(), mtx = new T.Matrix4();
      if (position) mtx.setPosition(position[0], position[1], position[2]);
      if (scale) mtx.multiply(new T.Matrix4().makeScale(scale[0], scale[1], scale[2]));
      g.applyMatrix4(mtx);
      var pts = h.sampleSurface(g, Math.max(1, Math.round((n || 20) * DENSITY)));
      pts.forEach(function (p) { (sz === 'large' ? _l : sz === 'med' ? _m : _s).push(p.x, p.y, p.z); });
      _g.push(pts);
      g.dispose();
      return pts;
    };
    try {
      new Function('THREE', 'animalGroup', 'STAR_TEX', 'sampleSurface', 'addPart', 'buildStars', 'buildEdges', 'connect', 'setupInteraction', model.code)
        (T, inner, null, h.sampleSurface, h.addPart, h.buildStars, h.buildEdges, h.connect, h.setupInteraction);
    } catch (e) { console.warn('Night sky: could not draw', model.name, e); return; }

    // centre and size every animal the same, whatever its model's scale
    var box = new T.Box3().setFromObject(inner), size = new T.Vector3(), mid = new T.Vector3();
    box.getSize(size); box.getCenter(mid);
    var k = ANIMAL_SIZE / Math.max(size.x, size.y, 0.001);
    var body = new T.Group();
    inner.position.sub(mid);
    body.add(inner);
    body.scale.setScalar(k);

    var holder = new T.Group();
    holder.add(body);
    var lb = label(model.name);
    lb.position.set(0, -(size.y * k) / 2 - 1.4, 0);
    holder.add(lb);

    var a = (i / count) * Math.PI * 2;
    var y = HEIGHTS[i % HEIGHTS.length];
    holder.position.set(Math.sin(a) * RING_RADIUS, y, -Math.cos(a) * RING_RADIUS);
    holder.lookAt(0, y, 0);
    ring.add(holder);
    sways.push({ g: body, base: body.rotation.y, phase: Math.random() * 6.283 });
  }

  fetch('data/constellations.json')
    .then(function (r) { return r.json(); })
    .then(function (all) {
      // a different set of animals on every visit
      for (var i = all.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = all[i]; all[i] = all[j]; all[j] = t; }
      var pick = all.slice(0, Math.min(COUNT, all.length));
      var i = 0;
      // build one animal per frame so the page never stutters
      (function next() {
        if (i >= pick.length) return;
        buildAnimal(pick[i], i, pick.length);
        i++;
        requestAnimationFrame(next);
      })();
    })
    .catch(function (e) { console.warn('Night sky: no constellations', e); });

  // ── size, gentle mouse parallax, loop ──
  function resize() {
    var w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep more of the ring in view on narrow screens
    camera.fov = w < 720 ? 70 : 55;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);

  var mx = 0, my = 0;
  addEventListener('pointermove', function (e) {
    mx = e.clientX / innerWidth - 0.5;
    my = e.clientY / innerHeight - 0.5;
  }, { passive: true });

  var last = performance.now(), t = 0;
  var speed = reduce ? 0.15 : 1;
  function tick(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;
    ring.rotation.y += RING_SPEED * dt * speed;
    field.rotation.y += FIELD_SPEED * dt * speed;
    // each animal turns a little on its own, so it reads as 3D
    for (var s = 0; s < sways.length; s++) sways[s].g.rotation.y = sways[s].base + Math.sin(t * 0.12 * speed + sways[s].phase) * 0.45;
    starMat.uniforms.uTime.value = reduce ? 0 : t;
    camera.rotation.y += (-mx * 0.06 - camera.rotation.y) * 0.03;
    camera.rotation.x += (-my * 0.04 - camera.rotation.x) * 0.03;
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
