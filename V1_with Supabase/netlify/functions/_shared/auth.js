const crypto = require('crypto');

const TOKEN_TTL_SECONDS = 12 * 60 * 60; // 12 hours

function b64url(input) {
  return Buffer.from(input).toString('base64url');
}

function hashCode(plaintextCode) {
  return crypto.createHmac('sha256', process.env.CODE_HASH_SECRET).update(plaintextCode).digest('hex');
}

function timingSafeEqualHex(a, b) {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// Issues a short-lived signed session token identifying the matched role.
// Format: base64url(payloadJson) + "." + base64url(hmacSignature)
function issueSessionToken(role) {
  const payload = { role, exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS };
  const payloadB64 = b64url(JSON.stringify(payload));
  const signature = crypto
    .createHmac('sha256', process.env.SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${signature}`;
}

// Verifies a session token. Returns the role string, or null if invalid/expired.
function verifySessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payloadB64, signature] = token.split('.');
  const expectedSignature = crypto
    .createHmac('sha256', process.env.SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  const sigA = Buffer.from(signature || '');
  const sigB = Buffer.from(expectedSignature);
  if (sigA.length !== sigB.length || !crypto.timingSafeEqual(sigA, sigB)) return null;

  let payload;
  try {
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (!payload || (payload.role !== 'owner' && payload.role !== 'management')) return null;
  if (typeof payload.exp !== 'number' || payload.exp < Math.floor(Date.now() / 1000)) return null;
  return payload.role;
}

// Reads the Authorization: Bearer <token> header from a Netlify Function
// event, verifies it, and checks the role is in allowedRoles.
// Returns the role on success; throws { statusCode, message } on failure.
function requireRole(event, allowedRoles) {
  const header = event.headers.authorization || event.headers.Authorization || '';
  const match = /^Bearer (.+)$/.exec(header);
  const token = match ? match[1] : null;
  const role = verifySessionToken(token);
  if (!role) {
    const err = new Error('Unauthorized');
    err.statusCode = 401;
    throw err;
  }
  if (!allowedRoles.includes(role)) {
    const err = new Error('Forbidden');
    err.statusCode = 403;
    throw err;
  }
  return role;
}

module.exports = { hashCode, timingSafeEqualHex, issueSessionToken, verifySessionToken, requireRole };
