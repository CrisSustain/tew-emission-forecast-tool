const FUNCTIONS_BASE = '/.netlify/functions';
const TOKEN_KEY = 'tew_session_token';
const ROLE_KEY = 'tew_session_role';

export function getToken() {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function getRole() {
  return sessionStorage.getItem(ROLE_KEY);
}

export function setSession(token, role) {
  sessionStorage.setItem(TOKEN_KEY, token);
  sessionStorage.setItem(ROLE_KEY, role);
}

export function clearSession() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(ROLE_KEY);
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${FUNCTIONS_BASE}/${path}`, { ...options, headers });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(body.error || `Request failed (${res.status})`);
    err.statusCode = res.status;
    throw err;
  }
  return body;
}

export async function checkAccessCode(code) {
  return request('auth-check', { method: 'POST', body: JSON.stringify({ code }) });
}

export async function fetchMonthlyValues() {
  const { rows } = await request('monthly-values', { method: 'GET' });
  return rows;
}

export async function saveMonthlyValue(row) {
  const { row: saved } = await request('monthly-values', { method: 'POST', body: JSON.stringify(row) });
  return saved;
}

export async function fetchAnnualLegacyValues() {
  const { rows } = await request('annual-legacy-values', { method: 'GET' });
  return rows;
}

export async function fetchSettings() {
  const { settings } = await request('settings', { method: 'GET' });
  return settings;
}

export async function saveSettings(partial) {
  return request('settings', { method: 'POST', body: JSON.stringify(partial) });
}

export async function sendReminder() {
  return request('reminder-send', { method: 'POST' });
}
