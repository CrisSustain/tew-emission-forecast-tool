-- TEW Emission Forecast Tool — seed data
-- Run once, after 0001_init.sql, in the Supabase SQL editor.
--
-- Access codes below are HMAC-SHA256(code, CODE_HASH_SECRET) hex digests,
-- computed with the CODE_HASH_SECRET that must also be set as the Netlify
-- environment variable of the same name (see docs/supabase-setup.md).
-- The plaintext codes are NOT stored anywhere in this repo.
--
--   Owner code:      opal-lynx-1025
--   Management code: amber-fjord-5848
--   (change these later by re-hashing a new code with the same secret and
--   updating the corresponding row — see docs/supabase-setup.md)

insert into access_codes (role_name, code_hash) values
  ('owner', '5f8239a026a287f7034f200fddea0a64c1ef6ac897128849a881881da9743a2f'),
  ('management', '26d51b305fb577502a68e7216af4bd0b59393c83c55fe90ea12d274a2860b26a')
on conflict (role_name) do update set code_hash = excluded.code_hash;

insert into settings (key, value) values
  ('reminder_email', 'eckaiser@gmail.com'),
  ('default_reference_basis', 'prior_year')
on conflict (key) do update set value = excluded.value;

-- ---------------------------------------------------------------------------
-- annual_legacy_values — TEW, VEA-reported annual totals, years before
-- monthly tracking started (2021–2025). Source: builder's ESG Master Data
-- workbook, sheet "E1 CO2 val data" (VEA-validated figures).
-- scope1_stationary_t = "Stationäre Verbrennung" + "Flüchtige Gase"
-- scope1_mobile_t     = "Mobil: Transporte" + "Geschäftsreisen" + "Leasingfahrzeuge"
-- scope2_t             = "Strom marktbasiert (Scope 2)"
-- ---------------------------------------------------------------------------
insert into annual_legacy_values (year, scope1_stationary_t, scope1_mobile_t, scope2_t, source_note) values
  (2021, 7530.31, 13.85, 1501.02, 'VEA Jahresdaten (E1 CO2 val data, Scope 2 marktbasiert)'),
  (2022, 6935.59, 13.85, 1673.96, 'VEA Jahresdaten (E1 CO2 val data, Scope 2 marktbasiert)'),
  (2023, 6723.44, 13.45, 2227.48, 'VEA Jahresdaten (E1 CO2 val data, Scope 2 marktbasiert)'),
  (2024, 6969.05,  9.10, 2411.00, 'VEA Jahresdaten (E1 CO2 val data, Scope 2 marktbasiert)'),
  (2025, 6951.89, 13.70, 1925.52, 'VEA Jahresdaten (E1 CO2 val data, Scope 2 marktbasiert)')
on conflict (year) do update set
  scope1_stationary_t = excluded.scope1_stationary_t,
  scope1_mobile_t = excluded.scope1_mobile_t,
  scope2_t = excluded.scope2_t,
  source_note = excluded.source_note;

-- ---------------------------------------------------------------------------
-- monthly_values — TEW, 2026, as entered so far. Source: builder's ESG
-- Energie/Mediendaten workbook, sheet "04_Calc_CO2_Company" (Year=2026).
-- A category left NULL below means it had not been entered for that month
-- as of the seed date (2026-07-01) — e.g. Scope 1 stationary lags behind
-- Scope 2 because gas billing data arrives later (~2 month reporting lag).
-- These are genuine gaps, not zeros; Dateneingabe/Reminder will flag them.
-- ---------------------------------------------------------------------------
insert into monthly_values (year, month, scope1_stationary_t, scope1_mobile_t, scope2_t) values
  (2026, 1, 863.5, 0.7, 137.9),
  (2026, 2, null,  0.5, 132.0),
  (2026, 3, null,  0.7, 138.1),
  (2026, 4, null,  null, 133.8)
on conflict (year, month) do update set
  scope1_stationary_t = excluded.scope1_stationary_t,
  scope1_mobile_t = excluded.scope1_mobile_t,
  scope2_t = excluded.scope2_t,
  updated_at = now();
