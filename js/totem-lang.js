/* TOTEM — the link between the English and the Hebrew site.
   Every page leads to the same page in the other language: totems/lion.html <-> he/totems/lion.html.
   It looks like the sound button (js/totem-audio.js) and sits next to it; on the home page it sits
   beside the animal of the opposite corner. */
(function () {
  var he = document.documentElement.lang === 'he';
  var css = document.createElement('style');
  css.textContent = (he ? '' :
    '@font-face{font-family:"Totem Hebrew";src:url(' + new URL('fonts/totem-hebrew.woff2', document.baseURI) + ') format("woff2");font-weight:300 900;font-style:normal;font-display:swap;size-adjust:112%;unicode-range:U+590-5FF}') +
    '.lang{position:fixed;top:18px;inset-inline-end:var(--lang-end,164px);z-index:2000;display:flex;align-items:center;height:44px;padding:0 16px;box-sizing:border-box;border:1px solid #cbd4e540;border-radius:99px;background:#060c1eb3;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);color:#cbd4e5;font:12px/1 "Totem Hebrew",Merriweather,serif;letter-spacing:1.5px;text-decoration:none;transition:border-color .3s,opacity .3s;opacity:.8}' +
    '.lang:hover{opacity:1;border-color:#cbd4e580}' +
    '.lang:focus-visible{outline:2px solid #cbd4e5;outline-offset:3px}' +
    '@media (max-width:767px){.lang{top:12px;padding:0 13px}}' +
    '@media (max-width:479px){.about-nav .about-nav-links{gap:12px}.about-nav .about-nav-link{letter-spacing:.5px;font-size:10px}.about-nav .about-nav-logo{letter-spacing:2px;font-size:14px}}' +
    '@media print{.lang{display:none}}';
  document.head.appendChild(css);

  function init() {
    var root = new URL('.', document.baseURI).pathname;         // the site's own folder, wherever it is hosted
    var page = location.pathname.slice(root.length);
    var a = document.createElement('a');
    a.className = 'lang';
    a.href = root + (he ? page.replace(/^he(\/|$)/, '') : 'he/' + page);
    a.lang = a.hreflang = he ? 'en' : 'he';
    a.textContent = he ? 'English' : 'עברית';
    document.body.appendChild(a);
    // stay beside the sound button, however wide its words are
    var snd = document.querySelector('.snd');
    var menu = document.querySelector('.about-nav-links');
    function fit() {
      var b = snd.getBoundingClientRect(), W = document.documentElement.clientWidth;
      a.style.setProperty('--lang-end', Math.round((he ? b.right : W - b.left) + 10) + 'px');
      // on the pages with a menu at the top (About, Contact) its links make room for the two buttons
      if (menu) {
        var l = a.getBoundingClientRect(), pad = parseFloat(getComputedStyle(menu.parentNode).paddingInlineEnd);
        menu.style.marginInlineEnd = Math.round((he ? l.right : W - l.left) - pad + (W < 480 ? 12 : 28)) + 'px';
      }
    }
    if (snd) { fit(); var ro = new ResizeObserver(fit); ro.observe(snd); ro.observe(a); addEventListener('resize', fit); }
  }
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
})();
