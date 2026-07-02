import { state } from '../state.js';
import { saveMonthlyValue, sendReminder } from '../api.js';
import { MONTH_NAMES_EN } from '../format.js';

const CATEGORIES = ['scope1_stationary_t', 'scope1_mobile_t', 'scope2_t'];
const CAT_LABELS = { scope1_stationary_t: 'Scope 1 stationary [t]', scope1_mobile_t: 'Scope 1 mobile [t]', scope2_t: 'Scope 2 [t]' };

let selectedYear = null;
let refreshAllCallback = null;
let listenersBound = false;

function yearOptions() {
  const years = new Set([...state.comparisonYears, state.currentYear, state.currentYear + 1]);
  return [...years].sort((a, b) => a - b);
}

function renderYearSelect() {
  const select = document.getElementById('entry-year');
  if (!selectedYear) selectedYear = state.currentYear;
  select.innerHTML = yearOptions().map((y) => `<option value="${y}" ${y === selectedYear ? 'selected' : ''}>${y}</option>`).join('');
}

function renderTable() {
  const table = document.getElementById('entry-table');
  const rowsByMonth = new Map(
    state.monthlyValues.filter((r) => r.year === selectedYear).map((r) => [r.month, r])
  );

  let html = '<thead><tr><th>Month</th>';
  for (const cat of CATEGORIES) html += `<th>${CAT_LABELS[cat]}</th>`;
  html += '</tr></thead><tbody>';

  for (let month = 1; month <= 12; month++) {
    const row = rowsByMonth.get(month);
    const isFullyMissing = !row || CATEGORIES.every((c) => row[c] === null || row[c] === undefined);
    html += `<tr data-month="${month}" class="${isFullyMissing ? 'gap-row' : ''}"><td>${MONTH_NAMES_EN[month - 1]} ${isFullyMissing ? '(missing)' : ''}</td>`;
    for (const cat of CATEGORIES) {
      const v = row ? row[cat] : null;
      html += `<td><input type="number" step="0.01" data-cat="${cat}" value="${v === null || v === undefined ? '' : v}" placeholder="missing" /></td>`;
    }
    html += '</tr>';
  }
  html += '</tbody>';
  table.innerHTML = html;
}

async function handleSave() {
  const status = document.getElementById('save-status');
  status.textContent = 'Saving…';
  const table = document.getElementById('entry-table');
  const rows = table.querySelectorAll('tbody tr');

  try {
    for (const tr of rows) {
      const month = Number(tr.dataset.month);
      const payload = { year: selectedYear, month };
      let hasAny = false;
      for (const cat of CATEGORIES) {
        const input = tr.querySelector(`input[data-cat="${cat}"]`);
        const raw = input.value.trim();
        payload[cat] = raw === '' ? null : Number(raw);
        if (raw !== '') hasAny = true;
      }
      // Only write months that already had a row, or now have at least one value —
      // avoids inserting 12 empty rows for a year that's mostly untouched.
      const existed = state.monthlyValues.some((r) => r.year === selectedYear && r.month === month);
      if (hasAny || existed) {
        await saveMonthlyValue(payload);
      }
    }
    status.textContent = 'Saved.';
    if (refreshAllCallback) await refreshAllCallback();
    renderTable();
  } catch (err) {
    status.textContent = `Error: ${err.message}`;
  }
}

async function handleReminder() {
  const status = document.getElementById('reminder-status');
  status.textContent = 'Sending…';
  try {
    const result = await sendReminder();
    if (!result.sent) {
      status.textContent = result.message || 'No missing months.';
    } else {
      status.textContent = `Email sent — ${result.gaps.length} month(s) missing.`;
    }
  } catch (err) {
    status.textContent = `Error: ${err.message}`;
  }
}

export function initDateneingabe(onSaved) {
  refreshAllCallback = onSaved;
  if (listenersBound) return;
  listenersBound = true;

  document.getElementById('entry-year').addEventListener('change', (e) => {
    selectedYear = Number(e.target.value);
    renderTable();
  });
  document.getElementById('save-entry-btn').addEventListener('click', handleSave);
  document.getElementById('reminder-btn').addEventListener('click', handleReminder);
}

export function renderDateneingabe() {
  renderYearSelect();
  renderTable();
  document.getElementById('save-status').textContent = '';
  document.getElementById('reminder-status').textContent = '';
}
