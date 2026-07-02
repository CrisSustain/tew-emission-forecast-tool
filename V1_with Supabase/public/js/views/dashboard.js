import { state } from '../state.js';
import { computeForecast } from '../forecast.js';
import { buildChartConfig, computeReferenceTotals } from '../chartRenderer.js';
import { fmtT, fmtDelta, fmtPct } from '../format.js';
import { renderBasisToggle } from './basisToggle.js';

let chartInstance = null;

function renderKpiCards(forecast) {
  const el = document.getElementById('kpi-cards');
  const deltaClass = forecast.deltaAbs > 0 ? 'negative' : 'positive'; // more emissions than prior year = negative (red per spec)
  const flaggedCats = Object.entries(forecast.perCategory)
    .filter(([, v]) => v.limitedReferenceData)
    .map(([cat]) => cat);

  const CAT_LABELS = { scope1_stationary_t: 'Scope 1 stationary', scope1_mobile_t: 'Scope 1 mobile', scope2_t: 'Scope 2' };

  el.innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">YTD actual ${forecast.currentYear}</div>
      <div class="kpi-value">${fmtT(forecast.ytdActualTotal)} t</div>
      <div class="kpi-sub">CO2e, cumulative through last recorded month</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Year-end forecast ${forecast.currentYear}</div>
      <div class="kpi-value">${fmtT(forecast.yearEndForecastTotal)} t</div>
      <div class="kpi-sub">${forecast.referenceLabel}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Δ vs. prior year (${forecast.priorYear})</div>
      <div class="kpi-value">${fmtDelta(forecast.deltaAbs)}</div>
      <div class="kpi-sub ${deltaClass}">${fmtPct(forecast.deltaPct)} vs. ${fmtT(forecast.priorYearTotal)} t</div>
    </div>
    ${flaggedCats.length > 0 ? `
    <div class="kpi-card">
      <div class="kpi-label">Note</div>
      <div class="kpi-flag">Limited reference data: ${flaggedCats.map((c) => CAT_LABELS[c]).join(', ')}</div>
    </div>` : ''}
  `;
}

function renderCompactChart(forecast) {
  const canvas = document.getElementById('chart-compact');
  const referenceTotals = computeReferenceTotals(state.currentYear, state.monthlyValues, state.annualLegacyValues, state.referenceBasis);
  const config = buildChartConfig(forecast.perCategory, referenceTotals, { compact: true });
  if (chartInstance) chartInstance.destroy();
  chartInstance = new Chart(canvas.getContext('2d'), config);
}

export function renderDashboard() {
  const rerender = () => renderDashboard();
  renderBasisToggle(document.getElementById('basis-toggle-dashboard'), rerender);

  const forecast = computeForecast({
    currentYear: state.currentYear,
    monthlyValues: state.monthlyValues,
    annualLegacyValues: state.annualLegacyValues,
    referenceBasis: state.referenceBasis,
  });

  renderKpiCards(forecast);
  renderCompactChart(forecast);
}
