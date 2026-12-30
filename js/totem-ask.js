/* TOTEM — the question banner under the 3D animal on every totem page.
   - The animal invites the visitor to ask: a new line from Claude on every visit (/api/ask, greet), typed out in front of them.
   - The question goes to /api/ask, and the answer takes the invitation's place.
   - The frame is drawn in stars and thin lines like the animals; the field twinkles; the whole thing sways on its Y axis. */
var ASK_HE = document.documentElement.lang === 'he';      // the Hebrew pages, he/totems/
document.addEventListener('DOMContentLoaded', function () {
  var form = document.querySelector('[data-ask]');
  if (!form) return;
  var field = form.querySelector('textarea');
  var send = form.querySelector('.ask-send');
  var pop = form.querySelector('.ask-pop');
  var who = form.querySelector('.ask-who');
  var out = form.querySelector('.ask-answer');
  var close = form.querySelector('.ask-close');
  var name = form.getAttribute('data-name');
  var SAY = {
    listening: 'The ' + name + ' is listening…',
    quiet: 'The ' + name + ' is quiet',
    answers: 'The ' + name + ' answers',
    offline: 'This needs the site to run on Vercel (or "vercel dev") to answer.',
    failed: 'The totem could not answer right now. Try again soon.'
  };
  if (ASK_HE) {
    var she = form.getAttribute('data-gender') === 'f';
    SAY = {
      listening: name + (she ? ' מקשיבה…' : ' מקשיב…'),
      quiet: name + (she ? ' שותקת' : ' שותק'),
      answers: name + ' עונה',
      offline: 'כדי לקבל תשובה האתר צריך לרוץ על Vercel.',
      failed: 'הטוטם לא הצליח לענות כרגע. נסו שוב בעוד רגע.'
    };
  }
  var busy = false, typer = null;
  var slot = form.parentNode, col = slot.parentNode;

  // while the animal speaks, on wide screens the banner grows upwards and the page stays still
  function speaking(on) {
    if (on && !slot.classList.contains('is-held') && matchMedia('(min-width: 992px)').matches) {
      slot.style.height = slot.offsetHeight + 'px';
      slot.classList.add('is-held');
    } else if (!on) {
      slot.style.height = '';
      slot.classList.remove('is-held');
    }
    form.classList.toggle('is-speaking', on);
    col.classList.toggle('is-speaking', on && slot.classList.contains('is-held'));
  }

  function show(state, text) {
    speaking(true);
    pop.hidden = false;
    pop.className = 'ask-pop is-' + state;
    clearInterval(typer);
    if (state === 'loading') {
      who.textContent = SAY.listening;
      out.textContent = '';
    } else if (state === 'error') {
      who.textContent = SAY.quiet;
      out.textContent = text;
    } else {
      who.textContent = SAY.answers;
      // reveal the answer word by word
      var words = text.split(/(\s+)/), i = 0;
      out.textContent = '';
      typer = setInterval(function () {
        out.textContent += words.slice(i, i + 2).join('');
        i += 2;
        if (i >= words.length) clearInterval(typer);
      }, 28);
    }
    requestAnimationFrame(function () { pop.classList.add('is-open'); });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var q = field.value.trim();
    if (busy) return;
    if (q.length < 2) { field.focus(); return; }
    busy = true;
    send.disabled = true;
    show('loading');
    fetch('/api/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ totem: form.getAttribute('data-totem'), question: q, lang: document.documentElement.lang })
    })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          if (!r.ok || !d.answer) throw new Error(d.error || (r.status === 404 ? SAY.offline : SAY.failed));
          return d.answer;
        });
      })
      .then(function (a) { show('answer', a); })
      .catch(function (err) { show('error', err.message); })
      .then(function () { busy = false; send.disabled = false; });
  });

  // Enter sends, Shift+Enter adds a new line
  field.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit ? form.requestSubmit() : send.click(); }
  });
  close.addEventListener('click', function () {
    clearInterval(typer);
    pop.classList.remove('is-open');
    setTimeout(function () { pop.hidden = true; speaking(false); }, 250);
    field.focus();
  });

  // the animal measured its space before the banner below it existed: let it measure again
  dispatchEvent(new Event('resize'));
  greet(form, name);
  sway(form, slot, pop);
});

/* ── the invitation ─────────────────────────────────────── */
function greet(form, name) {
  // used when Claude can't be reached
  var SPARE = [
    'Please, go ahead. I am listening.',
    'You came this far. Ask me what you came to ask.',
    'Go on. I have all night.',
    'There is something you want to ask. I can wait.',
    'Come closer, and ask me anything.',
    'Say it simply. I will understand.'
  ];
  if (ASK_HE) SPARE = [
    'בבקשה, שאלו. אני כאן.',
    'הגעתם עד לכאן. שאלו את מה שבאתם לשאול.',
    'קדימה, שאלו. כל הלילה לפנינו.',
    'יש משהו שאתם רוצים לשאול. אפשר גם לאט.',
    'התקרבו, ושאלו כל דבר.',
    'שאלו במילים פשוטות. אני אבין.'
  ];
  var TYPE_MS = 55;                       // per letter
  var p = form.querySelector('.ask-invite');
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var run = 0;

  function el(cls, text) { var s = document.createElement('span'); s.className = cls; s.textContent = text || ''; return s; }

  function write(line, mine) {
    // the whole line is laid out from the start, so words never jump while it is being typed
    var wrap = document.createElement('span'), on = el('on'), caret = el('ask-caret'), off = el('off', line), i = 0;
    wrap.append(on, caret, off);
    p.replaceChildren(wrap);
    if (still) { on.textContent = line; off.textContent = ''; p.classList.add('is-done'); return; }
    (function next() {
      if (mine !== run) return;
      i++;
      on.textContent = line.slice(0, i);
      off.textContent = line.slice(i);
      if (i >= line.length) { p.classList.add('is-done'); return; }
      setTimeout(next, /[.,?!…]/.test(line[i - 1]) ? TYPE_MS * 6 : TYPE_MS * (.6 + Math.random() * .8));
    })();
  }

  function start() {
    var mine = ++run, stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 8000);
    p.classList.remove('is-done');
    p.replaceChildren(el('ask-caret'));
    fetch('/api/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ totem: form.getAttribute('data-totem'), greet: true, lang: document.documentElement.lang }),
      signal: stop.signal
    })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { if (!d.line) throw new Error('empty'); return d.line; })
      .catch(function () { return SPARE[Math.floor(Math.random() * SPARE.length)]; })
      .then(function (line) { clearTimeout(timer); if (mine === run) write(line, mine); });
  }
  start();
  // coming back with the browser's Back button is a new visit too
  addEventListener('pageshow', function (e) { if (e.persisted) start(); });
}

/* ── the lines, the twinkling and the swaying ───────────── */
function sway(form, slot, pop) {
  // tweak zone
  var ANGLE = 9;            // degrees to each side
  var SECONDS = 11;         // one full sway, there and back
  var STEP = 34;            // distance between the stars of the frame, in px
  var PAD = 20;             // the canvas reaches this far outside the banner (as in totem-page.css)

  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cv = form.querySelector('.ask-lines'), g = cv.getContext('2d');
  var row = form.querySelector('.ask-row'), field = form.querySelector('textarea');
  var stars = [], lines = [], W = 0, H = 0, over = false, seen = true;
  var phase = 0, speed = 1, turn = 1, glow = 0, last = 0;

  // the same soft star the animals are made of
  var dot = document.createElement('canvas'), d = dot.getContext('2d'), s = d.createRadialGradient(16, 16, 0, 16, 16, 16);
  dot.width = dot.height = 32;
  s.addColorStop(0, 'rgba(255,255,255,1)'); s.addColorStop(.3, 'rgba(220,235,255,.9)');
  s.addColorStop(.7, 'rgba(180,210,255,.3)'); s.addColorStop(1, 'rgba(150,190,255,0)');
  d.fillStyle = s; d.fillRect(0, 0, 32, 32);

  function rnd(a) { return (Math.random() - .5) * 2 * a; }
  // points along a rectangle, corners included
  function around(x, y, w, h, step, wobble) {
    var out = [], c = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
    for (var i = 0; i < 4; i++) {
      var a = c[i], b = c[(i + 1) % 4], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
      for (var k = 0; k < n; k++) out.push({
        x: a[0] + (b[0] - a[0]) * (k + (k ? rnd(.25) : 0)) / n + rnd(wobble),
        y: a[1] + (b[1] - a[1]) * (k + (k ? rnd(.25) : 0)) / n + rnd(wobble), corner: !k
      });
    }
    return out;
  }
  function join(a, b, o, f) { lines.push({ a: a, b: b, o: o, f: f }); }
  function star(p, r, o, tw, f) { p.r = r; p.o = o; p.tw = tw; p.f = f; p.t = Math.random() * 6.28; p.v = .7 + Math.random() * 1.6; stars.push(p); }

  function build() {
    W = form.offsetWidth; H = form.offsetHeight;
    var dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = (W + PAD * 2) * dpr; cv.height = (H + PAD * 2) * dpr;
    g.setTransform(dpr, 0, 0, dpr, PAD * dpr, PAD * dpr);
    stars = []; lines = [];
    // the frame: two loose strands, woven together where their stars are close, like the animals' bodies
    var out = around(3, 3, W - 6, H - 6, STEP, 3), inn = around(13, 13, W - 26, H - 26, STEP * 1.25, 3);
    [out, inn].forEach(function (ring, q) {
      ring.forEach(function (p, i) {
        join(p, ring[(i + 1) % ring.length], q ? .3 : .5);
        star(p, p.corner && !q ? 6.5 : Math.random() < .14 ? 4.5 : 2.3, p.corner && !q ? 1 : .85, .25);
      });
    });
    out.forEach(function (p) { inn.forEach(function (q) { if (Math.hypot(p.x - q.x, p.y - q.y) < STEP * .95) join(p, q, .24); }); });
    // the field: one fine line, with stars that twinkle
    var x = row.offsetLeft, y = row.offsetTop, f = around(x, y, row.offsetWidth, row.offsetHeight, 46, 0);
    f.forEach(function (p, i) {
      join(p, f[(i + 1) % f.length], .5, 1);
      star(p, p.corner ? 4.5 : 2.5 + Math.random() * 2, 1, .85, 1);
    });
  }

  function draw(t) {
    g.clearRect(-PAD, -PAD, W + PAD * 2, H + PAD * 2);
    g.lineWidth = 1;
    lines.forEach(function (l) {
      g.strokeStyle = 'rgba(' + (l.f ? '190,214,255,' : '138,180,255,') + (l.f ? l.o + glow * .4 : l.o) + ')';
      g.beginPath(); g.moveTo(l.a.x, l.a.y); g.lineTo(l.b.x, l.b.y); g.stroke();
    });
    stars.forEach(function (p) {
      var k = still ? .6 : Math.pow((1 + Math.sin(t * p.v * (p.f ? 1.5 : 1) + p.t)) / 2, p.f ? 3 : 1);   // 0 to 1
      var r = p.r * (p.f ? .75 + k * 1.25 : 1);
      g.globalAlpha = p.o * (1 - p.tw + p.tw * k);
      g.drawImage(dot, p.x - r, p.y - r, r * 2, r * 2);
      if (p.f && k > .6) {     // at its brightest, a small cross of light
        var c = (k - .6) * 2.5 * r * 1.6;
        g.globalAlpha *= .7; g.strokeStyle = '#fff'; g.lineWidth = .7;
        g.beginPath(); g.moveTo(p.x - c, p.y); g.lineTo(p.x + c, p.y); g.moveTo(p.x, p.y - c); g.lineTo(p.x, p.y + c); g.stroke();
      }
    });
    g.globalAlpha = 1;
  }

  function frame(ms) {
    if (!seen) { last = 0; return; }
    requestAnimationFrame(frame);
    var t = ms / 1000, dt = last ? Math.min(.05, t - last) : 0, near = Math.min(1, dt * 5);
    last = t;
    var writing = document.activeElement === field, reading = !pop.hidden;
    glow += ((writing ? 1 : 0) - glow) * near;
    if (!still) {
      speed += ((over || writing || reading ? 0 : 1) - speed) * near;     // it slows to a stop under the pointer
      turn += ((writing || reading ? 0 : 1) - turn) * near;               // and faces the visitor while they write or read
      phase += dt * speed * 2 * Math.PI / SECONDS;
      form.style.transform = 'rotateY(' + (Math.sin(phase) * ANGLE * turn).toFixed(3) + 'deg)';
    }
    draw(t);
  }

  // the slot itself never turns, so the pointer can't lose the banner as it moves
  slot.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') over = true; });
  slot.addEventListener('pointerleave', function () { over = false; });
  new ResizeObserver(build).observe(form);
  new IntersectionObserver(function (e) {
    var now = e[e.length - 1].isIntersecting;
    if (now && !seen) { seen = true; requestAnimationFrame(frame); }
    seen = now;
  }).observe(slot);
  build();
  requestAnimationFrame(frame);
}
