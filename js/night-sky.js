/* TOTEM — home page night sky.
   The 12 zodiac constellations sit on a ring around the viewer and turn very
   slowly around the Y axis, over a twinkling star field. Needs Three.js. */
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
  // ────────────────────────────────────────────────────────

  // Simplified star patterns, shaped after the zodiac constellations.
  var ZODIAC = [
    { name: 'Aries', p: [[0,0],[1.6,.5],[2.6,1.1],[3,1.8]], l: [[0,1],[1,2],[2,3]] },
    { name: 'Taurus', p: [[0,0],[1,.7],[2,1.3],[3.8,2.6],[1.1,-.1],[2.1,.2],[3.9,.9],[-1.2,-.6],[-2.2,-1.4]], l: [[0,1],[1,2],[2,3],[0,4],[4,5],[5,6],[0,7],[7,8]] },
    { name: 'Gemini', p: [[0,4],[.2,3],[.1,2],[-.2,1],[-.4,0],[1.5,4.2],[1.6,3.1],[1.8,2],[2,1],[2.3,0]], l: [[0,1],[1,2],[2,3],[3,4],[5,6],[6,7],[7,8],[8,9],[1,6],[2,7]] },
    { name: 'Cancer', p: [[0,0],[0,1],[-.9,2],[.9,2.2],[.1,-1.3]], l: [[0,1],[1,2],[1,3],[0,4]] },
    { name: 'Leo', p: [[0,0],[.3,.8],[.1,1.6],[-.5,2.1],[-1.1,1.9],[-1.2,1.3],[2.8,1],[4.2,.3],[2.7,-.2]], l: [[0,1],[1,2],[2,3],[3,4],[4,5],[1,6],[6,7],[7,8],[8,0]] },
    { name: 'Virgo', p: [[0,0],[1,.4],[2,.3],[3,1],[3.8,2],[2.5,-.8],[3.6,-1.6],[1.2,1.6],[1.6,2.6]], l: [[0,1],[1,2],[2,3],[3,4],[2,5],[5,6],[1,7],[7,8]] },
    { name: 'Libra', p: [[0,0],[1.4,.3],[.8,1.6],[-.2,-1.4],[1.6,-1.1]], l: [[0,1],[1,2],[2,0],[0,3],[1,4]] },
    { name: 'Scorpio', p: [[0,3],[.4,2.4],[.9,3],[.5,1.6],[.6,.6],[.4,-.4],[.8,-1.3],[1.6,-1.7],[2.4,-1.4],[2.6,-.8],[2.2,-.5]], l: [[0,1],[1,2],[1,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10]] },
    { name: 'Sagittarius', p: [[0,0],[1,0],[1.2,1],[.3,1.1],[.7,1.8],[2.1,.9],[2.3,.1],[-.8,.6]], l: [[0,1],[1,2],[2,3],[3,0],[3,4],[4,2],[2,5],[5,6],[6,1],[0,7],[7,3]] },
    { name: 'Capricorn', p: [[0,0],[1.2,-1.4],[2.4,-1.6],[3.6,-.8],[4.2,.2],[2.2,-.2],[.4,.6]], l: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[0,6]] },
    { name: 'Aquarius', p: [[0,0],[1,.4],[2,.1],[2.6,.9],[3.4,.5],[1.4,-.8],[2.2,-1.3],[3,-1],[3.8,-1.6]], l: [[0,1],[1,2],[2,3],[3,4],[1,5],[5,6],[6,7],[7,8]] },
    { name: 'Pisces', p: [[0,0],[1.4,.6],[2.8,1.2],[4,1.6],[4.6,2.2],[4.2,2.8],[3.6,2.4],[.8,1.2],[1.4,2.4],[1.6,3.4],[1.2,4],[2,4.2]], l: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,3],[0,7],[7,8],[8,9],[9,10],[10,11],[11,9]] }
  ];
  var HEIGHTS = [5, -6, 8, -3, 2, -8, 6, -5, 9, -2, 4, -7];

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

  // ── zodiac ring ──
  var ring = new T.Group();
  function label(text) {
    var c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = 512; c.height = 96;
    x.font = '300 44px Merriweather, Georgia, serif';
    x.fillStyle = '#cbd4e5';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    if ('letterSpacing' in x) x.letterSpacing = '10px';
    x.fillText(text.toUpperCase(), 256, 48);
    var tex = new T.CanvasTexture(c);
    var sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, opacity: LABEL_OPACITY, depthWrite: false }));
    sp.scale.set(5.6, 1.05, 1);
    return sp;
  }
  ZODIAC.forEach(function (z, i) {
    var cx = 0, cy = 0, minY = Infinity;
    z.p.forEach(function (q) { cx += q[0]; cy += q[1]; });
    cx /= z.p.length; cy /= z.p.length;
    var S = 1.9;
    var pts = z.p.map(function (q) { return [(q[0] - cx) * S, (q[1] - cy) * S]; });
    pts.forEach(function (q) { minY = Math.min(minY, q[1]); });

    var g = new T.Group();
    var pos = [], size = [];
    pts.forEach(function (q, k) { pos.push(q[0], q[1], 0); size.push(k % 3 === 0 ? 13 : 8 + Math.random() * 3); });
    g.add(makeStars(pos, size, 0.5));

    var lp = [];
    z.l.forEach(function (e) { var a = pts[e[0]], b = pts[e[1]]; lp.push(a[0], a[1], 0, b[0], b[1], 0); });
    var lg = new T.BufferGeometry();
    lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3));
    g.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0x8ab4ff, transparent: true, opacity: LINE_OPACITY, depthWrite: false })));

    var lb = label(z.name);
    lb.position.set(0, minY - 1.6, 0);
    g.add(lb);

    var a = (i / ZODIAC.length) * Math.PI * 2;
    var y = HEIGHTS[i];
    g.position.set(Math.sin(a) * RING_RADIUS, y, -Math.cos(a) * RING_RADIUS);
    g.lookAt(0, y, 0);
    g.rotateZ((Math.random() - 0.5) * 0.5);
    ring.add(g);
  });
  scene.add(ring);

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
    starMat.uniforms.uTime.value = reduce ? 0 : t;
    camera.rotation.y += (-mx * 0.06 - camera.rotation.y) * 0.03;
    camera.rotation.x += (-my * 0.04 - camera.rotation.x) * 0.03;
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
