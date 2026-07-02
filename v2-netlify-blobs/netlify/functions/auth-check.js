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

  const candidates = [
    { role: 'owner', hash: process.env.OWNER_CODE_HASH },
    { role: 'management', hash: process.env.MANAGEMENT_CODE_HASH },
  ];
  const match = candidates.find((c) => c.hash && timingSafeEqualHex(c.hash, submittedHash));
  if (!match) return json(401, { error: 'Invalid code' });

  const token = issueSessionToken(match.role);
  return json(200, { token, role: match.role });
});
