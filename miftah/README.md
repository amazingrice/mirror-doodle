# Miftah (مفتاح) — learn Chinese

A small, fast website for learning Mandarin Chinese, built for Cloudflare (Pages + D1).

**How it works**
1. Create an account.
2. Pick a language: العربية (coming soon) or 中文.
3. One lesson per day. Press **Start** and a 15-minute session begins; the clock is always visible. When it ends, the day is done and the next lesson unlocks tomorrow (enforced per account, across devices).

**Curriculum** (`public/content.js`, 22 days, 128 items): tones first (mā má mǎ mà ma), then high-frequency words in small sets of five, each day closing with a sentence built only from known words. Inside a session: new words are introduced one at a time (hanzi, pinyin, meaning, audio) and checked immediately, then the rest of the 15 minutes is mixed practice — read, recall, listen, tone and sentence-building — chosen by spaced repetition (Leitner boxes, intervals 1/2/4/7/15/30 days) so weak and due items come back first. After day 22 every session is review.

**Design rules**: one action per screen, no explanatory copy, no emoji/gradients/card grids/animation flourishes, one accent colour (seal red) used only for the clock bar and wrong answers, serif Chinese type, light and dark mode.

**Stack**: plain HTML/CSS/JS front end (no build step) · Cloudflare Pages Functions (`functions/api`) · Cloudflare D1 (SQLite) · passwords hashed with PBKDF2-SHA256, sessions are random tokens stored hashed in D1 behind an HttpOnly cookie.

**Status:** deployed at https://miftah.itqaniworks.com (Pages project `miftah`, D1 `miftah-db`).

## Run locally
```bash
cd miftah
npm install
npm run dev          # applies migrations to a local D1, serves http://localhost:8788
```

## Deploy to Cloudflare at miftah.itqaniworks.com
1. Make sure `itqaniworks.com` is on Cloudflare (it's your zone) and note your **Account ID** (Workers & Pages → right sidebar).
2. Create an **API token** (My Profile → API Tokens → Create) with:
   - Account · Cloudflare Pages · Edit
   - Account · D1 · Edit
   - Zone · DNS · Edit and Zone · Zone · Read (zone `itqaniworks.com`)
3. Run the setup script once (idempotent):
   ```bash
   cd miftah && npm install
   export CLOUDFLARE_API_TOKEN=...   CLOUDFLARE_ACCOUNT_ID=...
   npm run setup:cloudflare
   ```
   It creates the D1 database and Pages project, applies migrations, deploys the site + API (bundled into a single worker by `scripts/build-worker.mjs`), attaches the custom domain `miftah.itqaniworks.com` and creates its proxied DNS CNAME.
4. **Auto-deploy on every push to `main`:** add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` as repository secrets (Settings → Secrets and variables → Actions). `.github/workflows/deploy-miftah.yml` does the rest.

## Adding more lessons or languages
Lessons live in `public/content.js` as `[hanzi, pinyin, english]` rows — add rows or whole lessons and they appear automatically.

## API
| Method | Path | |
|---|---|---|
| POST | `/api/register` | `{username, password}` → creates account + session |
| POST | `/api/login` | `{username, password}` (10 failures / 15 min / username, then 429) |
| POST | `/api/logout` | |
| GET | `/api/me` | current user or `null` |
| GET / PUT | `/api/progress` | load / save the signed-in user's progress JSON |
