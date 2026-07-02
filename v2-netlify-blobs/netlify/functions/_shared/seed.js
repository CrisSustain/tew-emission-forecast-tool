// Starting dataset, identical to the V1 (Supabase) build's
// supabase/migrations/0002_seed.sql — see that file's comments for the
// exact source (sheet + workbook) each number came from.
// A category value of null means that category hasn't been entered for
// that month yet (a genuine gap), not zero — see Section 9 of the spec.

const SEED_MONTHLY_VALUES = [
  { year: 2026, month: 1, scope1_stationary_t: 863.5, scope1_mobile_t: 0.7, scope2_t: 137.9, updated_at: new Date().toISOString() },
  { year: 2026, month: 2, scope1_stationary_t: null, scope1_mobile_t: 0.5, scope2_t: 132.0, updated_at: new Date().toISOString() },
  { year: 2026, month: 3, scope1_stationary_t: null, scope1_mobile_t: 0.7, scope2_t: 138.1, updated_at: new Date().toISOString() },
  { year: 2026, month: 4, scope1_stationary_t: null, scope1_mobile_t: null, scope2_t: 133.8, updated_at: new Date().toISOString() },
];

const SEED_ANNUAL_LEGACY_VALUES = [
  { year: 2021, scope1_stationary_t: 7530.31, scope1_mobile_t: 13.85, scope2_t: 1501.02, source_note: 'VEA Jahresdaten (E1 CO2 val data, Scope 2 marktbasiert)' },
  { year: 2022, scope1_stationary_t: 6935.59, scope1_mobile_t: 13.85, scope2_t: 1673.96, source_note: 'VEA Jahresdaten (E1 CO2 val data, Scope 2 marktbasiert)' },
  { year: 2023, scope1_stationary_t: 6723.44, scope1_mobile_t: 13.45, scope2_t: 2227.48, source_note: 'VEA Jahresdaten (E1 CO2 val data, Scope 2 marktbasiert)' },
  { year: 2024, scope1_stationary_t: 6969.05, scope1_mobile_t: 9.10, scope2_t: 2411.00, source_note: 'VEA Jahresdaten (E1 CO2 val data, Scope 2 marktbasiert)' },
  { year: 2025, scope1_stationary_t: 6951.89, scope1_mobile_t: 13.70, scope2_t: 1925.52, source_note: 'VEA Jahresdaten (E1 CO2 val data, Scope 2 marktbasiert)' },
];

module.exports = { SEED_MONTHLY_VALUES, SEED_ANNUAL_LEGACY_VALUES };
