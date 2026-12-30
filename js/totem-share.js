/* TOTEM — share buttons on the totem pages.
   Every link is built from the address the page is open at right now,
   so sharing works on any domain (GitHub Pages, Vercel, a custom domain). */
document.addEventListener('DOMContentLoaded', function () {
  var url = location.href.split('#')[0];
  var u = encodeURIComponent(url);
  var nameEl = document.querySelector('.print-page-wrapper .c-title-5');
  var name = nameEl ? nameEl.textContent.trim() : document.title;
  var descEl = document.querySelector('meta[name="description"]');
  var take = descEl ? descEl.getAttribute('content') : '';
  var text = document.documentElement.lang === 'he'
    ? 'חיית הטוטם שלי: ' + name + (take ? '. ' + take : '')
    : 'My TOTEM is the ' + name + (take ? ' — ' + take : '');

  var links = {
    facebook: 'https://www.facebook.com/sharer/sharer.php?u=' + u,
    linkedin: 'https://www.linkedin.com/sharing/share-offsite/?url=' + u,
    whatsapp: 'https://api.whatsapp.com/send?text=' + encodeURIComponent(text + '\n' + url)
  };

  document.querySelectorAll('[data-share]').forEach(function (a) {
    var kind = a.getAttribute('data-share');
    if (kind === 'pdf') {
      a.addEventListener('click', function (e) { e.preventDefault(); window.print(); });
      return;
    }
    if (!links[kind]) return;
    a.href = links[kind];
    a.target = '_blank';
    a.rel = 'noopener';
    // open the share dialog in a small window on desktop; on phones follow the link (opens the app)
    a.addEventListener('click', function (e) {
      if (kind === 'whatsapp' || window.matchMedia('(max-width: 767px)').matches) return;
      var w = window.open(a.href, 'totem-share', 'width=620,height=640,noopener');
      if (w) e.preventDefault();
    });
  });
});
