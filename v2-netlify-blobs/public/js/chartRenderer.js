import { MONTH_NAMES_EN } from './format.js';
import { resolveReference, CATEGORIES } from './forecast.js';

const COLORS = {
  scope1_stationary_t: '#22c55e',
  scope1_mobile_t: '#68b32d',
  scope2_t: '#38bdf8',
};
const LABELS = {
  scope1_stationary_t: 'Scope 1 stationary',
  scope1_mobile_t: 'Scope 1 mobile',
  scope2_t: 'Scope 2',
};

function splitActualForecast(forecastMonths, M) {
  const actual = new Array(12).fill(null);
  const forecast = new Array(12).fill(null);
  for (let i = 0; i < 12; i++) {
    if (i < M) actual[i] = forecastMonths[i];
    else forecast[i] = forecastMonths[i];
  }
  // Bridge the gap so the bar for month M and M+1 look continuous.
  if (M > 0 && M < 12) forecast[M - 1] = forecastMonths[M - 1];
  return { actual, forecast };
}

function hexToRgba(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

export function buildChartConfig(perCategory, referenceTotals, { compact = false, light = false } = {}) {
  const categories = ['scope1_stationary_t', 'scope1_mobile_t', 'scope2_t'];
  const datasets = [];
  const textColor = light ? '#33415c' : '#8fa3c4';
  const legendColor = light ? '#10182a' : '#e8f1ff';
  const gridColor = light ? '#dbe4f0' : '#223047';

  for (const cat of categories) {
    const { M, forecastMonths } = perCategory[cat];
    const { actual, forecast } = splitActualForecast(forecastMonths, M);
    datasets.push({
      label: LABELS[cat],
      data: actual,
      backgroundColor: COLORS[cat],
      stack: 'total',
      borderRadius: 2,
    });
    datasets.push({
      label: `${LABELS[cat]} (Forecast)`,
      data: forecast,
      backgroundColor: hexToRgba(COLORS[cat], 0.35),
      stack: 'total',
      borderRadius: 2,
      borderColor: COLORS[cat],
      borderWidth: 1,
      borderDash: [4, 3],
    });
  }

  datasets.push({
    type: 'line',
    label: 'Reference basis (total)',
    data: referenceTotals,
    borderColor: '#f59e0b',
    borderDash: [6, 4],
    borderWidth: 2,
    pointRadius: 0,
    fill: false,
    stack: undefined,
  });

  return {
    type: 'bar',
    data: { labels: MONTH_NAMES_EN, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          display: !compact,
          labels: { color: legendColor, filter: (item) => !item.text.includes('(Forecast)') || !compact },
        },
        tooltip: { enabled: true },
      },
      scales: {
        x: { stacked: true, ticks: { color: textColor }, grid: { color: gridColor } },
        y: {
          stacked: true,
          ticks: { color: textColor },
          grid: { color: gridColor },
          title: { display: !compact, text: 't CO2e', color: textColor },
        },
      },
    },
  };
}

export function computeReferenceTotals(currentYear, monthlyValues, annualLegacyValues, referenceBasis) {
  const totals = new Array(12).fill(0);
  for (const cat of CATEGORIES) {
    const series = resolveReference(referenceBasis, currentYear, cat, monthlyValues, annualLegacyValues);
    for (let i = 0; i < 12; i++) totals[i] += series.values[i] ?? 0;
  }
  return totals;
}
