const { getServiceClient } = require('./_shared/supabase');
const { requireRole } = require('./_shared/auth');
const { json, handleErrors } = require('./_shared/response');

const CATEGORY_FIELDS = ['scope1_stationary_t', 'scope1_mobile_t', 'scope2_t'];

exports.handler = handleErrors(async (event) => {
  const supabase = getServiceClient();

  if (event.httpMethod === 'GET') {
    requireRole(event, ['owner', 'management']);
    const { data, error } = await supabase
      .from('annual_legacy_values')
      .select('year, scope1_stationary_t, scope1_mobile_t, scope2_t, source_note')
      .order('year', { ascending: true });
    if (error) throw error;
    return json(200, { rows: data });
  }

  if (event.httpMethod === 'POST' || event.httpMethod === 'PUT') {
    requireRole(event, ['owner']);
    let body;
    try {
      body = JSON.parse(event.body || '{}');
    } catch {
      return json(400, { error: 'Invalid request body' });
    }

    const year = Number(body.year);
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      return json(400, { error: 'Invalid year' });
    }

    const row = { year, source_note: typeof body.source_note === 'string' ? body.source_note : null };
    for (const field of CATEGORY_FIELDS) {
      const v = Number(body[field]);
      if (!Number.isFinite(v)) return json(400, { error: `Invalid value for ${field}` });
      row[field] = v;
    }

    const { data, error } = await supabase
      .from('annual_legacy_values')
      .upsert(row, { onConflict: 'year' })
      .select()
      .single();
    if (error) throw error;
    return json(200, { row: data });
  }

  return json(405, { error: 'Method not allowed' });
});
