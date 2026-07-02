import { state } from '../state.js';
import { computeForecast } from '../forecast.js';
import { buildChartConfig, computeReferenceTotals } from '../chartRenderer.js';
import { renderBasisToggle } from './basisToggle.js';

let chartInstance = null;

export function renderChartView() {
  renderBasisToggle(document.getElementById('basis-toggle-chart'), renderChartView);

  const forecast = computeForecast({
    currentYear: state.currentYear,
    monthlyValues: state.monthlyValues,
    annualLegacyValues: state.annualLegacyValues,
    referenceBasis: state.referenceBasis,
  });

  const referenceTotals = computeReferenceTotals(state.currentYear, state.monthlyValues, state.annualLegacyValues, state.referenceBasis);
  const config = buildChartConfig(forecast.perCategory, referenceTotals, { compact: false });

  const canvas = document.getElementById('chart-full');
  if (chartInstance) chartInstance.destroy();
  chartInstance = new Chart(canvas.getContext('2d'), config);
}
