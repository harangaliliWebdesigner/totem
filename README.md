# TOTEM

Let your spirit animal find you. Static HTML version of the TOTEM site: 48 animal totems, a slowly turning ring of face-down cards on the home page (`index.html`; the earlier shuffle deck is kept in `home-shuffle.html`), and a page per animal with its 3D star constellation.

Run locally:

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Ask your totem (Claude API)

Each totem page has an "Ask [Animal] a question:" field in a banner under the 3D animal. On every visit the animal also types out a new invitation to ask, written by Claude through the same function (`greet: true`); if that fails, `js/totem-ask.js` uses a spare line. The banner's sway, speed and star spacing are in the tweak zone of that file. The question goes to `api/ask.js`, a Vercel serverless function that calls the Claude API with that totem's meaning (from `data/totems.json`) and answers in the animal's voice.

The API key must stay on the server, so this part only works when the site runs on Vercel:

1. Import this repo in Vercel (Framework preset: Other, no build command).
2. In Project Settings → Environment Variables add `ANTHROPIC_API_KEY` (from console.anthropic.com).
3. Optional: `CLAUDE_MODEL` (default `claude-haiku-5-5`), `ALLOWED_ORIGINS` (e.g. `https://your-domain.com`) to only accept questions from your own site.

Test locally with the Vercel CLI (a plain `python3 -m http.server` serves the pages but not the API):

```bash
npm i -g vercel
vercel link
vercel env pull        # or create .env.local with ANTHROPIC_API_KEY=...
vercel dev             # http://localhost:3000
```

After editing a totem's text, rebuild the data the API uses: `node scripts/build-totem-data.js`.

## Hebrew

The Hebrew site lives in `he/`: the home page, the 48 animals, About and Contact. Terms and Privacy exist in English only. `js/totem-lang.js` adds the link between a page and the same page in the other language.

The files in `he/` are generated from the English pages, so don't edit them. After changing an English page or a Hebrew text run:

```bash
node scripts/build-hebrew.js
```

- `data/he/<animal>.md`: the text of each animal; `data/he/names.json`: names and grammatical gender.
- The short texts of the pages are in `scripts/build-hebrew.js`. If an English text it replaces was changed, it stops and says which.
- `css/hebrew.css`: right-to-left layout and the Hebrew typeface (Frank Ruhl Libre, `fonts/totem-hebrew.woff2`, OFL).
- `api/ask.js` answers as the animal in Hebrew when the page sends `lang: "he"`; it reads `data/totems-he.json`, which the script writes.
