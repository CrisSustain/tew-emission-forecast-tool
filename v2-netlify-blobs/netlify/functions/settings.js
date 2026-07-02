const { requireRole } = require('./_shared/auth');
const { json, handleErrors } = require('./_shared/response');

// V2 has no settings database — reminder_email and default_reference_basis
// are fixed at deploy time via Netlify environment variables (set once in
// the Netlify dashboard, see docs/netlify-blobs-setup.md). There is no
// write endpoint; nothing in the UI needs one (Section 8 of the spec has
// no dedicated Settings screen).
exports.handler = handleErrors(async (event) => {
  if (event.httpMethod !== 'GET') return json(405, { error: 'Method not allowed' });

  const role = requireRole(event, ['owner', 'management']);
  const settings = { default_reference_basis: process.env.DEFAULT_REFERENCE_BASIS || 'prior_year' };
  if (role === 'owner') settings.reminder_email = process.env.REMINDER_EMAIL || '';

  return json(200, { settings });
});
