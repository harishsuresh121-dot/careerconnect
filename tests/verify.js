const assert = require('assert');
const fs = require('fs');
const path = require('path');
const http = require('http');
const { execSync } = require('child_process');

const rootDir = path.join(__dirname, '..');

// 1. Ensure MongoDB dependency has been fully removed
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
assert(!pkg.dependencies || !pkg.dependencies.mongodb, 'mongodb package must be removed from dependencies');
console.log('PASS package.json contains zero MongoDB dependencies');

// 2. Verify JS syntax across api, backend, scripts, server, and frontend JS
const jsFiles = [
  'api/index.js',
  'server.js',
  'scripts/build-public.js',
  'backend/app.js',
  'backend/supabaseDb.js',
  'backend/session.js',
  'backend/helpers.js',
  'backend/services/userService.js',
  'backend/services/postService.js',
  ...fs
    .readdirSync(path.join(rootDir, 'src', 'main', 'webapp', 'js'))
    .filter((f) => f.endsWith('.js'))
    .map((f) => path.join('src', 'main', 'webapp', 'js', f))
];

for (const file of jsFiles) {
  execSync(`node --check "${path.join(rootDir, file)}"`, { stdio: 'inherit' });
}
console.log(`PASS syntax check (${jsFiles.length} JS files)`);

// 3. Verify build output and anonymous Demo UI
const publicDir = path.join(rootDir, 'public');
assert(fs.existsSync(path.join(publicDir, 'index.html')), 'public/index.html missing');
assert(fs.existsSync(path.join(publicDir, 'login.html')), 'public/login.html missing');
for (const asset of ['default-avatar.png', 'logo.png', 'email-logo.png']) {
  const buf = fs.readFileSync(path.join(publicDir, 'images', asset));
  assert.strictEqual(buf.slice(0, 8).toString('hex'), '89504e470d0a1a0a', `${asset} invalid PNG`);
}
for (let i = 1; i <= 5; i++) {
  assert(!fs.existsSync(path.join(publicDir, 'images', `avatar${i}.png`)), `legacy avatar${i}.png should be removed`);
  assert(!fs.existsSync(path.join(publicDir, 'images', `banner${i}.png`)), `legacy banner${i}.png should be removed`);
}

const indexHtml = fs.readFileSync(path.join(publicDir, 'index.html'), 'utf8');
assert(!indexHtml.includes('© 2026 CareerConnect'), 'Footer copyright removed from index.html');
assert(!indexHtml.includes('MongoDB Atlas'), 'MongoDB text removed from index.html');

const loginHtml = fs.readFileSync(path.join(publicDir, 'login.html'), 'utf8');
assert(!loginHtml.includes('demoLoginBtn') && !loginHtml.includes('Quick Demo') && !loginHtml.includes('quick-demo-login'), 'Demo login UI must be removed');
for (const oldText of [
  '1-Click Demo Accounts',
  'Harish (Admin/Dev)',
  'Sophia (AI Lead)',
  'Priya (Recruiter)',
  'Marcus (UI/UX)',
  'harish@careerconnect.com'
]) {
  assert(!loginHtml.includes(oldText), `Named demo entry must be absent: ${oldText}`);
}
assert(!indexHtml.includes('Explore the demo'), 'Demo CTA must be removed from index.html');

const authJs = fs.readFileSync(path.join(publicDir, 'js', 'auth.js'), 'utf8');
assert(!authJs.includes('/api/auth/demo'), 'auth.js must not call /api/auth/demo');
const backendAppJs = fs.readFileSync(path.join(rootDir, 'backend', 'app.js'), 'utf8');
assert(!backendAppJs.includes('/api/auth/demo'), 'backend app.js must not expose /api/auth/demo');
console.log('PASS build output, Supabase branding, and demo account removal checks');

// 4. Start an in-memory Supabase Edge gateway mock to verify full Express API contract
const users = [
  { user_id: 1, name: 'Alex Member', email: 'alex.member@example.com', password: '', headline: 'Product Designer', avatar: 'avatar1.png', location: 'Coimbatore, Tamil Nadu, India' }
];
const posts = [
  { post_id: 1, user_id: 1, author_name: 'Alex Member', author_headline: 'Product Designer', author_avatar: 'avatar1.png', content: 'Starter Postgres post', image: '', file_url: '', post_date: new Date().toISOString(), likes_count: 1, liked_by_me: false }
];
const comments = [];
const messages = [];
const jobs = [
  { job_id: 1, poster_id: 1, poster_name: 'Alex Member', title: 'Backend Engineer', company: 'KGiSL', location: 'Coimbatore, Tamil Nadu', job_type: 'Full-time', salary_range: '₹18,00,000 - ₹24,00,000', description: 'PostgreSQL API role', posted_date: new Date().toISOString(), applied: false }
];
const mediaMap = new Map();
const otpMap = new Map();
let nextOtpId = 1;
let nextUserId = 2;
let nextPostId = 2;
let nextCommentId = 1;
let nextMsgId = 1;

function createMockGateway() {
  return http.createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      if (req.headers['x-cc-bridge-key'] !== 'test-bridge-key') {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ success: false, error: 'Forbidden' }));
      }
      const { action, payload = {} } = JSON.parse(raw || '{}');
      const send = (obj, code = 200) => {
        res.writeHead(code, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(obj));
      };
      switch (action) {
        case 'ping':
          return send({ success: true, ok: true });
        case 'otp_create': {
          const otpId = nextOtpId++;
          otpMap.set(otpId, { userId: Number(payload.userId), email: payload.email, codeHash: payload.codeHash });
          return send({ success: true, otpId });
        }
        case 'otp_verify': {
          const rec = otpMap.get(Number(payload.otpId));
          const verified = Boolean(rec && rec.userId === Number(payload.userId) && rec.codeHash === payload.codeHash);
          if (!verified) return send({ success: true, verified: false, reason: 'INVALID' });
          const u = users.find((x) => x.user_id === Number(payload.userId)) || null;
          return send({ success: true, verified: true, user: u });
        }
        case 'otp_invalidate':
          otpMap.delete(Number(payload.otpId));
          return send({ success: true });
        case 'user_get_map':
          return send({ success: true, users: users.filter((u) => (payload.userIds || []).includes(u.user_id)) });
        case 'user_get_by_email':
          return send({ success: true, user: users.find((u) => u.email === payload.email) || null });
        case 'user_create': {
          if (users.some((u) => u.email === payload.email)) {
            return send({ success: false, error: 'Email may already be registered.', code: 'DUPLICATE_EMAIL' }, 400);
          }
          const created = {
            user_id: nextUserId++,
            name: payload.name,
            email: payload.email,
            password: payload.passwordHash,
            headline: payload.headline || 'Professional at CareerConnect',
            avatar: 'avatar2.png',
            location: 'Location not set'
          };
          users.push(created);
          return send({ success: true, user: created });
        }
        case 'feed_get':
          return send({ success: true, posts: [...posts].reverse(), comments });
        case 'post_create': {
          const u = users.find((x) => x.user_id === payload.userId) || users[0];
          posts.push({ post_id: nextPostId++, user_id: u.user_id, author_name: u.name, author_headline: u.headline, author_avatar: u.avatar, content: payload.content, image: '', file_url: '', post_date: new Date().toISOString(), likes_count: 0, liked_by_me: false });
          return send({ success: true });
        }
        case 'post_add_comment': {
          const u = users.find((x) => x.user_id === payload.userId) || users[0];
          const c = { comment_id: nextCommentId++, post_id: payload.postId, user_id: u.user_id, comment_text: payload.commentText, created_at: new Date().toISOString() };
          comments.push({ ...c, author_name: u.name, author_headline: u.headline, author_avatar: u.avatar });
          return send({ success: true, comment: c, author: u });
        }
        case 'post_share': {
          const u = users.find((x) => x.user_id === payload.userId) || users[0];
          posts.push({ post_id: nextPostId++, user_id: u.user_id, author_name: u.name, author_headline: u.headline, author_avatar: u.avatar, content: `Reposted #${payload.postId}`, image: '', file_url: '', post_date: new Date().toISOString(), likes_count: 0, liked_by_me: false });
          return send({ success: true });
        }
        case 'jobs_list':
          return send({ success: true, jobs });
        case 'network_invitations':
          return send({
            success: true,
            invitations: [
              {
                connection_id: 11,
                sender_id: 1,
                receiver_id: payload.userId,
                status: 'PENDING',
                other_name: 'Test Engineer',
                other_headline: 'Cloud Dev',
                other_avatar: 'avatar2.png',
                created_at: new Date().toISOString()
              }
            ]
          });
        case 'network_connections':
          return send({ success: true, connections: [] });
        case 'profile_update_location': {
          const u = users.find((x) => x.user_id === payload.userId) || users[0];
          u.location = payload.location;
          return send({ success: true });
        }
        case 'messages_send': {
          const u = users.find((x) => x.user_id === payload.userId) || users[0];
          messages.push({ message_id: nextMsgId++, sender_id: payload.userId, receiver_id: payload.receiverId, content: payload.content, image: '', msg_date: new Date().toISOString(), is_read: 0, sender_name: u.name, sender_avatar: u.avatar });
          return send({ success: true });
        }
        case 'messages_thread':
          return send({ success: true, messages, receiver: users[0] });
        case 'media_save':
          mediaMap.set(payload.id, payload);
          return send({ success: true, id: payload.id });
        case 'media_get':
          return send({ success: true, media: mediaMap.get(payload.id) || null });
        default:
          return send({ success: false, error: `Unhandled action ${action}` }, 400);
      }
    });
  });
}

(async () => {
  const realFetch = global.fetch;
  let lastEmailCode = null;
  global.fetch = async (url, opts) => {
    if (String(url).startsWith('https://api.brevo.com/')) {
      try {
        const payload = JSON.parse((opts && opts.body) || '{}');
        const match = String(payload.subject || '').match(/\b(\d{6})\b/);
        if (match) lastEmailCode = match[1];
      } catch (e) {}
      return new Response(JSON.stringify({ messageId: 'test-message-id' }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    return realFetch(url, opts);
  };

  const gatewayServer = createMockGateway();
  await new Promise((resolve) => gatewayServer.listen(0, '127.0.0.1', resolve));
  const gwPort = gatewayServer.address().port;

  const app = require('../backend/app');
  const appServer = http.createServer(app);
  await new Promise((resolve) => appServer.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${appServer.address().port}`;

  try {
    // Missing env -> 503
    delete process.env.SUPABASE_GATEWAY_URL;
    let res = await fetch(`${baseUrl}/api/health`);
    assert.strictEqual(res.status, 503);
    console.log('PASS /api/health returns 503 when Supabase env is absent');

    // Configured -> 200 Supabase PostgreSQL 17
    process.env.SUPABASE_GATEWAY_URL = `http://127.0.0.1:${gwPort}`;
    process.env.SUPABASE_ANON_KEY = 'test-anon-jwt';
    process.env.CAREERCONNECT_BRIDGE_KEY = 'test-bridge-key';
    process.env.BREVO_API_KEY = 'test-brevo-key';

    res = await fetch(`${baseUrl}/api/health`);
    assert.strictEqual(res.status, 200);
    let body = await res.json();
    assert.strictEqual(body.engine, 'Supabase PostgreSQL 17');
    console.log('PASS /api/health returns 200 Supabase PostgreSQL 17');

    // Demo account endpoint must be removed
    res = await fetch(`${baseUrl}/api/auth/demo`, { method: 'POST' });
    assert.strictEqual(res.status, 404);
    console.log('PASS POST /api/auth/demo is removed (404)');

    // Register OTP -> verify (creates account) -> duplicate guard -> login OTP
    const regParams = new URLSearchParams({ name: 'Test Engineer', email: 'testeng@example.com', password: 'Password@1', headline: 'Cloud Dev' });
    res = await fetch(`${baseUrl}/api/auth/register`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: regParams.toString() });
    assert.strictEqual(res.status, 200);
    body = await res.json();
    assert.strictEqual(body.requiresOtp, true);
    assert(body.challengeToken && lastEmailCode, 'Registration OTP challenge and emailed code must exist');
    res = await fetch(`${baseUrl}/api/auth/register/verify-otp`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ challengeToken: body.challengeToken, code: lastEmailCode }) });
    assert.strictEqual(res.status, 200);
    assert((res.headers.get('set-cookie') || '').includes('CC_SESSION='));
    res = await fetch(`${baseUrl}/api/auth/register`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: regParams.toString() });
    assert.strictEqual(res.status, 409);
    res = await fetch(`${baseUrl}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'testeng@example.com', password: 'wrong' }) });
    assert.strictEqual(res.status, 401);
    res = await fetch(`${baseUrl}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'testeng@example.com', password: 'Password@1' }) });
    assert.strictEqual(res.status, 200);
    body = await res.json();
    assert.strictEqual(body.requiresOtp, true);
    assert(body.challengeToken && lastEmailCode, 'Login OTP challenge and emailed code must exist');
    res = await fetch(`${baseUrl}/api/auth/verify-otp`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ challengeToken: body.challengeToken, code: lastEmailCode }) });
    assert.strictEqual(res.status, 200);
    const setCookie = res.headers.get('set-cookie') || '';
    assert(setCookie.includes('CC_SESSION=') && setCookie.includes('HttpOnly'));
    const cookieHeader = setCookie.split(';')[0];
    console.log('PASS register OTP, duplicate guard, login OTP, and session cookie checks');

    // Feed, comment @mention ID, share, INR jobs, messaging
    res = await fetch(`${baseUrl}/api/feed/create`, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookieHeader }, body: JSON.stringify({ content: 'Postgres feed post' }) });
    assert.strictEqual(res.status, 200);
    res = await fetch(`${baseUrl}/api/feed`, { headers: { Cookie: cookieHeader } });
    body = await res.json();
    const latestId = body.posts[0].postId;
    res = await fetch(`${baseUrl}/api/posts/comment`, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookieHeader }, body: JSON.stringify({ postId: latestId, commentText: 'Hello @Test Engineer' }) });
    const commentRes = await res.json();
    assert.strictEqual(commentRes.success, true);
    assert(typeof commentRes.comment.userId === 'number' && commentRes.comment.userId > 0);
    res = await fetch(`${baseUrl}/api/posts/share`, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookieHeader }, body: JSON.stringify({ postId: latestId }) });
    assert.strictEqual((await res.json()).success, true);
    res = await fetch(`${baseUrl}/api/jobs`, { headers: { Cookie: cookieHeader } });
    const jobsRes = await res.json();
    assert(jobsRes.jobs[0].salaryRange.includes('₹'));

    // Messaging works without requiring a location first
    res = await fetch(`${baseUrl}/api/messages/send`, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookieHeader }, body: JSON.stringify({ receiverId: 1, content: 'Hi via Supabase!' }) });
    assert.strictEqual((await res.json()).success, true);
    res = await fetch(`${baseUrl}/api/messages/thread?receiverId=1`, { headers: { Cookie: cookieHeader } });
    const threadRes = await res.json();
    const sentMessage = threadRes.messages.find((m) => m.content === 'Hi via Supabase!');
    assert(sentMessage && sentMessage.sentAt, 'message timestamps must include an ISO value for local-time rendering');

    res = await fetch(`${baseUrl}/api/notifications`, { headers: { Cookie: cookieHeader } });
    const notificationsRes = await res.json();
    assert.strictEqual(notificationsRes.success, true);
    assert(Array.isArray(notificationsRes.invitations) && notificationsRes.invitations.length > 0);
    assert.strictEqual(notificationsRes.invitations[0].connectionId, 11);
    console.log('PASS feed, @mention userId, share, INR jobs, location-free messaging, local timestamps, and notifications checks');
    console.log('ALL TESTS PASSED!');
  } finally {
    appServer.close();
    gatewayServer.close();
  }
})().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
