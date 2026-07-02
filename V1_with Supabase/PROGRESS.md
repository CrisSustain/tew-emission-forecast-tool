# PROGRESS — TEW Emission Forecast Tool

Tracks the build path from Section 14 and acceptance criteria from Section
13 of `product-spec Emmsision foreceat.md`.

## Build session — 2026-07-01

### Done

- [x] Data extracted from source Excel workbooks:
  - TEW 2026 monthly Scope 1/2 (Jan–Apr, partial) from
    `2026_06_29_ESG_Energie_Mediendaten_Datenbank_Dashboard_V3.xlsx`, sheet
    `04_Calc_CO2_Company`
  - TEW 2021–2025 annual VEA totals from
    `2026_06_27_ESG-Master-Data_Base_NEW_v36.xlsx`, sheet `E1 CO2 val data`
- [x] Project scaffolded (frontend, Netlify Functions, SQL migrations, docs)
- [x] SQL migrations written: schema, RLS (deny-all), seed data
      (`supabase/migrations/0001_init.sql`, `0002_seed.sql`)
- [x] Netlify Functions written: `auth-check`, `monthly-values`,
      `annual-legacy-values`, `settings`, `reminder-send`
- [x] Forecast calculation (`public/js/forecast.js`) — verified against
      Section 9's formula and all four listed edge cases with standalone
      Node scripts (M=0, zero reference data, mid-year gap, seed data)
- [x] Frontend built: Code Entry gate + 5 views (Dashboard, Monatstrend-
      Chart, Vergleichsansicht, Dateneingabe, Export/Report)
- [x] PDF export (jsPDF + jspdf-autotable) and CSV export implemented
      client-side
- [x] `docs/supabase-setup.md` written
- [x] All JS syntax-checked (`node --check`)

### Not done — blocked on accounts/credentials this session didn't have

- [ ] Supabase project "TEW ESG" not yet created (no Supabase MCP available)
- [ ] Migrations not yet run against a live database
- [ ] Netlify environment variables not yet set (site not yet connected /
      env vars not yet configured — deployment target and manual Netlify
      workflow per spec Section 4)
- [ ] Resend account/API key not yet created
- [ ] No end-to-end test against a live backend — see Acceptance Criteria
      below, all still unverified against real infrastructure

### Access codes / secrets generated this session (placeholders)

See `docs/supabase-setup.md` §3 and §5 for the actual values and how to
rotate them. Not committed anywhere as plaintext except that doc, which
should be treated as sensitive (add to a private location, not a public
repo, or rotate before going public).

## Acceptance Criteria (Section 13) — status

| # | Criterion | Status |
|---|-----------|--------|
| 1 | Code Entry accepts both codes, rejects wrong ones | Implemented, untested live |
| 2 | Dashboard KPIs match Section 9 formula for seed data | Implemented, verified via standalone script (not live UI) |
| 3 | Reference basis toggle recalculates + 3yr fallback/labeling | Implemented, verified via standalone script |
| 4 | Monatstrend-Chart shows actual/reference/forecast distinctly | Implemented, untested live (Chart.js) |
| 5 | Vergleichsansicht merges monthly + annual-legacy correctly | Implemented, untested live |
| 6 | Dateneingabe (Owner) saves and propagates | Implemented, untested live |
| 7 | Dateneingabe hidden from Management | Implemented (nav + route guard), untested live |
| 8 | "Reminder senden" emails missing months | Implemented, untested (needs Resend key) |
| 9 | PDF export renders KPIs/chart/table | Implemented, untested live |
| 10 | CSV export has correct columns/rows | Implemented, untested live |
| 11 | RLS denies all direct anon access | Migration written (deny-all + revoke), untested against live DB |
| 12 | 2025–2026 TEW data seeded correctly | Seed SQL written from source Excel, not yet run |
| 13 | Tool deploys and is accessible | Not yet deployed |

## Next session should

1. Follow `docs/supabase-setup.md` to create the Supabase project, run both
   migrations, create the Resend account, and set all Netlify env vars.
2. Run `netlify dev` locally against the live project and walk through every
   row in the Acceptance Criteria table above, updating this file.
3. Push to `main` to trigger the Netlify deploy, then re-verify criterion 13
   on the live URL (desktop + mobile).
