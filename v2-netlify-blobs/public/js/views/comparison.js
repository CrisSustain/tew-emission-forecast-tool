import { state } from '../state.js';
import { CATEGORIES, getYearCategoryTotal, getYearTotal, computeForecast, buildYearSeries } from '../forecast.js';
import { fmtT } from '../format.js';

const CAT_LABELS = { scope1_stationary_t: 'Scope 1 stationary', scope1_mobile_t: 'Scope 1 mobile', scope2_t: 'Scope 2' };

let selectedYears = null;

function yearsWithMonthlyData(category) {
  return state.comparisonYears.filter((y) => buildYearSeries(state.monthlyValues, y)[category].some((v) => v !== null));
}

function renderYearPicker() {
  if (!selectedYears) selectedYears = new Set(state.comparisonYears);
  const container = document.getElementById('comparison-years');
  container.innerHTML = '';
  for (const year of state.comparisonYears) {
    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = selectedYears.has(year);
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) selectedYears.add(year);
      else selectedYears.delete(year);
      renderComparisonTable();
    });
    label.appendChild(checkbox);
    label.appendChild(document.createTextNode(String(year)));
    container.appendChild(label);
  }
}

function renderComparisonTable() {
  const table = document.getElementById('comparison-table');
  const years = state.comparisonYears.filter((y) => selectedYears.has(y)).sort((a, b) => a - b);

  const forecast = computeForecast({
    currentYear: state.currentYear,
    monthlyValues: state.monthlyValues,
    annualLegacyValues: state.annualLegacyValues,
    referenceBasis: state.referenceBasis,
  });

  let html = '<thead><tr><th>Year</th>';
  for (const cat of CATEGORIES) html += `<th>${CAT_LABELS[cat]} [t]</th>`;
  html += '<th>Total [t]</th><th>Source</th></tr></thead><tbody>';

  for (const year of years) {
    const isCurrent = year === state.currentYear;
    const isLegacy = state.annualLegacyValues.some((r) => r.year === year) && !state.monthlyValues.some((r) => r.year === year);
    let rowTotal;
    let source;
    let catValues = {};

    if (isCurrent) {
      rowTotal = forecast.yearEndForecastTotal;
      source = `Forecast (${forecast.referenceLabel})`;
      for (const cat of CATEGORIES) catValues[cat] = forecast.perCategory[cat].yearEndForecastTotal;
    } else {
      rowTotal = getYearTotal(year, state.monthlyValues, state.annualLegacyValues);
      source = isLegacy ? 'VEA annual data' : 'Monthly data';
      for (const cat of CATEGORIES) catValues[cat] = getYearCategoryTotal(year, cat, state.monthlyValues, state.annualLegacyValues);
    }

    html += `<tr${isCurrent ? ' style="color:#38bdf8"' : ''}><td>${year}${isCurrent ? ' (current)' : ''}</td>`;
    for (const cat of CATEGORIES) html += `<td>${fmtT(catValues[cat])}</td>`;
    html += `<td><strong>${fmtT(rowTotal)}</strong></td><td>${source}</td></tr>`;
  }

  // 3-year rolling average — shown only where at least 2 years of monthly data exist.
  const avgRow = {};
  let anyCatHasEnoughYears = false;
  for (const cat of CATEGORIES) {
    const usable = yearsWithMonthlyData(cat).slice(-3);
    if (usable.length >= 2) {
      anyCatHasEnoughYears = true;
      const avg = usable.reduce((s, y) => s + getYearCategoryTotal(y, cat, state.monthlyValues, state.annualLegacyValues), 0) / usable.length;
      avgRow[cat] = { avg, years: usable };
    } else {
      avgRow[cat] = null;
    }
  }
  if (anyCatHasEnoughYears) {
    html += '<tr class="gap-row"><td>Ø 3-year average</td>';
    let total = 0;
    let hasAll = true;
    for (const cat of CATEGORIES) {
      if (avgRow[cat]) {
        html += `<td>${fmtT(avgRow[cat].avg)}</td>`;
        total += avgRow[cat].avg;
      } else {
        html += '<td class="missing">n/a</td>';
        hasAll = false;
      }
    }
    html += `<td>${hasAll ? `<strong>${fmtT(total)}</strong>` : '–'}</td><td>Rolling average</td></tr>`;
  }

  html += '</tbody>';
  table.innerHTML = html;
}

export function renderComparisonView() {
  renderYearPicker();
  renderComparisonTable();
}
