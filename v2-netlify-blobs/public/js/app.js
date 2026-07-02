import { getToken, getRole, clearSession } from './api.js';
import { state, loadAll } from './state.js';
import { initGate } from './views/gate.js';
import { renderDashboard } from './views/dashboard.js';
import { renderChartView } from './views/chartView.js';
import { renderComparisonView } from './views/comparison.js';
import { initDateneingabe, renderDateneingabe } from './views/dateneingabe.js';
import { renderExportView, downloadCsv, downloadPdf } from './views/exportView.js';

const VIEWS = [
  { id: 'dashboard', label: 'Overview', roles: ['owner', 'management'], render: renderDashboard },
  { id: 'chart', label: 'Monthly Trend', roles: ['owner', 'management'], render: renderChartView },
  { id: 'comparison', label: 'Comparison', roles: ['owner', 'management'], render: renderComparisonView },
  { id: 'dateneingabe', label: 'Data Entry', roles: ['owner'], render: renderDateneingabe },
  { id: 'export', label: 'Export', roles: ['owner', 'management'], render: renderExportView },
];

function viewsForRole(role) {
  return VIEWS.filter((v) => v.roles.includes(role));
}

function renderNav(role, onNavigate) {
  const nav = document.getElementById('main-nav');
  nav.innerHTML = '';
  for (const view of viewsForRole(role)) {
    const btn = document.createElement('button');
    btn.textContent = view.label;
    btn.dataset.viewId = view.id;
    btn.addEventListener('click', () => onNavigate(view.id));
    nav.appendChild(btn);
  }
}

function setActiveView(viewId) {
  document.querySelectorAll('.view').forEach((el) => el.classList.remove('active'));
  document.getElementById(`view-${viewId}`).classList.add('active');
  document.querySelectorAll('#main-nav button').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.viewId === viewId);
  });
  window.location.hash = viewId;
}

async function navigate(viewId, role) {
  const allowed = viewsForRole(role);
  const view = allowed.find((v) => v.id === viewId) || allowed[0];
  setActiveView(view.id);
  view.render();
}

async function refreshAll() {
  await loadAll();
}

function showApp() {
  document.getElementById('screen-gate').hidden = true;
  document.getElementById('app').hidden = false;
}

function showGate() {
  document.getElementById('screen-gate').hidden = false;
  document.getElementById('app').hidden = true;
}

async function bootApp(role) {
  await loadAll();
  showApp();
  document.getElementById('role-badge').textContent = role === 'owner' ? 'Owner' : 'Management';

  renderNav(role, (viewId) => navigate(viewId, role));
  initDateneingabe(refreshAll);

  document.getElementById('logout-btn').addEventListener('click', () => {
    clearSession();
    window.location.hash = '';
    showGate();
  });

  document.getElementById('download-csv-btn').addEventListener('click', downloadCsv);
  document.getElementById('download-pdf-btn').addEventListener('click', downloadPdf);

  const requested = (window.location.hash || '').replace('#', '');
  const initial = viewsForRole(role).some((v) => v.id === requested) ? requested : 'dashboard';
  navigate(initial, role);
}

function main() {
  initGate((role) => bootApp(role));

  const token = getToken();
  const role = getRole();
  if (token && role) {
    bootApp(role).catch(() => {
      clearSession();
      showGate();
    });
  } else {
    showGate();
  }
}

main();
