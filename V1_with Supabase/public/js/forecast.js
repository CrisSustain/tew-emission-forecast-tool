// Forecast and comparison math — Product Spec Section 9.
// Pure functions, no DOM/network access, so they're easy to reason about
// and reuse between the Dashboard, Chart, Comparison and Export views.

export const CATEGORIES = ['scope1_stationary_t', 'scope1_mobile_t', 'scope2_t'];

// monthlyValues: array of { year, month, scope1_stationary_t, scope1_mobile_t, scope2_t }
// Returns { scope1_stationary_t: [v1..v12], scope1_mobile_t: [...], scope2_t: [...] }
// with null for months that have no row or a null category value.
export function buildYearSeries(monthlyValues, year) {
  const series = {};
  for (const cat of CATEGORIES) series[cat] = new Array(12).fill(null);
  for (const row of monthlyValues) {
    if (row.year !== year) continue;
    for (const cat of CATEGORIES) {
      const v = row[cat];
      if (v !== null && v !== undefined) series[cat][row.month - 1] = Number(v);
    }
  }
  return series;
}

// Last contiguous entered month starting from month 1 (0 = none entered).
export function lastContiguousMonth(monthSeries) {
  let m = 0;
  for (let i = 0; i < 12; i++) {
    if (monthSeries[i] === null) break;
    m = i + 1;
  }
  return m;
}

function sumMonths(monthSeries, fromMonth, toMonth) {
  let total = 0;
  for (let m = fromMonth; m <= toMonth; m++) total += monthSeries[m - 1] ?? 0;
  return total;
}

// Builds a monthly reference series for a given year + category.
// Prefers real monthly_values; falls back to an evenly-distributed flat
// pattern from annual_legacy_values when only an annual total exists
// (no monthly breakdown available for that year yet).
export function getReferenceSeries(year, category, monthlyValues, annualLegacyValues) {
  const monthly = buildYearSeries(monthlyValues, year)[category];
  if (monthly.some((v) => v !== null)) {
    return { year, source: 'monthly', values: monthly };
  }
  const legacy = annualLegacyValues.find((r) => r.year === year);
  if (legacy && legacy[category] !== null && legacy[category] !== undefined) {
    const flat = Number(legacy[category]) / 12;
    return { year, source: 'annual_flat', values: new Array(12).fill(flat) };
  }
  return { year, source: 'none', values: new Array(12).fill(null) };
}

// Total for a year + category: annual_legacy_values total if present,
// otherwise the sum of whatever monthly_values rows exist for that year.
export function getYearCategoryTotal(year, category, monthlyValues, annualLegacyValues) {
  const legacy = annualLegacyValues.find((r) => r.year === year);
  if (legacy && legacy[category] !== null && legacy[category] !== undefined) {
    return Number(legacy[category]);
  }
  const monthly = buildYearSeries(monthlyValues, year)[category];
  return monthly.reduce((sum, v) => sum + (v ?? 0), 0);
}

export function getYearTotal(year, monthlyValues, annualLegacyValues) {
  return CATEGORIES.reduce(
    (sum, cat) => sum + getYearCategoryTotal(year, cat, monthlyValues, annualLegacyValues),
    0
  );
}

// referenceBasis: 'prior_year' | '3yr_avg'
// Returns { basis, label, years: [...], perCategory: { [cat]: {...} }, grand: {...} }
export function computeForecast({ currentYear, monthlyValues, annualLegacyValues, referenceBasis }) {
  const currentSeries = buildYearSeries(monthlyValues, currentYear);
  const perCategory = {};

  for (const cat of CATEGORIES) {
    const monthSeries = currentSeries[cat];
    const M = lastContiguousMonth(monthSeries);
    const actualElapsedTotal = sumMonths(monthSeries, 1, M);

    const ref = resolveReference(referenceBasis, currentYear, cat, monthlyValues, annualLegacyValues);
    const referenceElapsedTotal = sumMonths(ref.values, 1, M);
    const correctionFactor = referenceElapsedTotal === 0 ? 1 : actualElapsedTotal / referenceElapsedTotal;

    const forecastMonths = new Array(12).fill(null);
    for (let m = 1; m <= M; m++) forecastMonths[m - 1] = monthSeries[m - 1];
    let remainderTotal = 0;
    for (let m = M + 1; m <= 12; m++) {
      const refVal = ref.values[m - 1] ?? 0;
      const val = refVal * correctionFactor;
      forecastMonths[m - 1] = val;
      remainderTotal += val;
    }

    const yearEndForecastTotal = actualElapsedTotal + remainderTotal;
    const limitedReferenceData = referenceElapsedTotal === 0 || ref.source !== 'monthly';

    perCategory[cat] = {
      M,
      actualElapsedTotal,
      referenceElapsedTotal,
      correctionFactor,
      forecastMonths, // actuals for 1..M, forecast for M+1..12
      yearEndForecastTotal,
      limitedReferenceData,
      referenceSource: ref.source,
    };
  }

  const grandActualElapsed = CATEGORIES.reduce((s, c) => s + perCategory[c].actualElapsedTotal, 0);
  const grandForecast = CATEGORIES.reduce((s, c) => s + perCategory[c].yearEndForecastTotal, 0);

  const priorYear = currentYear - 1;
  const priorYearTotal = getYearTotal(priorYear, monthlyValues, annualLegacyValues);
  const deltaAbs = grandForecast - priorYearTotal;
  const deltaPct = priorYearTotal === 0 ? null : (deltaAbs / priorYearTotal) * 100;

  return {
    referenceBasis,
    referenceLabel: buildReferenceLabel(referenceBasis, currentYear, monthlyValues, annualLegacyValues),
    currentYear,
    perCategory,
    ytdActualTotal: grandActualElapsed,
    yearEndForecastTotal: grandForecast,
    priorYear,
    priorYearTotal,
    deltaAbs,
    deltaPct,
  };
}

export function resolveReference(referenceBasis, currentYear, category, monthlyValues, annualLegacyValues) {
  if (referenceBasis === '3yr_avg') {
    const candidateYears = [currentYear - 1, currentYear - 2, currentYear - 3];
    const usableYears = candidateYears.filter((y) => {
      const s = buildYearSeries(monthlyValues, y)[category];
      return s.some((v) => v !== null);
    });
    if (usableYears.length === 0) {
      // Falls back to Vorjahr (or the M=0/unadjusted fallback if that's
      // also missing) — handled naturally since resolveReference('prior_year', ...)
      // returns source:'none' when nothing is available either.
      return resolveReference('prior_year', currentYear, category, monthlyValues, annualLegacyValues);
    }
    const values = new Array(12).fill(0);
    for (let m = 0; m < 12; m++) {
      let sum = 0;
      let n = 0;
      for (const y of usableYears) {
        const v = buildYearSeries(monthlyValues, y)[category][m];
        if (v !== null) {
          sum += v;
          n++;
        }
      }
      values[m] = n > 0 ? sum / n : 0;
    }
    return { year: usableYears, source: 'monthly', values, usedYears: usableYears };
  }
  // prior_year
  const refYear = currentYear - 1;
  return getReferenceSeries(refYear, category, monthlyValues, annualLegacyValues);
}

export function buildReferenceLabel(referenceBasis, currentYear, monthlyValues, annualLegacyValues) {
  if (referenceBasis === 'prior_year') {
    const y = currentYear - 1;
    const ref = getReferenceSeries(y, 'scope2_t', monthlyValues, annualLegacyValues);
    if (ref.source === 'none') return `Basis: Prior year (${y}) – no reference data available`;
    if (ref.source === 'annual_flat') return `Basis: Prior year (${y}, annual total only, evenly distributed)`;
    return `Basis: Prior year (${y})`;
  }
  const candidateYears = [currentYear - 1, currentYear - 2, currentYear - 3];
  const usableYears = candidateYears.filter((y) => {
    const s = buildYearSeries(monthlyValues, y)['scope2_t'];
    return s.some((v) => v !== null);
  });
  if (usableYears.length === 0) {
    return buildReferenceLabel('prior_year', currentYear, monthlyValues, annualLegacyValues);
  }
  const sorted = [...usableYears].sort();
  const label = usableYears.length === 3 ? '3-year average' : `${usableYears.length}-year average`;
  return `Basis: ${label} (${sorted[0]}–${sorted[sorted.length - 1]})`;
}

// Whether the 3-year-average option should be selectable at all for this year.
export function has3yrAvgOption(currentYear, monthlyValues) {
  const candidateYears = [currentYear - 1, currentYear - 2, currentYear - 3];
  return candidateYears.some((y) => buildYearSeries(monthlyValues, y)['scope2_t'].some((v) => v !== null))
    || candidateYears.some((y) => buildYearSeries(monthlyValues, y)['scope1_stationary_t'].some((v) => v !== null))
    || candidateYears.some((y) => buildYearSeries(monthlyValues, y)['scope1_mobile_t'].some((v) => v !== null));
}

// All years that have any data (monthly or annual-legacy), ascending.
export function getAllYears(monthlyValues, annualLegacyValues) {
  const years = new Set();
  for (const r of monthlyValues) years.add(r.year);
  for (const r of annualLegacyValues) years.add(r.year);
  return [...years].sort((a, b) => a - b);
}
