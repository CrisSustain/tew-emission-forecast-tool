# CLAUDE.md — TEW Emission Forecast Tool

This file orients any future Claude Code (or human) session working in this
repo. Full requirements live in `product-spec Emmsision foreceat.md` at the
repo root — read that first for anything not covered here.

## What this is

A Tier 3 (persisted data + role-based authorization) tool that tracks TEW's
monthly Scope 1 (stationary + mobile) and Scope 2 CO2e figures, forecasts
the full-year total from a seasonally weighted model, and compares against
prior years. Two roles, no individual user accounts: Owner (full access) and
Management (view-only), gated by two static shared access codes.

## Stack

- **Frontend:** plain HTML/CSS/JS, no build step, no framework. Single-page
  app (`public/index.html`) with hash-based view switching. Chart.js and
  jsPDF (+ jspdf-autotable) loaded via CDN `<script>` tags.
- **Backend:** Netlify Functions (`netlify/functions/*.js`, CommonJS). Every
  DB read/write goes through a function using the Supabase service role key
  — the frontend never talks to Supabase directly.
- **Database:** Supabase Postgres. RLS enabled, no policies, deny-all for
  `anon`/`authenticated`. See `docs/supabase-setup.md` for the full
  authorization rationale.
- **Email:** Resend, called directly via `fetch` from
  `netlify/functions/reminder-send.js` (no SDK dependency).

## Directory map

```
public/                    static site (Netlify publish dir)
  index.html                single-page shell, all 6 screens as <section>s
  css/style.css              dark navy theme (Section 10 palette) + light .a4-page for print/PDF
  js/
    api.js                   fetch wrapper, session token storage (sessionStorage)
    state.js                 in-memory app state + loadAll()
    forecast.js               Section 9 formula — pure functions, unit-tested manually (see below)
    chartRenderer.js         Chart.js config builder (stacked actual/forecast bars + reference line)
    format.js                 German number/date formatting helpers
    app.js                    router + bootstrap
    views/                    one module per screen (dashboard, chartView, comparison, dateneingabe, exportView, gate, basisToggle)
netlify/functions/
  _shared/                   supabase client, auth (token issue/verify, code hashing), response helpers
  auth-check.js                POST code -> session token
  monthly-values.js            GET (owner/mgmt) / POST (owner) upsert
  annual-legacy-values.js      GET (owner/mgmt) / POST (owner) upsert
  settings.js                  GET/POST, key set depends on role
  reminder-send.js             POST (owner) -> Resend email of missing months
supabase/migrations/
  0001_init.sql               schema + RLS
  0002_seed.sql                access codes (hashed), settings, seed data from source Excel
docs/supabase-setup.md        step-by-step: create project, run migrations, set env vars, deploy
```

## Key design decisions worth knowing before changing anything

- **`monthly_values` category columns are nullable per category, not just
  per row.** `null` = that category hasn't been entered for that month yet
  (a gap). This is required for Section 9's per-category gap detection to
  work, and is why the seed data has some months with e.g.
  `scope1_stationary_t = null` but real `scope2_t` values — see
  `supabase/migrations/0002_seed.sql` for the reasoning.
- **Session tokens are hand-rolled HMAC-signed strings**, not JWT library
  output, to avoid an extra dependency for something this simple. Format:
  `base64url(json payload).base64url(hmac signature)`. See
  `netlify/functions/_shared/auth.js`.
- **Access codes are never compared in the browser.** `auth-check.js` hashes
  the submitted code server-side and compares against `access_codes` using
  the service role key.
- **Reference-year fallback:** when a reference year (Vorjahr or a
  3-Jahres-Mittel candidate) only has an annual legacy total and no monthly
  breakdown, `forecast.js` falls back to an evenly-distributed monthly
  pattern (`annual_total / 12`) and flags the result as using limited
  reference data. This is a build-time interpretation of an ambiguity in
  Section 9 — see `docs/supabase-setup.md` for the full explanation.
- **PDF/CSV export is entirely client-side** (jsPDF reading the already-
  rendered Chart.js canvas + the data already in `state`). There's no export
  Netlify Function — the Email arm is the only "user-triggered function"
  called out in the spec (Section 3).

## What's NOT done yet (see PROGRESS.md for the live checklist)

No Supabase project has been provisioned and no Netlify env vars are set —
this build session had no Supabase/Netlify/Resend account access. The code
is complete and was sanity-checked (forecast math verified against Section
9's edge cases with standalone Node scripts; all JS syntax-checked), but it
has **not been run end-to-end against a live backend**. Follow
`docs/supabase-setup.md` to bring it online, then retest against Section
13's acceptance criteria.

## Out of scope (Section 12) — do not add without a spec update

IDT data, Scope 3, raw activity-data/emission-factor conversion, individual
user accounts / Supabase Auth, scheduled/automatic reminder emails.
