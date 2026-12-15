// Isolated authentication regression tests: no live accounts or emails are touched.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { hashPassword, verifyPassword } = require('../backend/supabaseDb');
const session = require('../backend/session');
process.env.SESSION_SECRET = 'isolated-auth-test-secret';
process.env.GOOGLE_CLIENT_ID = 'test-client';
process.env.GOOGLE_CLIENT_SECRET = 'test-secret';
process.env.BREVO_API_KEY = 'test-key';
process.env.SUPABASE_GATEWAY_URL = 'https://gateway.test';
process.env.SUPABASE_ANON_KEY = 'test';
process.env.CAREERCONNECT_BRIDGE_KEY = 'test';
const user = { user_id: 7, email: 'member@example.com', name: 'Test Member', password: hashPassword('old-password') };
const emails = [];
let otp;
let verifiedEmail = true;
const nativeFetch = global.fetch;
const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
global.fetch = async (url, options = {}) => {
  if (String(url).startsWith('http://127.0.0.1:')) return nativeFetch(url, options);
  if (url === 'https://oauth2.googleapis.com/token') return json({ access_token: 'test-access' });
  if (url === 'https://openidconnect.googleapis.com/v1/userinfo') {
    return json({ email: user.email, name: user.name, email_verified: verifiedEmail });
  }
  if (url === 'https://api.brevo.com/v3/smtp/email') {
    emails.push(JSON.parse(options.body));
    return json({ messageId: 'test-mail' });
  }
  if (url === 'https://gateway.test') {
    const { action, payload } = JSON.parse(options.body);
    switch (action) {
      case 'user_get_by_email': return json({ user: payload.email === user.email ? user : null });
      case 'user_get_map': return json({ users: [user] });
      case 'otp_create': otp = { ...payload, used: false }; return json({ otpId: 1 });
      case 'otp_verify': {
        if (!otp || otp.used || otp.codeHash !== payload.codeHash) {
          return json({ success: true, verified: false });
        }
        otp.used = true;
        return json({ success: true, verified: true, user });
      }
      case 'otp_invalidate': otp.used = true; return json({ success: true });
      case 'user_update_password': user.password = payload.passwordHash; return json({ success: true });
      default: throw new Error(`Unexpected database action: ${action}`);
    }
  }
  throw new Error(`Unexpected network request: ${url}`);
};

function testScreens(search, visibleId) {
  const nodes = new Map();
  const html = fs.readFileSync('src/main/webapp/login.html', 'utf8');
  for (const [, id] of html.matchAll(/id="([^"]+)"/g)) {
    const classes = new Set(['hidden']);
    nodes.set(id, { value: '', textContent: '', focus() {}, addEventListener() {},
      classList: { add: x => classes.add(x), remove: x => classes.delete(x), contains: x => classes.has(x) } });
  }
  const context = { URLSearchParams, document: { title: '', getElementById: id => nodes.get(id),
    addEventListener: (_, fn) => fn() }, window: { location: { search, pathname: '/login.html' },
    history: { replaceState() {} } }, App: { toast() {} } };
  vm.runInNewContext(fs.readFileSync('src/main/webapp/js/auth.js', 'utf8'), context);
  assert.equal(nodes.get(visibleId).classList.contains('hidden'), false);
  assert.equal(nodes.get('loginCredentialsWrap').classList.contains('hidden'), true);
}

(async () => {
  const server = require('../backend/app').listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (route, body) => fetch(`${base}/api/auth/${route}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  try {
    const state = session.createGoogleStateToken();
    let res = await fetch(`${base}/api/auth/google/callback?code=test&state=${state}`, { redirect: 'manual' });
    assert.equal(res.status, 302);
    assert.equal(res.headers.get('set-cookie'), null, 'Google alone must not create a session');
    const location = new URL(res.headers.get('location'), base);
    const challengeToken = location.searchParams.get('otpChallenge');
    assert(challengeToken, 'Google must redirect to OTP screen');
    testScreens(location.search, 'otpVerifySection');
    const code = emails.at(-1).subject.match(/\d{6}/)[0];
    res = await post('verify-otp', { challengeToken, code: '000000' });
    assert.equal(res.status, 401);
    assert.equal(res.headers.get('set-cookie'), null);
    res = await post('verify-otp', { challengeToken, code });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('set-cookie'), /CC_SESSION=.*HttpOnly/);
    res = await post('verify-otp', { challengeToken, code });
    assert.equal(res.status, 401, 'OTP reuse must fail');
    console.log('PASS Google callback → OTP email → OTP screen → verified session; OTP reuse rejected');

    verifiedEmail = false;
    res = await fetch(`${base}/api/auth/google/callback?code=test&state=${state}`, { redirect: 'manual' });
    assert(new URL(res.headers.get('location'), base).searchParams.has('oauthError'));
    assert.equal(res.headers.get('set-cookie'), null);
    console.log('PASS unverified Google email rejected');

    res = await post('forgot-password', { email: user.email });
    assert.equal(res.status, 200);
    const link = emails.at(-1).htmlContent.match(/href="([^"]*resetToken=[^"]*)"/)[1];
    const resetUrl = new URL(link.replace(/&amp;/g, '&'));
    const resetToken = resetUrl.searchParams.get('resetToken');
    testScreens(resetUrl.search, 'resetPasswordSection');
    res = await post('reset-password', { resetToken, newPassword: 'new-password' });
    assert.equal(res.status, 200);
    assert(verifyPassword('new-password', user.password));
    assert(!verifyPassword('old-password', user.password));
    res = await post('reset-password', { resetToken, newPassword: 'another-password' });
    assert.equal(res.status, 401, 'Reset link reuse must fail');
    res = await post('reset-password', { resetToken: 'invalid', newPassword: 'new-password' });
    assert.equal(res.status, 401);
    const expired = session.createPasswordResetToken(user.user_id, user.email, user.password, -1000);
    res = await post('reset-password', { resetToken: expired, newPassword: 'new-password' });
    assert.equal(res.status, 401);
    console.log('PASS reset email → reset screen → password update; reused, invalid and expired links rejected');
    const appContext = { localStorage: { getItem() {} } };
    vm.createContext(appContext);
    vm.runInContext(fs.readFileSync('src/main/webapp/js/app.js', 'utf8') + '\nthis.TestApp = App;', appContext);
    const ui = appContext.TestApp;
    let prompts = 0;
    for (const method of ['createToastContainer', 'renderNavbar', 'setupGlobalEvents']) ui[method] = () => {};
    ui.checkAuth = async () => {};
    ui.initLocationGate = () => prompts++;
    await ui.init({ requireAuth: false });
    assert.equal(prompts, 0, 'Auth pages must not interrupt OTP with location prompt');
    ui.currentUser = user;
    await ui.init({ requireAuth: true });
    assert.equal(prompts, 1);
    console.log('PASS location prompt waits until authenticated app pages');
  } finally {
    server.close();
    server.closeAllConnections();
    global.fetch = nativeFetch;
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
