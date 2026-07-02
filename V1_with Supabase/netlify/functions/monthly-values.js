const { getServiceClient } = require('./_shared/supabase');
const { requireRole } = require('./_shared/auth');
const { json, handleErrors } = require('./_shared/response');

const CATEGORY_FIELDS = ['scope1_stationary_t', 'scope1_mobile_t', 'scope2_t'];

function isFiniteOrNull(v) {
  return v === null || v === undefined || (typeof v === 'number' && Number.isFinite(v));
}

exports.handler = handleErrors(async (event) => {
  const supabase = getServiceClient();

  if (event.httpMethod === 'GET') {
    requireRole(event, ['owner', 'management']);
    const { data, error } = await supabase
      .from('monthly_values')
      .select('year, month, scope1_stationary_t, scope1_mobile_t, scope2_t, updated_at')
      .order('year', { ascending: true })
      .order('month', { ascending: true });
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
    const month = Number(body.month);
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      return json(400, { error: 'Invalid year' });
    }
    if (!Number.isInteger(month) || month < 1 || month > 12) {
      return json(400, { error: 'Invalid month' });
    }

    const row = { year, month, updated_at: new Date().toISOString() };
    for (const field of CATEGORY_FIELDS) {
      const raw = body[field];
      const v = raw === '' || raw === null || raw === undefined ? null : Number(raw);
      if (!isFiniteOrNull(v)) return json(400, { error: `Invalid value for ${field}` });
      row[field] = v;
    }

    const { data, error } = await supabase
      .from('monthly_values')
      .upsert(row, { onConflict: 'year,month' })
      .select()
      .single();
    if (error) throw error;
    return json(200, { row: data });
  }

  return json(405, { error: 'Method not allowed' });
});
