# CLAUDE.md — TEW Emission Forecast Tool, V2 (Netlify-only)

Full requirements live in `../product-spec Emmsision foreceat.md`. This is
a from-scratch reimplementation of the same tool, built to need **only a
Netlify account** — no Supabase, no Resend. See
`docs/netlify-blobs-setup.md` for deployment and
`../V1_with Supabase/CLAUDE.md` for the original (Supabase-based) build.

## What changed vs. V1

- **Persistence:** [Netlify Blobs](https://docs.netlify.com/blobs/overview/)
  instead of Supabase Postgres. `netlify/functions/_shared/data.js` reads/
  writes two JSON blobs (`monthly_values`, `annual_legacy_values`) in a
  single store, auto-seeding from `_shared/seed.js` on first read.
- **Access codes:** compared against `OWNER_CODE_HASH` /
  `MANAGEMENT_CODE_HASH` environment variables instead of a database table.
  Same HMAC-SHA256 hashing scheme, same hand-rolled session token
  (`_shared/auth.js` is unchanged from V1).
- **Email reminder:** no email service at all. `views/dateneingabe.js`
  computes the same gap list client-side and opens a `mailto:` link
  pre-filled with subject/body — the Owner sends it himself from his own
  mail client. There is no `reminder-send.js` function in V2.
- **Settings:** `reminder_email` and `default_reference_basis` are fixed at
  deploy time via env vars (`REMINDER_EMAIL`, `DEFAULT_REFERENCE_BASIS`),
  not stored/editable at runtime — there was never a Settings *screen* in
  the spec, only a "configured once" value, so this is a closer fit than
  V1's editable-via-API settings table.

## Unchanged from V1 (copied as-is)

`forecast.js` (Section 9 formula), `format.js`, `chartRenderer.js`,
`css/style.css`, `app.js`, `state.js`, and the dashboard/chartView/
comparison/exportView/gate/basisToggle view modules — none of that logic
depends on which backend is behind the API, so it's byte-for-byte identical
to V1.

## Deploy

This folder is meant to be deployed with Netlify's **Base directory**
setting pointed at `v2-netlify-blobs` (works fine in the same repo as V1).
Full steps: `docs/netlify-blobs-setup.md`.
