const { getServiceClient } = require('./_shared/supabase');
const { requireRole } = require('./_shared/auth');
const { json, handleErrors } = require('./_shared/response');

const CATEGORY_LABELS = {
  scope1_stationary_t: 'Scope 1 stationary',
  scope1_mobile_t: 'Scope 1 mobile',
  scope2_t: 'Scope 2',
};
const MONTH_NAMES_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

exports.handler = handleErrors(async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });
  requireRole(event, ['owner']);

  const supabase = getServiceClient();
  const now = new Date();
  const currentYear = now.getUTCFullYear();
  const currentMonth = now.getUTCMonth() + 1;

  const [{ data: monthlyRows, error: mErr }, { data: settingsRows, error: sErr }] = await Promise.all([
    supabase
      .from('monthly_values')
      .select('year, month, scope1_stationary_t, scope1_mobile_t, scope2_t')
      .eq('year', currentYear),
    supabase.from('settings').select('key, value').eq('key', 'reminder_email'),
  ]);
  if (mErr) throw mErr;
  if (sErr) throw sErr;

  const reminderEmail = (settingsRows || []).find((r) => r.key === 'reminder_email')?.value;
  if (!reminderEmail) return json(400, { error: 'No reminder_email configured in settings' });

  const byMonth = new Map((monthlyRows || []).map((r) => [r.month, r]));
  const gaps = [];
  for (let month = 1; month < currentMonth; month++) {
    const row = byMonth.get(month);
    if (!row) {
      gaps.push({ month, missing: Object.keys(CATEGORY_LABELS) });
      continue;
    }
    const missing = Object.keys(CATEGORY_LABELS).filter((cat) => row[cat] === null || row[cat] === undefined);
    if (missing.length > 0) gaps.push({ month, missing });
  }

  if (gaps.length === 0) {
    return json(200, { ok: true, sent: false, message: 'No missing months — no email needed.' });
  }

  const appUrl = (process.env.PUBLIC_APP_URL || '').replace(/\/$/, '');
  const link = `${appUrl}/#dateneingabe`;

  const listHtml = gaps
    .map((g) => `<li>${MONTH_NAMES_EN[g.month - 1]} ${currentYear}: ${g.missing.map((c) => CATEGORY_LABELS[c]).join(', ')}</li>`)
    .join('');
  const listText = gaps
    .map((g) => `- ${MONTH_NAMES_EN[g.month - 1]} ${currentYear}: ${g.missing.map((c) => CATEGORY_LABELS[c]).join(', ')}`)
    .join('\n');

  const subject = `TEW Emission Forecast Tool: ${gaps.length} missing monthly value(s) for ${currentYear}`;
  const html = `
    <p>Hello,</p>
    <p>The following monthly values for ${currentYear} are still missing in the TEW Emission Forecast Tool:</p>
    <ul>${listHtml}</ul>
    <p><a href="${link}">Enter now</a></p>
    <p style="color:#888;font-size:12px;">Automatic reminder, triggered via the "Send Reminder" button.</p>
  `;
  const text = `The following monthly values for ${currentYear} are still missing in the TEW Emission Forecast Tool:\n\n${listText}\n\nEnter now: ${link}`;

  const resendResponse = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM_EMAIL,
      to: [reminderEmail],
      subject,
      html,
      text,
    }),
  });

  if (!resendResponse.ok) {
    const detail = await resendResponse.text();
    const err = new Error(`Resend error: ${detail}`);
    err.statusCode = 502;
    throw err;
  }

  return json(200, { ok: true, sent: true, gaps });
});
