# Supabase Setup — TEW ESG project

This tool has not yet had a live Supabase project provisioned (no Supabase MCP
was available in the build session). Follow these steps once to bring the
project online, then the app works exactly as built.

## 1. Create the project

1. Go to [supabase.com/dashboard](https://supabase.com/dashboard) → New project.
2. **Name:** `TEW ESG` (shared across future TEW tools per the spec — this build
   only uses it for the Emission Forecast Tool).
3. **Plan:** Pro (always-on — management checks in intermittently, so the
   free tier's auto-pause is not acceptable per the spec).
4. Pick a region close to Germany (e.g. `eu-central-1`).
5. Save the generated database password somewhere safe (not needed by the app
   itself, only for direct DB admin access).

## 2. Run the schema and seed migrations

In the Supabase dashboard → SQL Editor, run these two files from this repo,
in order:

1. `supabase/migrations/0001_init.sql` — creates `monthly_values`,
   `annual_legacy_values`, `access_codes`, `settings`, enables RLS with no
   policies (deny-all for `anon`/`authenticated`), and revokes table
   privileges from those roles as a second layer of defense.
2. `supabase/migrations/0002_seed.sql` — seeds:
   - `access_codes` with the hashed Owner and Management codes
   - `settings.reminder_email` = `eckaiser@gmail.com` and
     `settings.default_reference_basis` = `prior_year`
   - `annual_legacy_values` for TEW 2021–2025 (VEA-reported annual totals,
     from the builder's ESG Master Data workbook, sheet `E1 CO2 val data`)
   - `monthly_values` for TEW 2026 Jan–Apr, as entered so far (from the
     builder's ESG Energie/Mediendaten workbook, sheet `04_Calc_CO2_Company`)

## 3. Access codes actually in use

The plaintext codes are **not** stored in this repo — only their
HMAC-SHA256 hashes (see `0002_seed.sql`). The codes chosen for this build
(auto-generated placeholders; change any time — see "Rotating a code" below):

| Role | Code |
|------|------|
| Owner | `opal-lynx-1025` |
| Management | `amber-fjord-5848` |

Share these with the two audiences per the spec. Change them before sharing
widely if you'd rather pick your own — see below.

## 4. Collect the keys

Supabase dashboard → Project Settings → API:

- **Project URL** → `SUPABASE_URL`
- **anon public key** → `SUPABASE_ANON_KEY` (not used for direct client
  access — RLS denies all — kept only for completeness)
- **service_role key** → `SUPABASE_SERVICE_ROLE_KEY` (server-side only,
  used by every Netlify Function; never expose this to the frontend)

## 5. Set Netlify environment variables

In the Netlify dashboard → Site settings → Environment variables, add every
variable listed in `.env.example`:

```
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
SUPABASE_ANON_KEY
SESSION_SECRET          <- generate: openssl rand -hex 32 (or use the value below)
CODE_HASH_SECRET        <- generate: openssl rand -hex 32 (or use the value below)
RESEND_API_KEY
RESEND_FROM_EMAIL
PUBLIC_APP_URL          <- e.g. https://tew-emission-forecast.netlify.app
```

`SESSION_SECRET` and `CODE_HASH_SECRET` used to compute the hashes in
`0002_seed.sql` (must match exactly, or the Owner/Management codes will stop
working):

```
SESSION_SECRET=1f5f441c073e5cc9577d4c57971662fe1c656cd6fd9ebf794986a6b8ccc0fb45
CODE_HASH_SECRET=aaf43bedd7c37f8f6d431fc2c90c5bf9ae27c57a6168b8a9bf374c1f08cd2f29
```

For `RESEND_API_KEY`: create an account at [resend.com](https://resend.com),
create an API key, and verify a sending domain (or use their test domain for
initial testing — see Resend's dashboard for the exact from-address format).

## 6. Deploy

Push this repo to `main`. Netlify (already connected to the GitHub repo per
the pre-build steps) will build and deploy automatically using
`netlify.toml` (`publish = "public"`, `functions = "netlify/functions"`).

## 7. Rotating an access code later

1. Pick a new plaintext code.
2. Compute its hash: `HMAC-SHA256(code, CODE_HASH_SECRET)` as a hex string —
   e.g. in Node: `crypto.createHmac('sha256', CODE_HASH_SECRET).update(code).digest('hex')`.
3. In Supabase SQL Editor:
   `update access_codes set code_hash = '<new hash>' where role_name = 'owner';`
   (or `'management'`).
4. Share the new plaintext code with the relevant audience. The old code
   stops working immediately.

## Tables

| Table | Purpose |
|-------|---------|
| `monthly_values` | year+month rows, TEW only. Category columns are nullable — `null` means that category hasn't been entered for that month yet (a gap), not zero. |
| `annual_legacy_values` | year-only rows for years before monthly tracking started (VEA-reported annual totals). |
| `access_codes` | Two rows (`owner`, `management`), `code_hash` only — never plaintext. |
| `settings` | Key–value store: `reminder_email`, `default_reference_basis`. |

## Authorization approach

No Supabase Auth session exists in this app — `auth.uid()` is never used.
RLS is enabled on every table with **no policies**, which denies all access
to the `anon` and `authenticated` Postgres roles by default; table
privileges for those roles are also explicitly revoked as a second layer.
All reads and writes happen through Netlify Functions using the
`service_role` key, which bypasses RLS entirely. Each function verifies a
short-lived HMAC-signed session token (issued by `auth-check.js` after a
successful code match) before touching the database — see
`netlify/functions/_shared/auth.js`.

## Build decision not fully specified in the spec

Section 9's forecast formula needs a *monthly* reference pattern for the
selected reference year. When the reference year (e.g. Vorjahr) only has an
`annual_legacy_values` total and no monthly breakdown — which is the case
for every year before 2026 in this dataset — the app falls back to an
evenly-distributed monthly pattern (`annual_total / 12`) and flags the
forecast as using "limited reference data" in the UI. This keeps the formula
uniform and avoids silently failing, at the cost of not knowing the real
seasonal shape for those years. Once a full second year of monthly data
exists (2027), Vorjahr comparisons will use real monthly seasonality
automatically.
