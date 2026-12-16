// Builds data/totems.json from the totem pages, so the "ask your totem" API
// knows each animal's meaning. Re-run after changing a totem page:
//   node scripts/build-totem-data.js
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const dir = path.join(root, 'totems');
const decode = (s) => s
  .replace(/&nbsp;/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));
const toText = (html) => decode(html
  .replace(/<\/(p|h[1-6]|li|blockquote)>/gi, '\n')
  .replace(/<br\s*\/?>/gi, '\n')
  .replace(/<[^>]+>/g, ''))
  .replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();

const out = {};
for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.html')).sort()) {
  const html = fs.readFileSync(path.join(dir, file), 'utf8');
  const slug = file.replace(/\.html$/, '');
  const name = (html.match(/<h1 class="c-title-5"[^>]*>([^<]*)<\/h1>/) || [])[1];
  const take = (html.match(/<meta content="([^"]*)" name="description">/) || [])[1];
  const body = (html.match(/<div class="c-text-1 w-richtext">([\s\S]*?)<\/div>\s*<div class="e-popup--stars">/) || [])[1];
  if (!name || !body) { console.warn('skipped', file); continue; }
  out[slug] = { name: decode(name), takeaway: decode(take || ''), meaning: toText(body) };
}
fs.writeFileSync(path.join(root, 'data', 'totems.json'), JSON.stringify(out, null, 1));
console.log('wrote', Object.keys(out).length, 'totems');
