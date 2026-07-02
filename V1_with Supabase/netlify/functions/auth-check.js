const { getServiceClient } = require('./_shared/supabase');
const { hashCode, timingSafeEqualHex, issueSessionToken } = require('./_shared/auth');
const { json, handleErrors } = require('./_shared/response');

exports.handler = handleErrors(async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return json(400, { error: 'Invalid request body' });
  }
  const code = typeof body.code === 'string' ? body.code.trim() : '';
  if (!code) return json(400, { error: 'Code is required' });

  const submittedHash = hashCode(code);

  const supabase = getServiceClient();
  const { data, error } = await supabase.from('access_codes').select('role_name, code_hash');
  if (error) throw error;

  const match = (data || []).find((row) => timingSafeEqualHex(row.code_hash, submittedHash));
  if (!match) return json(401, { error: 'Invalid code' });

  const token = issueSessionToken(match.role_name);
  return json(200, { token, role: match.role_name });
});
