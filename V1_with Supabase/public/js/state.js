import { fetchMonthlyValues, fetchAnnualLegacyValues, fetchSettings, getRole } from './api.js';
import { getAllYears } from './forecast.js';

export const state = {
  role: null,
  monthlyValues: [],
  annualLegacyValues: [],
  settings: {},
  referenceBasis: 'prior_year',
  currentYear: null,
  comparisonYears: [],
};

export async function loadAll() {
  state.role = getRole();
  const [monthlyValues, annualLegacyValues, settings] = await Promise.all([
    fetchMonthlyValues(),
    fetchAnnualLegacyValues(),
    fetchSettings(),
  ]);
  state.monthlyValues = monthlyValues;
  state.annualLegacyValues = annualLegacyValues;
  state.settings = settings;
  state.referenceBasis = settings.default_reference_basis === '3yr_avg' ? '3yr_avg' : 'prior_year';

  const monthlyYears = [...new Set(monthlyValues.map((r) => r.year))];
  state.currentYear = monthlyYears.length > 0 ? Math.max(...monthlyYears) : new Date().getUTCFullYear();

  const allYears = getAllYears(monthlyValues, annualLegacyValues);
  state.comparisonYears = allYears.length > 0 ? allYears : [state.currentYear];
}

export function setReferenceBasis(basis) {
  state.referenceBasis = basis;
}
