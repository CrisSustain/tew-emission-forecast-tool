const { dataStore } = require('./blobs');
const { SEED_MONTHLY_VALUES, SEED_ANNUAL_LEGACY_VALUES } = require('./seed');

const MONTHLY_KEY = 'monthly_values';
const ANNUAL_KEY = 'annual_legacy_values';

// First read ever (fresh deploy, empty Blobs store) seeds the dataset from
// the source Excel figures baked into seed.js, then persists it — no manual
// seed step needed after deploy.
async function getMonthlyValues(event) {
  const store = dataStore(event);
  let rows = await store.get(MONTHLY_KEY, { type: 'json' });
  if (!rows) {
    rows = SEED_MONTHLY_VALUES;
    await store.setJSON(MONTHLY_KEY, rows);
  }
  return rows;
}

async function upsertMonthlyValue(event, row) {
  const rows = await getMonthlyValues(event);
  const idx = rows.findIndex((r) => r.year === row.year && r.month === row.month);
  const saved = { ...row, updated_at: new Date().toISOString() };
  if (idx >= 0) rows[idx] = saved;
  else rows.push(saved);
  await dataStore(event).setJSON(MONTHLY_KEY, rows);
  return saved;
}

async function getAnnualLegacyValues(event) {
  const store = dataStore(event);
  let rows = await store.get(ANNUAL_KEY, { type: 'json' });
  if (!rows) {
    rows = SEED_ANNUAL_LEGACY_VALUES;
    await store.setJSON(ANNUAL_KEY, rows);
  }
  return rows;
}

async function upsertAnnualLegacyValue(event, row) {
  const rows = await getAnnualLegacyValues(event);
  const idx = rows.findIndex((r) => r.year === row.year);
  if (idx >= 0) rows[idx] = row;
  else rows.push(row);
  await dataStore(event).setJSON(ANNUAL_KEY, rows);
  return row;
}

module.exports = { getMonthlyValues, upsertMonthlyValue, getAnnualLegacyValues, upsertAnnualLegacyValue };
