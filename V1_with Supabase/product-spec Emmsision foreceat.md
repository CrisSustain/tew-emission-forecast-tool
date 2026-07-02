# Product Spec — TEW Emission Forecast Tool

**Version:** 1.0
**Date:** 2026-07-01
**Author:** Cris
**Status:** Confirmed

---

## Section 1 — Tool Summary

**Tool name:** TEW Emission Forecast Tool

**What it does:** A monthly Scope 1 (stationary + mobile) and Scope 2 CO2e tracking tool for TEW. It shows year-to-date actuals, forecasts the full-year total using a seasonally weighted model based on prior-year or 3-year-average patterns, and always displays the comparison against the prior year.

**Who uses it:** TEW's ESG/Energy Manager (data owner, full access) and TEW management/leadership (view-only access to dashboards and reports).

**Why it exists:** Monthly Scope 1/2 data currently lives inside a large, technical ESG Excel workbook. This tool gives a lightweight, purpose-built surface where the owner enters the month's final t CO2e figures, sees an immediate year-end forecast and prior-year comparison, and gives management a clean dashboard to check progress — without touching the source Excel.

**Build status:** First build — no prior version. (An existing "IDT Net Zero Management Tool" HTML file was supplied only as loose visual/style inspiration, not as a prior version of this tool.)

---

## Section 2 — Classification

### Data Model

**Decision:** D3

| Label | This tool? |
|-------|-----------|
| D1 — Hardcoded | No |
| D2 — Session | No |
| D3 — Persisted | **Yes** |

**Reason:** Monthly CO2e values are entered progressively, month after month, year after year, and must remain available to both roles across sessions — this is a running dataset, not a one-off calculation.

**D3 triggers confirmed:**
- [x] Data must be retrievable after the session ends
- [x] Multiple sessions contribute to the same dataset (new month added each month)
- [x] An audit trail or history is needed (monthly + multi-year history is the point of the tool)
- [x] Data submitted by one person must be visible to another (Owner enters, Management views)
- [x] Results must be accessible via a URL after the session ends
- [ ] Files uploaded by users must be stored and retrievable later

---

### Access Model

**Decision:** A3

| Label | This tool? |
|-------|-----------|
| A1 — Public | No |
| A2 — Authentication | No |
| A3 — Authorization | **Yes** |

**Reason:** Two roles with different permissions: Owner can enter/edit data and see everything; Management can only view dashboards, charts, comparisons and exports — no editing.

> **Promotion rule applied:** A3 confirms D3 — already required independently by the persistence need above.

**Note — non-standard auth model (confirmed with builder):** This tool does **not** use individual user accounts, email/password, or magic-link Supabase Auth. Access is via two static, shared **role access codes** (one for Owner, one for Management) — no names or email addresses are collected from users. See Section 6 for the exact mechanism Claude Code must implement.

---

### If Access Model is A3 — roles

| Role name | Who this is | What they can see | What they can do |
|-----------|------------|-------------------|-----------------|
| Owner | TEW ESG/Energy Manager (Cris) | Everything: all views, all years, all data | Enter/edit monthly values, choose forecast reference basis, trigger reminder email, export PDF/CSV |
| Management | TEW leadership / decision-makers | Dashboard, monthly trend chart, comparison view, export/report view | View and export only — no data entry, no editing |

---

### Tier

**Tier:** 3 (D3 + A3 — database + role-based access)

---

### Standalone or Stack

**This tool is:** Standalone. It will be the first tool in a new Supabase project ("TEW ESG") that may host future TEW tools later, but this spec covers only this one tool.

---

## Section 3 — Arms

### AI API Arm
**Active:** No

---

### Export Arm
**Active:** Yes

| Detail | Answer |
|--------|--------|
| Format | Both (PDF + CSV) |
| What is exported | **PDF:** a printable one-to-two-page report containing: KPI summary cards (YTD actual, year-end forecast, Δ vs. prior year in t and %), the monthly trend chart (Scope 1 stationary/mobile + Scope 2, stacked, actual vs. prior year vs. forecast), and a data table of monthly values for the current year plus the comparison year/basis. **CSV:** raw monthly values — year, month, scope1_stationary_t, scope1_mobile_t, scope2_t for all stored years (both monthly and annual-legacy records). |
| PDF design intent | A4, TEW-branded header (title "TEW Emission Forecast Tool — Scope 1/2 Report", period covered, generation date). Below the header: a row of 3–4 KPI cards, then the stacked monthly trend chart, then the monthly data table. Footer with generation timestamp and a note that figures are t CO2e, internal reporting use. Visual style loosely follows the print/report layout conventions (card + table + chart blocks) seen in the reference IDT Net Zero HTML tool, adapted to this tool's own layout — not copied 1:1. |

---

### Email Arm
**Active:** Yes

| Detail | Answer |
|--------|--------|
| Trigger event | Owner manually clicks a "Reminder senden" button on the Dateneingabe (data entry) view — not automatic/scheduled |
| Recipient | Owner only (Owner's own email address, configured once as a setting — see Section 5) |
| Email content | Plain text/HTML email listing which month(s) of the current year are still missing a data entry, with a direct link back to the tool's Dateneingabe view |
| File attachment in transit | No |
| Function placement | Netlify Function (user-triggered) |

---

### Scheduled Automation Arm
**Active:** No

---

## Section 4 — Stack and Deployment

### All Tiers

| Detail | Answer |
|--------|--------|
| Frontend framework | HTML/CSS/JS (simple, matches builder's request for a lightweight tool in the style of the reference Net Zero HTML tool) |
| Deployment target | Netlify |
| Netlify MCP | Not active — deployment will be done manually through the Netlify dashboard by the builder |

**GitHub:** Builder creates the GitHub repo before the first Claude Code session; product-spec.md, CLAUDE.md, and PROGRESS.md are uploaded to the repo root before Claude Code opens.

---

### Supabase project (Tier 3)

**Supabase project status:** New — Claude Code will create it at the start of the build session.

**Supabase plan:** Pro — always on (management checks in intermittently, not daily; Free-tier auto-pause is not acceptable here).

| Detail | Answer |
|--------|--------|
| Proposed project name | TEW ESG |
| Confirmed project name | TEW ESG |

> Named after the organizational context (TEW), not this specific tool, so future TEW tools can share the same Supabase project.

**supabase-setup.md:** Created by Claude Code at the end of the first build session; lives in `docs/` and records project name, ID, tables, RLS/authorization approach, and settings.

---

## Section 5 — Data Architecture

**Fields:**

| Field name | Plain language label | Data type | Who provides it | Required? |
|-----------|---------------------|-----------|----------------|-----------|
| year | Year | Integer | Owner (entry) or import (historical) | Yes |
| month | Month (1–12) | Integer | Owner (entry) or import (historical) | Yes — only for monthly_values |
| scope1_stationary_t | Scope 1 stationary [t CO2e] | Numeric | Owner | Yes |
| scope1_mobile_t | Scope 1 mobile [t CO2e] | Numeric | Owner | Yes |
| scope2_t | Scope 2 [t CO2e] | Numeric | Owner | Yes |
| source_note | Data source note (e.g. "VEA Jahresdaten") | Text | Owner (annual-legacy only) | Only for annual_legacy_values |
| role_name | Role identifier ("owner" / "management") | Text | Set by builder at build time | Yes |
| code_hash | Hashed access code | Text (hash) | Set by builder at build time, never plaintext in any file | Yes |
| reminder_email | Owner's email for reminder notifications | Text | Owner, configured once in Settings | Yes (for Email arm) |
| default_reference_basis | Default forecast reference ("prior_year" / "3yr_avg") | Text | Owner, configurable | No — has a sensible default |

**Tables needed:**

| Table name | What it stores | Key fields |
|-----------|---------------|-----------|
| monthly_values | One row per year+month, TEW only, with the three category values | year, month, scope1_stationary_t, scope1_mobile_t, scope2_t, updated_at |
| annual_legacy_values | One row per year for years with only annual (VEA) totals, no monthly breakdown | year, scope1_stationary_t, scope1_mobile_t, scope2_t, source_note |
| access_codes | The two role access codes, stored hashed | role_name, code_hash |
| settings | Key–value store for reminder email and default forecast basis | key, value |

**Initial data load (pre-build task, not user-facing feature):** Claude Code (or the builder, via a one-time seed script) imports TEW's existing monthly Scope 1 stationary/mobile + Scope 2 data for 2025 and 2026 from the builder's ESG Energy/Media Excel workbook (`04_Calc_CO2_Company` sheet, TEW rows) into `monthly_values` as the starting dataset. Any earlier years for which the builder only has annual VEA totals go into `annual_legacy_values`. This import happens once at build time; the tool itself has no Excel-import feature.

**File storage:** No.

**Derived or calculated data:** Yes — the year-end forecast, YTD totals, and prior-year deltas are **calculated live** from `monthly_values` + `annual_legacy_values` at request time using the formula in Section 9. They are not stored as their own rows.

---

## Section 6 — Access and Permissions

**Auth configuration — custom, non-standard (confirmed with builder):**

| Detail | Answer |
|--------|--------|
| Authentication method | **Custom shared access-code check** — NOT Supabase Auth, NOT magic link, NOT email/password. Two static codes exist: an Owner code and a Management code. On load, the tool shows a single code-entry screen. The entered code is sent to a Netlify Function, which hashes it and compares it against `access_codes` using the Supabase **service role key** (server-side only — the code is never compared in frontend JS, and the codes/hashes never appear in any HTML/JS file). On a match, the function issues a short-lived signed session token identifying the matched role; the frontend stores this token (e.g. in sessionStorage) and sends it with every subsequent read/write request. |
| Signup model | N/A — no signup exists. The two codes are set once by the builder directly in the `access_codes` table (as hashes) during the build session; the plaintext codes are never written into any project file. |

> **Privacy note:** No names or email addresses are collected from users to authenticate. The only stored personal-ish data point is the Owner's own reminder email address in `settings`, entered by the Owner himself for the Email arm — it is operational contact data configured by the tool's single internal owner, not data collected from a third party through a form.

**RLS / authorization rules — who can read and write what:**

Because there is no Supabase Auth session (`auth.uid()` does not apply here), Row Level Security must be set to **deny all direct client access** on every table. All reads and writes — for both roles — go exclusively through Netlify Functions that (a) verify the session token issued at code-check time, and (b) use the Supabase **service role key** server-side to perform the actual read/write. This centralizes authorization in the Netlify Functions layer rather than in per-role Supabase RLS policies, which is the correct pattern for a non-Supabase-Auth access model.

| Table | Direct anon client access | Via Netlify Function w/ valid Owner token | Via Netlify Function w/ valid Management token |
|-------|---------------------------|---------------------------------------------|--------------------------------------------------|
| monthly_values | No read, no write | Read all, insert, update | Read all — no write |
| annual_legacy_values | No read, no write | Read all, insert, update | Read all — no write |
| access_codes | No read, no write (service role only, never exposed to any function response) | N/A (used only internally by the code-check function) | N/A |
| settings | No read, no write | Read/update reminder_email and default_reference_basis | Read default_reference_basis only |

> Claude Code builds the RLS policies (deny-all for anon) via Supabase MCP, and builds the Netlify Functions that enforce the token check and perform service-role reads/writes described above.

---

## Section 7 — GDPR

**GDPR outcome:** Not applicable — confirmed during the interview. This tool collects no personal data through any form or upload: authentication uses shared role access codes (no names, no emails), and the only stored contact field (Owner's reminder email in `settings`) is the tool owner's own operational contact detail, configured by himself, not collected from a third-party data subject.

---

## Section 8 — Screen and UI Structure

### Code Entry (access gate)
- **Purpose:** Verify the role before granting access to the tool.
- **What is visible:** TEW branding/wordmark, a single access-code input field, submit button, error message on an incorrect code.
- **User actions:** Enter code, submit.
- **What happens next:** On success, the session token is stored and the user is routed into the tool with the permission set for their matched role (Owner sees all 5 views incl. Dateneingabe; Management sees the 4 view-only screens).

### Dashboard / Übersicht
- **Purpose:** At-a-glance current-year status.
- **What is visible:** KPI cards — YTD actual (t CO2e), year-end forecast (t CO2e), Δ vs. prior year (absolute + %); a compact version of the monthly trend chart; a selector for forecast reference basis (Vorjahr / 3-Jahres-Mittel).
- **User actions:** Change reference basis (recalculates KPIs live); navigate to other views.
- **What happens next:** Selections persist for the session and carry over to the other views.

### Monatstrend-Chart
- **Purpose:** Visualize the monthly shape of emissions across the year.
- **What is visible:** Stacked monthly chart — Scope 1 stationary, Scope 1 mobile, Scope 2 — showing actual months (solid), prior-year/reference-basis months (comparison line or ghost bars), and forecast months (dashed/lighter).
- **User actions:** Toggle reference basis; hover for monthly detail.
- **What happens next:** Chart re-renders on toggle; no data changes.

### Vergleichsansicht
- **Purpose:** Multi-year comparison, including years with only annual totals.
- **What is visible:** A year-by-year table/chart combining `monthly_values` (summed to annual where needed) and `annual_legacy_values`, with the current year's forecasted full-year total included for comparison; 3-year rolling average shown where at least 2 years of monthly data exist.
- **User actions:** Select which years to compare (default: all available).
- **What happens next:** View updates; no data changes.

### Dateneingabe (Owner only)
- **Purpose:** Enter or correct monthly figures.
- **What is visible:** A form/table for the current year showing each month with the three category fields (Scope 1 stationary, Scope 1 mobile, Scope 2), pre-filled where data already exists; empty months clearly marked as missing; a "Reminder senden" button.
- **User actions:** Type or paste values per month, save; click "Reminder senden" to email himself about missing months.
- **What happens next:** On save, `monthly_values` is updated via the Netlify Function; Dashboard/Chart/Comparison/Export views reflect the new data immediately.

### Export / Report
- **Purpose:** Produce a shareable snapshot.
- **What is visible:** Preview of the PDF report (KPI cards, trend chart, data table); buttons for "PDF herunterladen" and "CSV herunterladen".
- **User actions:** Download PDF; download CSV.
- **What happens next:** File downloads; no data changes.

---

## Section 9 — Logic and Calculations

**What is calculated:** A seasonally weighted year-end forecast for Scope 1 (stationary + mobile) and Scope 2, plus YTD totals and prior-year deltas.

**Inputs:** `monthly_values` for the current year (elapsed months only) and for the reference basis (prior year, or the average of up to the last 3 years with monthly data — whichever is selected).

**Formula (applied per category — Scope 1 stationary, Scope 1 mobile, Scope 2 — independently):**

For the current year Y, with elapsed months 1…M (M = the last month for which a value has actually been entered) and remaining months M+1…12:

1. `actual_elapsed_total` = sum of Y's entered values for months 1…M
2. `reference_elapsed_total` = sum of the reference basis's values for months 1…M
3. `correction_factor` = `actual_elapsed_total` ÷ `reference_elapsed_total` (fallback: if `reference_elapsed_total` = 0, `correction_factor` = 1)
4. For each remaining month m in M+1…12: `forecast_month_value(m)` = reference basis's value for month m × `correction_factor`
5. `year_end_forecast_total` = `actual_elapsed_total` + Σ `forecast_month_value(m)` for m in M+1…12

**Reference basis (user-selectable):**
- **Vorjahr:** reference basis = year Y−1's monthly values
- **3-Jahres-Mittel:** reference basis = the average, month by month, of however many of Y−1, Y−2, Y−3 have monthly data available (2 or 3 years); the UI must show which years were actually used, e.g. "Basis: 2-Jahres-Mittel (2024–2025)" if only two are available

**Output:** Year-end forecast total per category and grand total (sum of the three categories) in t CO2e; YTD actual total; Δ vs. prior year's actual (same categories) shown as absolute t CO2e and as a percentage.

**Edge cases:**
- M = 0 (no months entered yet in year Y, e.g. early January): `correction_factor` = 1 for all categories; forecast = the reference basis's full-year pattern unadjusted.
- `reference_elapsed_total` = 0 for a category (no historical data for comparison): `correction_factor` = 1 (unadjusted fallback), and the UI must flag this category's forecast as "unadjusted / limited reference data".
- A month within 1…M that was never entered (a gap before the current month): that month is excluded from `actual_elapsed_total` and `M` is treated as the last **contiguous** entered month for that category — this gap is exactly what the "Reminder senden" button on Dateneingabe is for.
- Fewer than 2 reference years available for the 3-Jahres-Mittel option: fall back to whatever is available (down to 1 year) and label it accordingly; if zero reference years exist at all, disable the 3-Jahres-Mittel option and default to Vorjahr (or the M=0/unadjusted fallback above if even that is missing).

---

## Section 10 — Brand and Visual Direction

**Brand reference:** No brand skill file. Loose style inspiration only (not a 1:1 copy) from the builder's existing IDT Net Zero Management Tool HTML file — layout is built fresh for this tool.

- **Primary colour:** Dark navy background `#0b1220` (from the reference tool's `--nz-bg`), light text `#e8f1ff` (`--nz-text`)
- **Secondary / accent colours:** Green `#22c55e` / `#68b32d` (positive/on-track), blue `#38bdf8` (informational/Scope 2), amber `#f59e0b` (caution/forecast), red `#ef4444` (over prior-year / attention)
- **Font:** DM Sans (fallback: Inter, system sans-serif) for body/UI; consider a monospace font for the data table figures for alignment, matching the reference tool's table styling
- **Logo:** TEW wordmark/branding — available from the reference tool; reuse if present, otherwise text-based TEW lockup

**Visual feel:** Clean and data-heavy — dark-themed KPI cards, a clear stacked monthly chart, print-friendly light-mode layout for the PDF export (the reference tool has a light "a4-page" print mode that can be adapted).

**Reference or inspiration:** `IDT_NetZero_Management_Tool_v5.html` (uploaded by builder) — colour palette and general dashboard/card/print conventions only.

---

## Section 11 — API and Credentials

| Service | What it does in this tool | Key required | Where key is stored |
|---------|--------------------------|-------------|-------------------|
| Supabase | Database (monthly_values, annual_legacy_values, access_codes, settings), no Supabase Auth used | Anon key (not used for direct client access — RLS denies all) + Service role key (used server-side by Netlify Functions) | Netlify environment variables |
| Resend | Email arm — reminder email to Owner | API key | Netlify environment variable (user-triggered function) |

**Credentials readiness:**

| Credential | Status | Where to get it |
|-----------|--------|----------------|
| Supabase anon key | Created by Claude Code with the project | Supabase dashboard → Project Settings → API |
| Supabase service role key | Created by Claude Code with the project | Supabase dashboard → Project Settings → API |
| Resend API key | Needs creating | Resend dashboard (resend.com) |
| Owner access code (plaintext) | To be chosen by builder, provided directly to Claude Code at build time, never written into any project file — stored only as a hash in `access_codes` | Builder decides |
| Management access code (plaintext) | Same as above | Builder decides |
| Owner reminder email address | To be provided by builder at build time (stored in `settings`, not a secret but not published either) | Builder |

---

## Section 12 — Out of Scope — Phase 2

| Deferred feature | Reason it is deferred |
|-----------------|----------------------|
| IDT data (Scope 1/2 for IDT, separate from TEW) | This build covers TEW only |
| Scope 3 emissions | Not part of this build's purpose |
| Raw activity-data / emission-factor conversion inside the tool | Owner converts to final t CO2e in the source Excel; this tool only takes finished figures |
| Individual user accounts / Supabase Auth with email | Shared role access codes are sufficient per builder's decision |
| Scheduled/automatic reminder emails | Reminder is manually triggered by the Owner, not run on a schedule |

---

## Section 13 — Acceptance Criteria

| # | What to verify | Expected result | Done? |
|---|---------------|-----------------|-------|
| 1 | Code Entry screen loads and accepts both codes | Correct Owner code routes to full access; correct Management code routes to view-only access; wrong code shows an error and denies entry | [ ] |
| 2 | Dashboard loads with correct KPIs | YTD actual, year-end forecast, and Δ vs. prior year match the Section 9 formula for seed data | [ ] |
| 3 | Reference basis toggle (Vorjahr / 3-Jahres-Mittel) recalculates KPIs and chart live | Values update correctly; 3-Jahres-Mittel correctly falls back and labels itself when fewer than 3 reference years exist | [ ] |
| 4 | Monatstrend-Chart renders actual, reference, and forecast months distinctly | Stacked chart shows Scope 1 stationary/mobile + Scope 2, with forecast months visually distinct from actuals | [ ] |
| 5 | Vergleichsansicht correctly merges monthly-derived annual totals with annual_legacy_values | Years with only annual data display correctly alongside years with monthly data | [ ] |
| 6 | Dateneingabe (Owner) can save monthly values | New/edited values persist in `monthly_values` and are reflected immediately on Dashboard/Chart/Comparison | [ ] |
| 7 | Dateneingabe is not accessible/visible under a Management session | Management role sees no data-entry controls anywhere in the UI | [ ] |
| 8 | "Reminder senden" sends an email listing missing months | Email arrives at the configured Owner reminder_email, correctly listing gap months | [ ] |
| 9 | PDF export renders correctly | PDF contains KPI cards, trend chart, and data table per Section 3 design intent, and is downloadable | [ ] |
| 10 | CSV export contains correct raw data | CSV includes all stored monthly and annual-legacy rows with correct columns | [ ] |
| 11 | RLS denies all direct anon Supabase access | Direct client queries against any table (bypassing the Netlify Functions) are rejected | [ ] |
| 12 | 2025–2026 TEW monthly data correctly seeded at build time | `monthly_values` matches the source Excel's TEW Scope 1 stationary/mobile + Scope 2 figures for 2025–2026 | [ ] |
| 13 | Tool deploys and is accessible at the Netlify URL | Live URL loads correctly on desktop and mobile | [ ] |

---

## Section 14 — Build Path

**This tool's tier:** Tier 3

### Pre-build steps — complete before opening Claude Code
- [ ] Tool Architect skill — interview complete, this spec confirmed by the builder
- [ ] Project Governor skill — CLAUDE.md and PROGRESS.md produced from this spec
- [ ] GitHub repo created by the builder
- [ ] product-spec.md, CLAUDE.md, PROGRESS.md uploaded to the GitHub repo root
- [ ] Netlify connected to the GitHub repo (Netlify MCP not active)
- [ ] Resend account created, API key ready
- [ ] Owner and Management access codes decided (kept by builder, provided directly to Claude Code at build time — not written into any file)
- [ ] Owner's reminder email address ready to provide
- [ ] Relevant TEW monthly 2025–2026 data (and any annual VEA legacy totals) exported/ready from the source Excel for seeding

### Tier 3 — build session
- [ ] Open Claude Code in the project folder
- [ ] Claude Code runs First Session Setup
- [ ] Claude Code reads product-spec.md, CLAUDE.md, PROGRESS.md
- [ ] Claude Code proposes "TEW ESG" as the Supabase project name, waits for confirmation, creates it via Supabase MCP
- [ ] Claude Code builds tables (monthly_values, annual_legacy_values, access_codes, settings), RLS (deny-all for anon), and the code-check + service-role Netlify Functions
- [ ] Claude Code creates docs/supabase-setup.md
- [ ] Claude Code seeds monthly_values (2025–2026 TEW data) and annual_legacy_values from the data the builder provides
- [ ] Claude Code builds the frontend (5 views + code entry gate)
- [ ] Test locally before deploying
- [ ] Push to main → Netlify deploys; add environment variables manually in the Netlify dashboard
- [ ] Optional: run Supabase QA skill to verify schema and RLS

---

## Section 15 — Open Questions

| Question | Who answers it | Blocking? |
|----------|---------------|-----------|
| Exact TEW monthly Scope 1/2 figures for 2025–2026 to seed the database | Builder | Yes — must resolve before build |
| Any annual-only (VEA) historical totals for years before monthly tracking started, and which years | Builder | No — can be added after the build; Vergleichsansicht just shows fewer years until then |
| Owner and Management access codes (plaintext, never stored in any file) | Builder | Yes — must resolve before build |
| Owner's reminder email address | Builder | Yes — must resolve before build |
| Exact TEW logo/wordmark asset (if reused from the reference tool) | Builder | No — can resolve during build |

---

## Section 16 — Tool Version History

| Version | Date | What changed in the tool |
|---------|------|--------------------------|
| v1.0 | 2026-07-01 | Initial build |

---

*This spec is written for Claude Code. It assumes zero prior context.*
