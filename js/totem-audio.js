/* TOTEM — background music with a fixed on/off button.
   Starts off (browsers block sound until the visitor clicks). Once turned on,
   the choice and the playback position carry over between pages. */
(function () {
  var SRC = 'audio/totem-night-sky.mp3';
  var VOLUME = 0.55;
  var SAY = document.documentElement.lang === 'he'
    ? { on: 'צליל פועל', off: 'צליל כבוי', turnOn: 'הפעלת המוזיקה', turnOff: 'כיבוי המוזיקה' }
    : { on: 'sound on', off: 'sound off', turnOn: 'Turn music on', turnOff: 'Turn music off' };
  var KEY = 'totem-sound', POS = 'totem-sound-pos';

  var store = {
    get: function (k, s) { try { return (s ? sessionStorage : localStorage).getItem(k); } catch (e) { return null; } },
    set: function (k, v, s) { try { (s ? sessionStorage : localStorage).setItem(k, v); } catch (e) {} }
  };

  var css = document.createElement('style');
  css.textContent =
    '.snd{position:fixed;top:18px;right:18px;z-index:2000;display:flex;align-items:center;gap:10px;height:44px;padding:0 16px 0 14px;border:1px solid #cbd4e540;border-radius:99px;background:#060c1eb3;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);color:#cbd4e5;font:12px/1 Merriweather,serif;letter-spacing:1.5px;cursor:pointer;transition:border-color .3s,background-color .3s,opacity .3s;opacity:.8}' +
    '.snd:hover{opacity:1;border-color:#cbd4e580}' +
    '.snd:focus-visible{outline:2px solid #cbd4e5;outline-offset:3px}' +
    '.snd-bars{display:flex;align-items:flex-end;gap:3px;height:14px}' +
    '.snd-bars i{display:block;width:2px;height:3px;border-radius:1px;background:currentColor;transition:height .3s}' +
    '.snd.on .snd-bars i{animation:sndBar 1.2s ease-in-out infinite}' +
    '.snd.on .snd-bars i:nth-child(2){animation-delay:-.4s}.snd.on .snd-bars i:nth-child(3){animation-delay:-.8s}.snd.on .snd-bars i:nth-child(4){animation-delay:-.2s}' +
    '@keyframes sndBar{0%,100%{height:3px}50%{height:14px}}' +
    '@media (max-width:767px){.snd{top:12px;right:12px;padding:0 13px}.snd-label{display:none}}' +
    '@media (prefers-reduced-motion:reduce){.snd.on .snd-bars i{animation:none;height:9px}}' +
    '@media print{.snd{display:none}}';
  document.head.appendChild(css);

  var audio = new Audio(SRC);
  audio.loop = true;
  audio.preload = 'none';
  audio.volume = 0;

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'snd';
  btn.innerHTML = '<span class="snd-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="snd-label"></span>';
  var label = btn.querySelector('.snd-label');

  var fadeTimer = null;
  function fadeTo(target, ms, done) {
    clearInterval(fadeTimer);
    var start = audio.volume, t0 = Date.now();
    fadeTimer = setInterval(function () {
      var k = Math.min(1, (Date.now() - t0) / ms);
      audio.volume = start + (target - start) * k;
      if (k === 1) { clearInterval(fadeTimer); if (done) done(); }
    }, 30);
  }

  function render(on) {
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.setAttribute('aria-label', on ? SAY.turnOff : SAY.turnOn);
    label.textContent = on ? SAY.on : SAY.off;
  }

  var waitingForGesture = false;
  function play() {
    var saved = parseFloat(store.get(POS, true));
    if (audio.preload === 'none') { audio.preload = 'auto'; if (saved > 0) { try { audio.currentTime = saved; } catch (e) {} } }
    return audio.play().then(function () { fadeTo(VOLUME, 1800); render(true); });
  }
  function turnOn() {
    store.set(KEY, 'on');
    render(true);
    play().catch(function () { render(false); });
  }
  function turnOff() {
    store.set(KEY, 'off');
    render(false);
    fadeTo(0, 600, function () { audio.pause(); });
  }

  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    waitingForGesture = false;
    btn.classList.contains('on') ? turnOff() : turnOn();
  });

  // If music was on on the previous page, resume it. Browsers may require a
  // fresh click first, so fall back to starting on the visitor's next interaction.
  function resumeOnGesture() {
    if (!waitingForGesture) return;
    waitingForGesture = false;
    play().catch(function () {});
  }
  function init() {
    document.body.appendChild(btn);
    render(false);
    if (store.get(KEY) === 'on') {
      render(true);
      play().catch(function () {
        waitingForGesture = true;
        ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
          document.addEventListener(ev, resumeOnGesture, { once: true, capture: true });
        });
      });
    }
  }
  addEventListener('pagehide', function () { if (!audio.paused) store.set(POS, String(audio.currentTime), true); });
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
})();
