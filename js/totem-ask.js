/* TOTEM — "ask your totem a question": sends the question to /api/ask
   and shows the totem's answer in a popup under the field. */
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
  var busy = false, typer = null;

  function show(state, text) {
    pop.hidden = false;
    pop.className = 'ask-pop is-' + state;
    clearInterval(typer);
    if (state === 'loading') {
      who.textContent = 'The ' + name + ' is listening…';
      out.textContent = '';
    } else if (state === 'error') {
      who.textContent = 'The ' + name + ' is quiet';
      out.textContent = text;
    } else {
      who.textContent = 'The ' + name + ' answers';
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
      body: JSON.stringify({ totem: form.getAttribute('data-totem'), question: q })
    })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          if (!r.ok || !d.answer) throw new Error(d.error || (r.status === 404 ? 'This needs the site to run on Vercel (or "vercel dev") to answer.' : 'The totem could not answer right now. Try again soon.'));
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
    setTimeout(function () { pop.hidden = true; }, 250);
    field.focus();
  });
});
