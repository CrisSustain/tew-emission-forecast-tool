const { getServiceClient } = require('./_shared/supabase');
const { requireRole } = require('./_shared/auth');
const { json, handleErrors } = require('./_shared/response');

const OWNER_KEYS = ['reminder_email', 'default_reference_basis'];
const MANAGEMENT_KEYS = ['default_reference_basis'];

exports.handler = handleErrors(async (event) => {
  const supabase = getServiceClient();

  if (event.httpMethod === 'GET') {
    const role = requireRole(event, ['owner', 'management']);
    const allowedKeys = role === 'owner' ? OWNER_KEYS : MANAGEMENT_KEYS;
    const { data, error } = await supabase.from('settings').select('key, value').in('key', allowedKeys);
    if (error) throw error;
    const settings = {};
    for (const row of data) settings[row.key] = row.value;
    return json(200, { settings });
  }

  if (event.httpMethod === 'POST' || event.httpMethod === 'PUT') {
    requireRole(event, ['owner']);
    let body;
    try {
      body = JSON.parse(event.body || '{}');
    } catch {
      return json(400, { error: 'Invalid request body' });
    }

    const updates = [];
    for (const key of OWNER_KEYS) {
      if (Object.prototype.hasOwnProperty.call(body, key)) {
        updates.push({ key, value: String(body[key]) });
      }
    }
    if (updates.length === 0) return json(400, { error: 'No valid settings provided' });

    const { error } = await supabase.from('settings').upsert(updates, { onConflict: 'key' });
    if (error) throw error;
    return json(200, { ok: true });
  }

  return json(405, { error: 'Method not allowed' });
});
