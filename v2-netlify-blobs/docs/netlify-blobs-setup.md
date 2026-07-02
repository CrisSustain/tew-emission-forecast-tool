# Deploying V2 — Netlify only, no Supabase, no Resend

V2 needs exactly one account: **Netlify**. Data is stored in [Netlify
Blobs](https://docs.netlify.com/blobs/overview/) (part of every Netlify
site, no signup), and the "Send Reminder" button opens a pre-filled
draft in the Owner's own mail app instead of sending server-side email.

## 1. Push this folder to a GitHub repo

The whole project (V1 + V2) can live in one repo. What matters for
deployment is which folder Netlify treats as the site root.

## 2. Create the Netlify site

1. Netlify → **Add new site** → Import from GitHub → pick this repo.
2. **Base directory:** `v2-netlify-blobs` (this is what tells Netlify to
   treat this subfolder as the site root — build/publish/functions paths in
   `netlify.toml` are then relative to it).
3. Build command: none needed (no build step — static HTML/CSS/JS). Leave
   blank or `echo "no build"`.
4. Publish directory: `public` (already set via `netlify.toml`, Netlify
   should pick it up automatically once Base directory is set).

Netlify Blobs is built into every Netlify site. In practice, automatic
site/token detection has proven unreliable on some deploys (observed error:
"The environment has not been configured to use Netlify Blobs"), so this
build configures it explicitly with a site ID + access token — see step 4.
Both come from Netlify itself, not a third-party service.

## 3. Generate your access codes

Pick a plaintext Owner code and a plaintext Management code (anything you
like, e.g. a passphrase). Compute their HMAC-SHA256 hash locally — you'll
paste only the hash into Netlify, never the plaintext code:

```js
// node -e "..."
const crypto = require('crypto');
const secret = 'CHOOSE-AND-REUSE-THIS-EXACT-STRING-BELOW';
console.log(crypto.createHmac('sha256', secret).update('your-owner-code').digest('hex'));
```

Placeholder codes are already wired up for a quick test deploy (change them
whenever you like — see "Rotating a code" below):

| Role | Plaintext code |
|------|------|
| Owner | `opal-lynx-1025` |
| Management | `amber-fjord-5848` |

## 4. Set Netlify environment variables

Site settings → Environment variables → add every variable in
`.env.example`. For the quick-test placeholder codes above, these exact
values work (same secret/hash pair used to generate them):

```
SESSION_SECRET=1f5f441c073e5cc9577d4c57971662fe1c656cd6fd9ebf794986a6b8ccc0fb45
CODE_HASH_SECRET=aaf43bedd7c37f8f6d431fc2c90c5bf9ae27c57a6168b8a9bf374c1f08cd2f29
OWNER_CODE_HASH=5f8239a026a287f7034f200fddea0a64c1ef6ac897128849a881881da9743a2f
MANAGEMENT_CODE_HASH=26d51b305fb577502a68e7216af4bd0b59393c83c55fe90ea12d274a2860b26a
REMINDER_EMAIL=eckaiser@gmail.com
DEFAULT_REFERENCE_BASIS=prior_year
```

Then add two more, specific to your site (no shared placeholder possible —
each Netlify site has its own ID and needs its own access token):

- **`NETLIFY_BLOBS_SITE_ID`** — Site settings → General → Site details →
  copy the **Site ID**.
- **`NETLIFY_BLOBS_TOKEN`** — click your avatar (top right) → User settings
  → Applications → **New access token**. Give it any name, no special
  scopes needed. Copy the token immediately (Netlify only shows it once).

## 5. Deploy

Push to `main`. Netlify builds and deploys automatically. On first use,
each Netlify Function that reads `monthly_values` / `annual_legacy_values`
auto-seeds the Blobs store with the same TEW 2021–2026 figures baked into
`netlify/functions/_shared/seed.js` (extracted from the source Excel
workbooks) — no manual seed script needed.

## 6. Rotating an access code later

1. Pick a new plaintext code.
2. Compute its hash with the same `CODE_HASH_SECRET` (see step 3).
3. Update `OWNER_CODE_HASH` or `MANAGEMENT_CODE_HASH` in Netlify's
   environment variables and redeploy (or trigger "Clear cache and deploy"
   — env var changes need a new deploy to take effect).
4. Share the new plaintext code. The old one stops working immediately.

## What's different from V1 (Supabase build)

| | V1 (`../V1_with Supabase`) | V2 (this folder) |
|---|---|---|
| Database | Supabase Postgres + RLS | Netlify Blobs (built into Netlify) |
| Email reminder | Resend, server-sent | `mailto:` link, opens Owner's own mail client |
| Settings (reminder email, default basis) | Stored in DB, editable via API | Fixed at deploy time via env vars |
| Accounts needed | Supabase + Netlify + Resend | Netlify only |
| Seeding | Manual SQL run once | Automatic on first read |

Functionally identical otherwise: same forecast math (Section 9), same 5
views, same role-based access (Owner/Management), same PDF/CSV export.

## Limitation worth knowing

Netlify Blobs read-modify-write here (`_shared/data.js`) is not
transactional — two simultaneous writes to the *same* month from two
different tabs could race. Given this tool has a single Owner entering data
occasionally, that's not a practical risk, but it's why V1's Postgres
`upsert` is the more robust choice if this ever needs multiple concurrent
editors.
