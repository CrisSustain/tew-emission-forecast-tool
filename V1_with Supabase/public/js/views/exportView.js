import { state } from '../state.js';
import { CATEGORIES, computeForecast } from '../forecast.js';
import { buildChartConfig, computeReferenceTotals } from '../chartRenderer.js';
import { fmtT, fmtDelta, fmtPct, MONTH_NAMES_EN } from '../format.js';

const CAT_LABELS = { scope1_stationary_t: 'Scope 1 stationary', scope1_mobile_t: 'Scope 1 mobile', scope2_t: 'Scope 2' };

let exportChartInstance = null;

function currentForecast() {
  return computeForecast({
    currentYear: state.currentYear,
    monthlyValues: state.monthlyValues,
    annualLegacyValues: state.annualLegacyValues,
    referenceBasis: state.referenceBasis,
  });
}

function buildDataTableRows(forecast) {
  const rows = [];
  for (let m = 0; m < 12; m++) {
    const month = m + 1;
    const forecastCount = CATEGORIES.filter((cat) => month > forecast.perCategory[cat].M).length;
    const tag = forecastCount === 0 ? 'Actual' : forecastCount === CATEGORIES.length ? 'Forecast' : 'Mixed';
    rows.push({
      label: `${MONTH_NAMES_EN[m]} ${state.currentYear}`,
      values: CATEGORIES.map((cat) => forecast.perCategory[cat].forecastMonths[m]),
      tag,
    });
  }
  return rows;
}

export function renderExportView() {
  const forecast = currentForecast();
  const now = new Date();
  const genDate = now.toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' });
  const genTime = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  const rows = buildDataTableRows(forecast);
  const deltaClass = forecast.deltaAbs > 0 ? 'negative' : 'positive';

  const preview = document.getElementById('pdf-preview');
  preview.innerHTML = `
    <h1>TEW Emission Forecast Tool — Scope 1/2 Report</h1>
    <div class="a4-meta">Period: January–December ${forecast.currentYear} (actual through month ${Math.max(...CATEGORIES.map((c) => forecast.perCategory[c].M))}) · Generated on ${genDate}, ${genTime}</div>
    <div class="kpi-row">
      <div class="kpi-card"><div class="kpi-label">YTD Actual</div><div class="kpi-value">${fmtT(forecast.ytdActualTotal)} t</div></div>
      <div class="kpi-card"><div class="kpi-label">Year-End Forecast</div><div class="kpi-value">${fmtT(forecast.yearEndForecastTotal)} t</div><div class="kpi-sub">${forecast.referenceLabel}</div></div>
      <div class="kpi-card"><div class="kpi-label">Δ vs. prior year (${forecast.priorYear})</div><div class="kpi-value">${fmtDelta(forecast.deltaAbs)}</div><div class="kpi-sub ${deltaClass}">${fmtPct(forecast.deltaPct)}</div></div>
    </div>
    <canvas id="chart-export" height="90"></canvas>
    <table class="data-table" id="export-data-table" style="margin-top:16px;">
      <thead><tr><th>Month</th>${CATEGORIES.map((c) => `<th>${CAT_LABELS[c]} [t]</th>`).join('')}<th>Status</th></tr></thead>
      <tbody>
        ${rows.map((r) => `<tr><td>${r.label}</td>${r.values.map((v) => `<td>${fmtT(v)}</td>`).join('')}<td>${r.tag}</td></tr>`).join('')}
      </tbody>
    </table>
    <div class="a4-footer">Generated on ${genDate} at ${genTime} · Figures in t CO2e · For internal reporting use only.</div>
  `;

  const referenceTotals = computeReferenceTotals(state.currentYear, state.monthlyValues, state.annualLegacyValues, state.referenceBasis);
  const config = buildChartConfig(forecast.perCategory, referenceTotals, { compact: false, light: true });
  const canvas = document.getElementById('chart-export');
  if (exportChartInstance) exportChartInstance.destroy();
  exportChartInstance = new Chart(canvas.getContext('2d'), config);
}

export function downloadCsv() {
  const lines = ['year,month,scope1_stationary_t,scope1_mobile_t,scope2_t'];
  for (const row of [...state.monthlyValues].sort((a, b) => a.year - b.year || a.month - b.month)) {
    lines.push([row.year, row.month, row.scope1_stationary_t ?? '', row.scope1_mobile_t ?? '', row.scope2_t ?? ''].join(','));
  }
  for (const row of [...state.annualLegacyValues].sort((a, b) => a.year - b.year)) {
    lines.push([row.year, '', row.scope1_stationary_t ?? '', row.scope1_mobile_t ?? '', row.scope2_t ?? ''].join(','));
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `tew-emission-forecast_${new Date().toISOString().slice(0, 10)}.csv`);
}

export function downloadPdf() {
  const forecast = currentForecast();
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const now = new Date();
  const genDate = now.toLocaleDateString('en-US');
  const genTime = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  doc.setFontSize(16);
  doc.text('TEW Emission Forecast Tool — Scope 1/2 Report', 14, 16);
  doc.setFontSize(10);
  doc.setTextColor(90, 100, 120);
  doc.text(`Period: January–December ${forecast.currentYear} · Generated on ${genDate}, ${genTime}`, 14, 22);

  doc.setTextColor(20, 25, 40);
  doc.setFontSize(11);
  const kpiY = 32;
  doc.text(`YTD Actual: ${fmtT(forecast.ytdActualTotal)} t CO2e`, 14, kpiY);
  doc.text(`Year-End Forecast: ${fmtT(forecast.yearEndForecastTotal)} t CO2e (${forecast.referenceLabel})`, 14, kpiY + 6);
  doc.text(`Delta vs. prior year (${forecast.priorYear}): ${fmtDelta(forecast.deltaAbs)} (${fmtPct(forecast.deltaPct)})`, 14, kpiY + 12);

  const chartCanvas = document.getElementById('chart-export');
  if (chartCanvas) {
    const imgData = chartCanvas.toDataURL('image/png', 1.0);
    doc.addImage(imgData, 'PNG', 14, kpiY + 18, 182, 80);
  }

  const rows = buildDataTableRows(forecast);
  doc.autoTable({
    startY: kpiY + 102,
    head: [['Month', ...CATEGORIES.map((c) => `${CAT_LABELS[c]} [t]`), 'Status']],
    body: rows.map((r) => [r.label, ...r.values.map((v) => fmtT(v)), r.tag]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [11, 18, 32] },
    margin: { left: 14, right: 14 },
  });

  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setFontSize(8);
  doc.setTextColor(140, 150, 165);
  doc.text(`Generated on ${genDate} at ${genTime} · Figures in t CO2e · For internal reporting use only.`, 14, pageHeight - 10);

  doc.save(`tew-emission-forecast-report_${now.toISOString().slice(0, 10)}.pdf`);
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
