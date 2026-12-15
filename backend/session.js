const crypto = require('crypto');

const COOKIE_NAME = 'CC_SESSION';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const FALLBACK_SECRET = 'careerconnect-vercel-session-secret-change-in-prod';

function getSecret() {
  return process.env.SESSION_SECRET || process.env.JWT_SECRET || FALLBACK_SECRET;
}

function signPayload(encoded) {
  return crypto.createHmac('sha256', getSecret()).update(encoded).digest('base64url');
}

/**
 * Create a stateless signed session token for serverless compatibility.
 */
function createSessionToken(userId) {
  const payload = { userId: Number(userId), exp: Date.now() + SESSION_TTL_MS };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  return `${encoded}.${signPayload(encoded)}`;
}

/**
 * Parse and validate session cookie from the incoming HTTP request.
 */
function getUserIdFromRequest(req) {
  const rawCookie = req.headers && req.headers.cookie;
  if (!rawCookie) return null;

  let token = null;
  for (const part of rawCookie.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === COOKIE_NAME) {
      token = part.slice(idx + 1).trim();
      break;
    }
  }
  if (!token) return null;

  const dotIdx = token.indexOf('.');
  if (dotIdx === -1) return null;
  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expected = signPayload(encoded);

  try {
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.userId !== 'number' || parsed.exp < Date.now()) return null;
    return parsed.userId;
  } catch {
    return null;
  }
}

function setSessionCookie(req, res, userId) {
  const token = createSessionToken(userId);
  const isHttps =
    (req.headers && req.headers['x-forwarded-proto'] === 'https') || Boolean(process.env.VERCEL);
  const attrs = [
    `${COOKIE_NAME}=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`
  ];
  if (isHttps) attrs.push('Secure');
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

function hashOtpCode(code) {
  return crypto.createHmac('sha256', getSecret()).update(`otp:${String(code || '').trim()}`).digest('hex');
}

function createOtpChallengeToken(otpId, userId, email, ttlMs = 10 * 60 * 1000) {
  const payload = {
    purpose: 'login_otp',
    otpId: Number(otpId),
    userId: Number(userId),
    email: String(email || '').trim().toLowerCase(),
    exp: Date.now() + ttlMs
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  return `${encoded}.${signPayload(encoded)}`;
}

function verifySignedToken(token) {
  if (!token || typeof token !== 'string') return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx === -1) return null;
  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expected = signPayload(encoded);
  try {
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

function verifyOtpChallengeToken(token) {
  const parsed = verifySignedToken(token);
  if (
    !parsed ||
    parsed.purpose !== 'login_otp' ||
    typeof parsed.otpId !== 'number' ||
    typeof parsed.userId !== 'number'
  ) {
    return null;
  }
  return parsed;
}

function createRegOtpChallengeToken({ name, email, headline, passwordHash, codeHash }, ttlMs = 10 * 60 * 1000) {
  const payload = {
    purpose: 'register_otp',
    name: String(name || '').trim(),
    email: String(email || '').trim().toLowerCase(),
    headline: String(headline || '').trim(),
    passwordHash: String(passwordHash || ''),
    codeHash: String(codeHash || ''),
    exp: Date.now() + ttlMs
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  return `${encoded}.${signPayload(encoded)}`;
}

function verifyRegOtpChallengeToken(token) {
  const parsed = verifySignedToken(token);
  if (
    !parsed ||
    parsed.purpose !== 'register_otp' ||
    !parsed.email ||
    !parsed.codeHash
  ) {
    return null;
  }
  return parsed;
}

function verifyOtpHash(code, expectedHash) {
  const candidate = hashOtpCode(code);
  try {
    const a = Buffer.from(candidate, 'utf8');
    const b = Buffer.from(String(expectedHash || ''), 'utf8');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

function createGoogleStateToken(ttlMs = 10 * 60 * 1000) {
  const payload = {
    purpose: 'google_oauth_state',
    nonce: crypto.randomBytes(12).toString('hex'),
    exp: Date.now() + ttlMs
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  return `${encoded}.${signPayload(encoded)}`;
}

function verifyGoogleStateToken(token) {
  const parsed = verifySignedToken(token);
  if (!parsed || parsed.purpose !== 'google_oauth_state') return null;
  return parsed;
}

function createPasswordResetToken(userId, email, currentPasswordHash = '', ttlMs = 15 * 60 * 1000) {
  const fp = crypto
    .createHash('sha256')
    .update(String(currentPasswordHash || ''))
    .digest('hex')
    .slice(0, 16);
  const payload = {
    purpose: 'password_reset',
    userId: Number(userId),
    email: String(email || '').trim().toLowerCase(),
    fp,
    exp: Date.now() + ttlMs
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  return `${encoded}.${signPayload(encoded)}`;
}

function verifyPasswordResetToken(token) {
  const parsed = verifySignedToken(token);
  if (
    !parsed ||
    parsed.purpose !== 'password_reset' ||
    typeof parsed.userId !== 'number' ||
    !parsed.email
  ) {
    return null;
  }
  return parsed;
}

function maskEmail(email = '') {
  const [local, domain] = String(email).split('@');
  if (!local || !domain) return String(email);
  if (local.length <= 2) return `${local[0] || '*'}***@${domain}`;
  return `${local[0]}${'*'.repeat(Math.min(5, local.length - 2))}${local[local.length - 1]}@${domain}`;
}

module.exports = {
  getUserIdFromRequest,
  setSessionCookie,
  clearSessionCookie,
  hashOtpCode,
  verifyOtpHash,
  createOtpChallengeToken,
  verifyOtpChallengeToken,
  createRegOtpChallengeToken,
  verifyRegOtpChallengeToken,
  createGoogleStateToken,
  verifyGoogleStateToken,
  createPasswordResetToken,
  verifyPasswordResetToken,
  maskEmail
};
