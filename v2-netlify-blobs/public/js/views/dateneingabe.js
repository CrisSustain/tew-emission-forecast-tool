import { state } from '../state.js';
import { saveMonthlyValue } from '../api.js';
import { MONTH_NAMES_EN } from '../format.js';

const CATEGORIES = ['scope1_stationary_t', 'scope1_mobile_t', 'scope2_t'];
const CAT_LABELS = { scope1_stationary_t: 'Scope 1 stationary [t]', scope1_mobile_t: 'Scope 1 mobile [t]', scope2_t: 'Scope 2 [t]' };
const GAP_LABELS = { scope1_stationary_t: 'Scope 1 stationary', scope1_mobile_t: 'Scope 1 mobile', scope2_t: 'Scope 2' };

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

// V2 has no email service (no Resend) — "Send Reminder" opens a pre-filled
// draft in the Owner's own mail client instead of sending server-side.
function handleReminder() {
  const status = document.getElementById('reminder-status');
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  const byMonth = new Map(state.monthlyValues.filter((r) => r.year === currentYear).map((r) => [r.month, r]));
  const gaps = [];
  for (let month = 1; month < currentMonth; month++) {
    const row = byMonth.get(month);
    if (!row) {
      gaps.push({ month, missing: Object.keys(GAP_LABELS) });
      continue;
    }
    const missing = Object.keys(GAP_LABELS).filter((cat) => row[cat] === null || row[cat] === undefined);
    if (missing.length > 0) gaps.push({ month, missing });
  }

  if (gaps.length === 0) {
    status.textContent = 'No missing months — no reminder needed.';
    return;
  }

  const listText = gaps.map((g) => `- ${MONTH_NAMES_EN[g.month - 1]} ${currentYear}: ${g.missing.map((c) => GAP_LABELS[c]).join(', ')}`).join('\n');
  const link = `${window.location.origin}${window.location.pathname}#dateneingabe`;
  const subject = `TEW Emission Forecast Tool: ${gaps.length} missing monthly value(s) for ${currentYear}`;
  const body = `The following monthly values for ${currentYear} are still missing in the TEW Emission Forecast Tool:\n\n${listText}\n\nEnter now: ${link}`;
  const to = state.settings.reminder_email || '';

  const mailto = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  window.location.href = mailto;
  status.textContent = `Email draft opened — ${gaps.length} month(s) missing.`;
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
