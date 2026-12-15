const crypto = require('crypto');

function readEnv(name) {
  const val = process.env[name];
  if (typeof val !== 'string') return '';
  return val.trim().replace(/^['"]|['"]$/g, '');
}

function getSupabaseGatewayConfig() {
  const url = readEnv('SUPABASE_GATEWAY_URL');
  const anonKey = readEnv('SUPABASE_ANON_KEY');
  const bridgeKey = readEnv('CAREERCONNECT_BRIDGE_KEY');
  if (!url || !anonKey || !bridgeKey) {
    const err = new Error(
      'Supabase PostgreSQL gateway is not configured. Set SUPABASE_GATEWAY_URL, SUPABASE_ANON_KEY, and CAREERCONNECT_BRIDGE_KEY.'
    );
    err.code = 'MISSING_SUPABASE_CONFIG';
    throw err;
  }
  return { url, anonKey, bridgeKey };
}

/**
 * Hash a password with a per-user random salt using Node's built-in scrypt.
 */
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

/**
 * Verify a candidate password against either scrypt hashes or seeded plaintext.
 */
function verifyPassword(password, stored) {
  if (!stored || typeof password !== 'string') return false;
  if (stored.startsWith('scrypt:')) {
    const parts = stored.split(':');
    if (parts.length !== 3) return false;
    const [, salt, hashHex] = parts;
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }
  return password === stored;
}

/**
 * Execute a named, parameterized PostgreSQL operation via the Supabase Edge Function bridge.
 */
async function callDb(action, payload = {}) {
  const { url, anonKey, bridgeKey } = getSupabaseGatewayConfig();
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${anonKey}`,
      'x-cc-bridge-key': bridgeKey
    },
    body: JSON.stringify({ action, payload })
  });

  const data = await res.json().catch(() => null);
  if (!res.ok || !data || data.success === false) {
    const err = new Error((data && (data.error || data.message)) || `Supabase gateway error (${res.status})`);
    err.status = res.status;
    if (data && data.code) err.code = data.code;
    throw err;
  }
  return data;
}

module.exports = {
  callDb,
  hashPassword,
  verifyPassword
};
