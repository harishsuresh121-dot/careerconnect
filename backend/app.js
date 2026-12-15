const crypto = require('crypto');
const express = require('express');
const { callDb, hashPassword, verifyPassword } = require('./supabaseDb');
const {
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
} = require('./session');
const {
  sendLoginOtpEmail,
  sendRegistrationOtpEmail,
  sendPasswordResetEmail,
  DEFAULT_SENDER_EMAIL
} = require('./brevoMail');
const {
  parseMultipart,
  isImageFilename,
  saveMediaToDb,
  formatShortDate,
  formatMessageTime,
  toIsoTimestamp,
  normalizeBannerImage,
  normalizeAvatarImage
} = require('./helpers');
const { serializeUserSummary } = require('./services/userService');
const { hydrateFeedRows } = require('./services/postService');

const app = express();

app.use(express.urlencoded({ extended: true, limit: '4mb' }));
app.use(express.json({ limit: '4mb' }));

/**
 * Wrap async route handlers so Supabase/validation errors always return JSON cleanly.
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Auth guard middleware for protected API endpoints.
 */
function requireAuth(req, res, next) {
  const userId = getUserIdFromRequest(req);
  if (!userId) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }
  req.userId = userId;
  next();
}

// ====================================================================
// HEALTH & MEDIA ROUTES
// ====================================================================
app.get(
  '/api/health',
  asyncHandler(async (req, res) => {
    await callDb('ping');
    res.json({ success: true, status: 'ok', engine: 'Supabase PostgreSQL 17' });
  })
);

async function serveDbMedia(req, res, mediaId) {
  if (!mediaId || !mediaId.startsWith('db_')) {
    return res.status(404).send('Media not found');
  }
  const { media } = await callDb('media_get', { id: mediaId });
  if (!media || !media.data_base64) {
    return res.status(404).send('Media not found');
  }
  const buf = Buffer.from(media.data_base64, 'base64');
  res.setHeader('Content-Type', media.content_type || 'application/octet-stream');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  return res.send(buf);
}

app.get(
  '/api/media',
  asyncHandler(async (req, res) => {
    const rawId = req.query.id ? String(req.query.id) : '';
    const mediaId = rawId.startsWith('db_') ? rawId : rawId ? `db_${rawId}` : '';
    if (!mediaId) return res.status(400).send('Missing media id');
    return serveDbMedia(req, res, mediaId);
  })
);

app.get(
  ['/images/:mediaId', '/files/:mediaId', '/chat_images/:mediaId'],
  asyncHandler(async (req, res, next) => {
    const mediaId = req.params.mediaId || '';
    if (!mediaId.startsWith('db_')) return next();
    return serveDbMedia(req, res, mediaId);
  })
);

// ====================================================================
// AUTHENTICATION APIs
// ====================================================================
async function issueAndEmailLoginOtp(userDoc) {
  const uid = Number(userDoc.user_id);
  const code = String(crypto.randomInt(100000, 1000000));
  const codeHash = hashOtpCode(code);
  const { otpId } = await callDb('otp_create', {
    userId: uid,
    email: userDoc.email,
    codeHash,
    expiresMinutes: 10
  });

  try {
    const mailResult = await sendLoginOtpEmail({
      toEmail: userDoc.email,
      toName: userDoc.name,
      code,
      expiresMinutes: 10
    });
    return {
      challengeToken: createOtpChallengeToken(otpId, uid, userDoc.email),
      maskedEmail: maskEmail(userDoc.email),
      senderEmail: (mailResult && mailResult.senderEmail) || DEFAULT_SENDER_EMAIL
    };
  } catch (err) {
    await callDb('otp_invalidate', { otpId }).catch(() => {});
    throw err;
  }
}

app.post(
  '/api/auth/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required.' });
    }

    const { user: userDoc } = await callDb('user_get_by_email', { email: email.trim().toLowerCase() });
    if (!userDoc || !verifyPassword(password, userDoc.password)) {
      return res.status(401).json({ success: false, error: 'Invalid email or password.' });
    }

    const { challengeToken, maskedEmail, senderEmail } = await issueAndEmailLoginOtp(userDoc);
    return res.json({
      success: true,
      requiresOtp: true,
      challengeToken,
      maskedEmail,
      senderEmail,
      expiresInSeconds: 600,
      message: `A 6-digit verification code has been sent to ${maskedEmail}.`
    });
  })
);

app.post(
  '/api/auth/verify-otp',
  asyncHandler(async (req, res) => {
    const challengeToken = String((req.body && req.body.challengeToken) || '').trim();
    const code = String((req.body && req.body.code) || '').trim();
    if (!challengeToken || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ success: false, error: 'Enter the valid 6-digit code from your email.' });
    }

    const challenge = verifyOtpChallengeToken(challengeToken);
    if (!challenge) {
      return res.status(401).json({
        success: false,
        error: 'Verification session expired. Please sign in again.'
      });
    }

    const result = await callDb('otp_verify', {
      otpId: challenge.otpId,
      userId: challenge.userId,
      codeHash: hashOtpCode(code)
    });

    if (!result || !result.verified) {
      const reason = result && result.reason;
      const errorMsg =
        reason === 'EXPIRED'
          ? 'This verification code has expired. Request a new code.'
          : reason === 'TOO_MANY_ATTEMPTS'
            ? 'Too many incorrect attempts. Request a new 6-digit code.'
            : 'Invalid 6-digit code. Please check your email and try again.';
      return res.status(401).json({ success: false, error: errorMsg, reason });
    }

    const verifiedUser = result.user || { user_id: challenge.userId, email: challenge.email };
    setSessionCookie(req, res, Number(verifiedUser.user_id || challenge.userId));
    return res.json({
      success: true,
      message: 'Email verification successful!',
      user: serializeUserSummary(verifiedUser),
      redirect: 'feed.html'
    });
  })
);

app.post(
  '/api/auth/resend-otp',
  asyncHandler(async (req, res) => {
    const challengeToken = String((req.body && req.body.challengeToken) || '').trim();
    const challenge = verifyOtpChallengeToken(challengeToken);
    if (!challenge) {
      return res.status(401).json({
        success: false,
        error: 'Verification session expired. Please sign in again.'
      });
    }

    const { users } = await callDb('user_get_map', { userIds: [challenge.userId] });
    const userDoc = users && users[0];
    if (!userDoc) {
      return res.status(404).json({ success: false, error: 'Account not found.' });
    }

    const nextOtp = await issueAndEmailLoginOtp(userDoc);
    return res.json({
      success: true,
      challengeToken: nextOtp.challengeToken,
      maskedEmail: nextOtp.maskedEmail,
      senderEmail: nextOtp.senderEmail,
      expiresInSeconds: 600,
      message: `A new 6-digit code was sent to ${nextOtp.maskedEmail}.`
    });
  })
);

async function issueAndEmailRegistrationOtp({ name, email, headline, passwordHash }) {
  const code = String(crypto.randomInt(100000, 1000000));
  const codeHash = hashOtpCode(code);
  const mailResult = await sendRegistrationOtpEmail({
    toEmail: email,
    toName: name,
    code,
    expiresMinutes: 10
  });
  return {
    challengeToken: createRegOtpChallengeToken({ name, email, headline, passwordHash, codeHash }),
    maskedEmail: maskEmail(email),
    senderEmail: (mailResult && mailResult.senderEmail) || DEFAULT_SENDER_EMAIL
  };
}

app.post(
  '/api/auth/register',
  asyncHandler(async (req, res) => {
    const { name, email, password, headline } = req.body || {};
    if (!name || !email || !password || !name.trim() || !email.trim() || !password.trim()) {
      return res.status(400).json({ success: false, error: 'Please fill in all required fields.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const { user: existingUser } = await callDb('user_get_by_email', { email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ success: false, error: 'An account with this email already exists.' });
    }

    const nextOtp = await issueAndEmailRegistrationOtp({
      name: name.trim(),
      email: normalizedEmail,
      headline: headline ? headline.trim() : '',
      passwordHash: hashPassword(password)
    });

    return res.json({
      success: true,
      requiresOtp: true,
      challengeToken: nextOtp.challengeToken,
      maskedEmail: nextOtp.maskedEmail,
      senderEmail: nextOtp.senderEmail,
      expiresInSeconds: 600,
      message: `A 6-digit verification code has been sent to ${nextOtp.maskedEmail}.`
    });
  })
);

app.post(
  '/api/auth/register/send-otp',
  asyncHandler(async (req, res) => {
    const { name, email } = req.body || {};
    if (!email || !String(email).trim()) {
      return res.status(400).json({ success: false, error: 'Please enter your email address first.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const { user: existingUser } = await callDb('user_get_by_email', { email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ success: false, error: 'An account with this email already exists.' });
    }

    const nextOtp = await issueAndEmailRegistrationOtp({
      name: name ? String(name).trim() : '',
      email: normalizedEmail,
      headline: '',
      passwordHash: ''
    });

    return res.json({
      success: true,
      challengeToken: nextOtp.challengeToken,
      maskedEmail: nextOtp.maskedEmail,
      senderEmail: nextOtp.senderEmail,
      expiresInSeconds: 600,
      message: `A 6-digit verification code has been sent to ${nextOtp.maskedEmail}.`
    });
  })
);

app.post(
  '/api/auth/register/verify-otp',
  asyncHandler(async (req, res) => {
    const challengeToken = String((req.body && req.body.challengeToken) || '').trim();
    const code = String((req.body && req.body.code) || '').trim();
    if (!challengeToken || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ success: false, error: 'Enter the valid 6-digit code from your email.' });
    }

    const challenge = verifyRegOtpChallengeToken(challengeToken);
    if (!challenge) {
      return res.status(401).json({
        success: false,
        error: 'Verification session expired. Please click Send OTP again.'
      });
    }

    if (!verifyOtpHash(code, challenge.codeHash)) {
      return res.status(401).json({
        success: false,
        error: 'Invalid 6-digit code. Please check your email and try again.'
      });
    }

    const finalName = String((req.body && req.body.name) || challenge.name || '').trim();
    const finalHeadline = String((req.body && req.body.headline) || challenge.headline || '').trim();
    const rawPassword = req.body && req.body.password ? String(req.body.password) : '';
    const finalPasswordHash = challenge.passwordHash || (rawPassword ? hashPassword(rawPassword) : '');

    if (!finalName || !finalPasswordHash) {
      return res.status(400).json({ success: false, error: 'Full name and password are required.' });
    }

    const { user: existingUser } = await callDb('user_get_by_email', { email: challenge.email });
    if (existingUser) {
      return res.status(409).json({ success: false, error: 'An account with this email already exists.' });
    }

    const { user } = await callDb('user_create', {
      name: finalName,
      email: challenge.email,
      passwordHash: finalPasswordHash,
      headline: finalHeadline
    });

    setSessionCookie(req, res, Number(user.user_id));
    return res.json({
      success: true,
      message: 'Email verified and account created!',
      user: serializeUserSummary(user),
      redirect: 'feed.html'
    });
  })
);

app.post(
  '/api/auth/register/resend-otp',
  asyncHandler(async (req, res) => {
    const challengeToken = String((req.body && req.body.challengeToken) || '').trim();
    const challenge = verifyRegOtpChallengeToken(challengeToken);
    if (!challenge) {
      return res.status(401).json({
        success: false,
        error: 'Verification session expired. Please register again.'
      });
    }

    const nextOtp = await issueAndEmailRegistrationOtp({
      name: challenge.name,
      email: challenge.email,
      headline: challenge.headline,
      passwordHash: challenge.passwordHash
    });

    return res.json({
      success: true,
      challengeToken: nextOtp.challengeToken,
      maskedEmail: nextOtp.maskedEmail,
      senderEmail: nextOtp.senderEmail,
      expiresInSeconds: 600,
      message: `A new 6-digit code was sent to ${nextOtp.maskedEmail}.`
    });
  })
);

function getGoogleOAuthConfig(req) {
  const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim().replace(/^['"]|['"]$/g, '');
  const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || '').trim().replace(/^['"]|['"]$/g, '');
  const host = (req.headers && (req.headers['x-forwarded-host'] || req.headers.host)) || 'careerconnect-networking.vercel.app';
  const proto =
    (req.headers && req.headers['x-forwarded-proto']) ||
    (String(host).startsWith('localhost') || String(host).startsWith('127.0.0.1') ? 'http' : 'https');
  return {
    clientId,
    clientSecret,
    redirectUri: `${proto}://${host}/api/auth/google/callback`
  };
}

app.get('/api/auth/google', (req, res) => {
  const { clientId, clientSecret, redirectUri } = getGoogleOAuthConfig(req);
  if (!clientId || !clientSecret) {
    return res.redirect(
      `/login.html?oauthError=${encodeURIComponent(
        'Google Sign-In is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to Vercel Environment Variables.'
      )}`
    );
  }
  const state = createGoogleStateToken();
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    prompt: 'select_account',
    state
  });
  return res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});

app.get(
  '/api/auth/google/callback',
  asyncHandler(async (req, res) => {
    try {
      const { error, code, state } = req.query || {};
      if (error) {
        return res.redirect(`/login.html?oauthError=${encodeURIComponent(`Google Sign-In cancelled (${error}).`)}`);
      }
      if (!code || !state || !verifyGoogleStateToken(String(state))) {
        return res.redirect(
          `/login.html?oauthError=${encodeURIComponent('Invalid or expired Google Sign-In session. Please try again.')}`
        );
      }

      const { clientId, clientSecret, redirectUri } = getGoogleOAuthConfig(req);
      if (!clientId || !clientSecret) {
        return res.redirect(
          `/login.html?oauthError=${encodeURIComponent('Google Sign-In is not configured on the server.')}`
        );
      }

      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code: String(code),
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code'
        }).toString()
      });
      const tokenData = await tokenRes.json().catch(() => null);
      if (!tokenRes.ok || !tokenData || !tokenData.access_token) {
        const detail =
          (tokenData && (tokenData.error_description || tokenData.error)) || `HTTP ${tokenRes.status}`;
        return res.redirect(
          `/login.html?oauthError=${encodeURIComponent(`Could not complete Google sign-in (${detail}). Please try again.`)}`
        );
      }

      const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` }
      });
      const profileData = await profileRes.json().catch(() => null);
      const email = profileData && profileData.email ? String(profileData.email).trim().toLowerCase() : '';
      const name =
        profileData && profileData.name
          ? String(profileData.name).trim()
          : email
            ? email.split('@')[0]
            : 'CareerConnect Member';

      if (!profileRes.ok || !email || profileData.email_verified !== true) {
        return res.redirect(
          `/login.html?oauthError=${encodeURIComponent('Google account did not provide a verified email address.')}`
        );
      }

      let { user: userDoc } = await callDb('user_get_by_email', { email });
      if (!userDoc) {
        const created = await callDb('user_create', {
          name,
          email,
          passwordHash: hashPassword(crypto.randomBytes(24).toString('hex')),
          headline: 'CareerConnect Member'
        });
        userDoc = created && created.user;
      }

      const otpInfo = await issueAndEmailLoginOtp(userDoc);
      const params = new URLSearchParams({
        otpChallenge: otpInfo.challengeToken,
        maskedEmail: otpInfo.maskedEmail,
        senderEmail: otpInfo.senderEmail,
        provider: 'google'
      });
      return res.redirect(`/login.html?${params.toString()}`);
    } catch (err) {
      const msg = (err && err.message) || 'Google Sign-In failed while sending verification code.';
      return res.redirect(`/login.html?oauthError=${encodeURIComponent(msg)}`);
    }
  })
);

app.post(
  '/api/auth/forgot-password',
  asyncHandler(async (req, res) => {
    const email = ((req.body && req.body.email) || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
    }

    const { user: userDoc } = await callDb('user_get_by_email', { email });
    const senderEmail = (process.env.BREVO_SENDER_EMAIL || DEFAULT_SENDER_EMAIL).trim();
    if (!userDoc) {
      return res.json({
        success: true,
        senderEmail,
        message: `If an account exists for ${maskEmail(email)}, a password reset link has been sent.`
      });
    }

    const host =
      (req.headers && (req.headers['x-forwarded-host'] || req.headers.host)) ||
      'careerconnect-networking.vercel.app';
    const proto =
      (req.headers && req.headers['x-forwarded-proto']) ||
      (String(host).startsWith('localhost') || String(host).startsWith('127.0.0.1') ? 'http' : 'https');

    const resetToken = createPasswordResetToken(userDoc.user_id, userDoc.email, userDoc.password);
    const resetUrl = `${proto}://${host}/login.html?resetToken=${encodeURIComponent(resetToken)}`;

    const mail = await sendPasswordResetEmail({
      toEmail: userDoc.email,
      toName: userDoc.name,
      resetUrl,
      expiresMinutes: 15
    });

    return res.json({
      success: true,
      senderEmail: mail.senderEmail,
      message: `Password reset link sent to ${maskEmail(userDoc.email)}.`
    });
  })
);

app.post(
  '/api/auth/reset-password',
  asyncHandler(async (req, res) => {
    const resetToken = String((req.body && req.body.resetToken) || '').trim();
    const newPassword = String((req.body && req.body.newPassword) || '');

    if (!resetToken) {
      return res.status(400).json({ success: false, error: 'Missing password reset token.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, error: 'New password must be at least 6 characters.' });
    }

    const parsed = verifyPasswordResetToken(resetToken);
    if (!parsed) {
      return res.status(401).json({
        success: false,
        error: 'This password reset link is invalid or has expired. Please request a new one.'
      });
    }

    const { user: userDoc } = await callDb('user_get_by_email', { email: parsed.email });
    if (!userDoc || Number(userDoc.user_id) !== Number(parsed.userId)) {
      return res.status(401).json({ success: false, error: 'Account not found for this reset link.' });
    }

    const currentFp = crypto
      .createHash('sha256')
      .update(String(userDoc.password || ''))
      .digest('hex')
      .slice(0, 16);
    if (currentFp !== parsed.fp) {
      return res.status(401).json({
        success: false,
        error: 'This password reset link has already been used. Please request a new one.'
      });
    }

    const passwordHash = hashPassword(newPassword);
    await callDb('user_update_password', {
      userId: Number(userDoc.user_id),
      passwordHash
    });

    return res.json({
      success: true,
      message: 'Your password has been updated! You can now sign in.'
    });
  })
);

app.all('/api/auth/logout', (req, res) => {
  clearSessionCookie(res);
  res.json({ success: true, message: 'Logged out' });
});

app.get(
  '/api/auth/current-user',
  asyncHandler(async (req, res) => {
    const userId = getUserIdFromRequest(req);
    if (!userId) {
      return res.status(401).json({ success: false, error: 'Unauthorized' });
    }

    const { users } = await callDb('user_get_map', { userIds: [userId] });
    const u = users && users[0];
    if (!u) {
      return res.status(401).json({ success: false, error: 'Unauthorized' });
    }

    return res.json({ success: true, user: serializeUserSummary(u) });
  })
);

// ====================================================================
// FEED & POSTS APIs
// ====================================================================
app.get(
  '/api/feed',
  requireAuth,
  asyncHandler(async (req, res) => {
    const targetUserId = req.query.userId ? Number(req.query.userId) : null;
    const { posts, comments } = await callDb('feed_get', {
      currentUserId: req.userId,
      filterUserId: targetUserId
    });
    return res.json({ success: true, posts: hydrateFeedRows(posts, comments) });
  })
);

app.post(
  '/api/feed/create',
  requireAuth,
  asyncHandler(async (req, res) => {
    const contentType = req.headers['content-type'] || '';
    let content = '';
    let image = '';
    let fileUrl = '';

    if (contentType.includes('multipart/form-data')) {
      const { fields, files } = await parseMultipart(req);
      content = fields.content || '';
      const uploaded = files.file || files.image || Object.values(files)[0];
      if (uploaded) {
        const mediaId = await saveMediaToDb(callDb, uploaded);
        if (isImageFilename(uploaded.filename)) {
          image = mediaId;
        } else {
          fileUrl = mediaId;
        }
      }
    } else {
      content = (req.body && req.body.content) || '';
      image = (req.body && req.body.image) || '';
      fileUrl = (req.body && req.body.fileUrl) || '';
    }

    if (!content.trim()) {
      return res.status(400).json({ success: false, error: 'Post content cannot be empty' });
    }

    await callDb('post_create', {
      userId: req.userId,
      content: content.trim(),
      image,
      fileUrl
    });

    return res.json({ success: true, message: 'Post published!' });
  })
);

app.post(
  '/api/posts/like',
  requireAuth,
  asyncHandler(async (req, res) => {
    const postId = Number(req.body && req.body.postId);
    if (!postId) return res.status(400).json({ success: false, error: 'Invalid postId' });
    const { liked } = await callDb('post_toggle_like', { postId, userId: req.userId });
    return res.json({ success: true, liked: Boolean(liked) });
  })
);

app.post(
  '/api/posts/comment',
  requireAuth,
  asyncHandler(async (req, res) => {
    const postId = Number(req.body && req.body.postId);
    const commentText = (req.body && req.body.commentText ? String(req.body.commentText) : '').trim();
    if (!postId || !commentText) {
      return res.status(400).json({ success: false, error: 'Post ID and comment text are required' });
    }

    const { comment, author } = await callDb('post_add_comment', {
      postId,
      userId: req.userId,
      commentText
    });

    return res.json({
      success: true,
      message: 'Comment added',
      comment: {
        commentId: Number(comment.comment_id),
        postId: Number(comment.post_id),
        userId: Number(comment.user_id),
        authorName: (author && author.name) || 'Member',
        authorHeadline: (author && author.headline) || 'Professional',
        authorAvatar: normalizeAvatarImage((author && author.avatar) || ''),
        commentText: comment.comment_text,
        formattedDate: 'Just now'
      }
    });
  })
);

app.post(
  '/api/posts/share',
  requireAuth,
  asyncHandler(async (req, res) => {
    const originalPostId = Number(req.body && req.body.postId);
    const commentary = (req.body && req.body.commentary ? String(req.body.commentary) : '').trim();
    if (!originalPostId) {
      return res.status(400).json({ success: false, error: 'Invalid postId' });
    }

    await callDb('post_share', {
      userId: req.userId,
      postId: originalPostId,
      commentary
    });

    return res.json({ success: true, message: 'Post shared to your feed successfully!' });
  })
);

app.all(
  ['/DeletePostServlet', '/api/posts/delete'],
  requireAuth,
  asyncHandler(async (req, res) => {
    const postId = Number(req.query.postId || (req.body && req.body.postId));
    if (!postId) return res.status(400).json({ success: false, error: 'Invalid postId' });

    const data = await callDb('post_delete', { postId, userId: req.userId });
    if (data.success) {
      return res.json({ success: true, message: 'Post deleted' });
    }
    return res.status(403).json({ success: false, error: 'Post not found or forbidden' });
  })
);

// ====================================================================
// PROFILE & SKILLS APIs
// ====================================================================
app.get(
  '/api/profile',
  requireAuth,
  asyncHandler(async (req, res) => {
    const targetId = req.query.userId ? Number(req.query.userId) : req.userId;
    const { profile } = await callDb('profile_get_full', { targetUserId: targetId });
    if (!profile) {
      return res.status(404).json({ success: false, error: 'Profile not found' });
    }
    const avatar = normalizeAvatarImage(profile.image || profile.avatar || '');
    const banner = normalizeBannerImage(profile.bannerImage || profile.banner_image || '');
    const safeProfile = {
      ...profile,
      image: avatar,
      avatar,
      bannerImage: banner,
      banner_image: banner
    };
    return res.json({ success: true, profile: safeProfile, isSelf: targetId === req.userId });
  })
);

app.post(
  '/api/profile/update',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { name, headline, bio, location, company, education, phone, website } = req.body || {};
    await callDb('profile_update', {
      userId: req.userId,
      name,
      headline,
      bio,
      location,
      company,
      education,
      phone,
      website
    });
    return res.json({ success: true, message: 'Profile updated' });
  })
);

app.post(
  '/api/profile/location',
  requireAuth,
  asyncHandler(async (req, res) => {
    const location = (req.body && req.body.location ? String(req.body.location) : '').trim();
    if (!location) {
      return res.status(400).json({ success: false, error: 'Location is required' });
    }
    await callDb('profile_update_location', { userId: req.userId, location });
    return res.json({ success: true, message: 'Location updated successfully' });
  })
);

app.post(
  '/api/profile/avatar',
  requireAuth,
  asyncHandler(async (req, res) => {
    const contentType = req.headers['content-type'] || '';
    if (!contentType.includes('multipart/form-data')) {
      return res.status(400).json({ success: false, error: 'Multipart photo upload required' });
    }

    const { files } = await parseMultipart(req);
    const photo = files.photo || Object.values(files)[0];
    if (!photo) {
      return res.status(400).json({ success: false, error: 'No image uploaded (or exceeds 4 MB)' });
    }

    const mediaId = await saveMediaToDb(callDb, photo);
    await callDb('profile_update_avatar', { userId: req.userId, mediaId });
    return res.json({ success: true, imageUrl: `images/${mediaId}` });
  })
);

app.post(
  '/api/profile/banner',
  requireAuth,
  asyncHandler(async (req, res) => {
    const contentType = req.headers['content-type'] || '';
    if (!contentType.includes('multipart/form-data')) {
      return res.status(400).json({ success: false, error: 'Multipart banner upload required' });
    }

    const { files } = await parseMultipart(req);
    const banner = files.banner || files.photo || Object.values(files)[0];
    if (!banner) {
      return res.status(400).json({ success: false, error: 'No image uploaded (or exceeds 4 MB)' });
    }

    const mediaId = await saveMediaToDb(callDb, banner);
    await callDb('profile_update_banner', { userId: req.userId, mediaId });
    return res.json({ success: true, imageUrl: `images/${mediaId}` });
  })
);

app.post(
  '/api/skills/add',
  requireAuth,
  asyncHandler(async (req, res) => {
    const rawSkill = (req.body && (req.body.skill || req.body.skillName)) || '';
    const cleanSkill = rawSkill.trim();
    if (!cleanSkill) {
      return res.status(400).json({ success: false, error: 'Skill name is required' });
    }
    await callDb('skill_add', { userId: req.userId, skillName: cleanSkill });
    return res.json({ success: true, message: 'Skill added' });
  })
);

app.post(
  '/api/skills/delete',
  requireAuth,
  asyncHandler(async (req, res) => {
    const skillId = Number(req.body && req.body.skillId);
    const data = await callDb('skill_delete', { userId: req.userId, skillId });
    return res.json(data.success ? { success: true, message: 'Skill deleted' } : { success: false, error: 'Failed' });
  })
);

// ====================================================================
// NETWORK & CONNECTIONS APIs
// ====================================================================
app.get(
  '/api/network/recommendations',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { users } = await callDb('network_recommendations', { userId: req.userId });
    return res.json({ success: true, recommendations: (users || []).map(serializeUserSummary) });
  })
);

app.get(
  '/api/network/invitations',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { invitations } = await callDb('network_invitations', { userId: req.userId });
    const list = (invitations || []).map((c) => ({
      connectionId: Number(c.connection_id),
      senderId: Number(c.sender_id),
      receiverId: Number(c.receiver_id),
      status: c.status,
      otherUserId: Number(c.sender_id),
      otherUserName: c.other_name || '',
      otherUserHeadline: c.other_headline || '',
      otherUserAvatar: normalizeAvatarImage(c.other_avatar || '')
    }));
    return res.json({ success: true, invitations: list });
  })
);

app.get(
  '/api/network/connections',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { connections } = await callDb('network_connections', { userId: req.userId });
    const list = (connections || []).map((c) => ({
      connectionId: Number(c.connection_id),
      senderId: Number(c.sender_id),
      receiverId: Number(c.receiver_id),
      status: c.status,
      otherUserId: Number(c.other_user_id),
      otherUserName: c.other_name || '',
      otherUserHeadline: c.other_headline || '',
      otherUserAvatar: normalizeAvatarImage(c.other_avatar || '')
    }));
    return res.json({ success: true, connections: list });
  })
);

app.get(
  '/api/network/status',
  requireAuth,
  asyncHandler(async (req, res) => {
    const targetId = Number(req.query.userId);
    const { status } = await callDb('network_status', { userId: req.userId, targetId });
    return res.json({ success: true, status: status || 'NONE' });
  })
);

app.post(
  '/api/network/connect',
  requireAuth,
  asyncHandler(async (req, res) => {
    const targetId = Number(req.body && req.body.userId);
    if (!targetId || targetId === req.userId) {
      return res.status(400).json({ success: false, error: 'Invalid target user' });
    }
    const { existed } = await callDb('network_connect', { userId: req.userId, targetId });
    return res.json({ success: true, message: existed ? 'Request already exists' : 'Request sent' });
  })
);

app.post(
  '/api/network/accept',
  requireAuth,
  asyncHandler(async (req, res) => {
    const connectionId = Number(req.body && req.body.connectionId);
    const data = await callDb('network_accept', { connectionId, userId: req.userId });
    return res.json(data.success ? { success: true, message: 'Accepted' } : { success: false, error: 'Failed' });
  })
);

app.post(
  '/api/network/reject',
  requireAuth,
  asyncHandler(async (req, res) => {
    const connectionId = Number(req.body && req.body.connectionId);
    const data = await callDb('network_reject', { connectionId, userId: req.userId });
    return res.json(data.success ? { success: true, message: 'Removed' } : { success: false, error: 'Failed' });
  })
);

// ====================================================================
// NOTIFICATIONS (connection requests + recent incoming messages)
// ====================================================================
app.get(
  '/api/notifications',
  requireAuth,
  asyncHandler(async (req, res) => {
    const [invitationData, connectionData] = await Promise.all([
      callDb('network_invitations', { userId: req.userId }).catch(() => null),
      callDb('network_connections', { userId: req.userId }).catch(() => null)
    ]);

    const invitations = ((invitationData && invitationData.invitations) || []).map((c) => ({
      connectionId: Number(c.connection_id),
      userId: Number(c.sender_id),
      name: c.other_name || 'A professional',
      headline: c.other_headline || '',
      avatar: normalizeAvatarImage(c.other_avatar || ''),
      sentAt: toIsoTimestamp(c.created_at || c.request_date || c.connection_date || '')
    }));

    const connections = (connectionData && connectionData.connections) || [];
    const threadResults = await Promise.allSettled(
      connections.slice(0, 12).map((c) =>
        callDb('messages_thread', { userId: req.userId, otherId: Number(c.other_user_id) })
      )
    );

    const messages = [];
    threadResults.forEach((result, index) => {
      if (result.status !== 'fulfilled') return;
      const rows = (result.value.messages || [])
        .slice()
        .sort((a, b) => new Date(a.msg_date || 0).getTime() - new Date(b.msg_date || 0).getTime());
      if (!rows.length) return;
      const connection = connections[index];
      const otherId = Number(connection.other_user_id);
      const last = rows[rows.length - 1];
      if (Number(last.sender_id) !== otherId) return;

      const sentAt = toIsoTimestamp(last.msg_date);
      if (sentAt && Date.now() - new Date(sentAt).getTime() > 7 * 24 * 60 * 60 * 1000) return;

      const unreadCount = rows.filter(
        (m) => Number(m.receiver_id) === req.userId && Number(m.is_read || 0) === 0
      ).length;
      const preview = String(last.content || '').trim().slice(0, 90) || (last.image ? 'Sent you a photo' : 'New message');

      messages.push({
        userId: otherId,
        name: connection.other_name || last.sender_name || 'A connection',
        headline: connection.other_headline || '',
        avatar: normalizeAvatarImage(connection.other_avatar || last.sender_avatar || ''),
        preview,
        sentAt,
        unreadCount
      });
    });

    messages.sort((a, b) => new Date(b.sentAt || 0).getTime() - new Date(a.sentAt || 0).getTime());
    const recentMessages = messages.slice(0, 8);
    const unreadCount =
      invitations.length + recentMessages.reduce((total, item) => total + item.unreadCount, 0);

    return res.json({
      success: true,
      unreadCount,
      invitations,
      messages: recentMessages
    });
  })
);

// ====================================================================
// DIRECT MESSAGING APIs
// ====================================================================
app.get(
  '/api/messages/thread',
  requireAuth,
  asyncHandler(async (req, res) => {
    const otherId = Number(req.query.receiverId);
    if (!otherId) return res.status(400).json({ success: false, error: 'receiverId is required' });

    const { messages: rows, receiver } = await callDb('messages_thread', {
      userId: req.userId,
      otherId
    });

    const messages = (rows || []).map((m) => ({
      messageId: Number(m.message_id),
      senderId: Number(m.sender_id),
      receiverId: Number(m.receiver_id),
      senderName: m.sender_name || '',
      senderAvatar: normalizeAvatarImage(m.sender_avatar || ''),
      content: m.content || '',
      image: m.image || '',
      sentAt: toIsoTimestamp(m.msg_date),
      formattedTime: formatMessageTime(m.msg_date),
      isRead: Number(m.is_read || 0)
    }));

    return res.json({ success: true, receiver: serializeUserSummary(receiver), messages });
  })
);

app.post(
  '/api/messages/send',
  requireAuth,
  asyncHandler(async (req, res) => {
    const contentType = req.headers['content-type'] || '';
    let receiverId = 0;
    let content = '';
    let image = '';

    if (contentType.includes('multipart/form-data')) {
      const { fields, files } = await parseMultipart(req);
      receiverId = Number(fields.receiverId);
      content = fields.content || '';
      const photo = files.photo || Object.values(files)[0];
      if (photo) {
        image = await saveMediaToDb(callDb, photo);
      }
    } else {
      receiverId = Number(req.body && req.body.receiverId);
      content = (req.body && req.body.content) || '';
      image = (req.body && req.body.photo) || '';
    }

    if (!receiverId || receiverId <= 0) {
      return res.status(400).json({ success: false, error: 'Receiver is required' });
    }

    await callDb('messages_send', { userId: req.userId, receiverId, content, image });
    return res.json({ success: true, message: 'Message sent' });
  })
);

// ====================================================================
// JOBS APIs
// ====================================================================
const ALLOWED_APPLICATION_STATUSES = [
  'Under Review',
  'Interview Scheduled',
  'Offer Received',
  'Rejected',
  'Withdrawn'
];

app.get(
  '/api/jobs',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { jobs: rows } = await callDb('jobs_list', { userId: req.userId });
    const jobs = (rows || []).map((j) => ({
      jobId: Number(j.job_id),
      posterId: Number(j.poster_id),
      posterName: j.poster_name || 'Recruiter',
      title: j.title || '',
      company: j.company || '',
      location: j.location || '',
      jobType: j.job_type || 'Full-time',
      salaryRange: j.salary_range || '',
      description: j.description || '',
      formattedDate: formatShortDate(j.posted_date),
      applied: Boolean(j.applied),
      appId: j.app_id ? Number(j.app_id) : null,
      applicationStatus: j.application_status || ''
    }));
    return res.json({ success: true, jobs });
  })
);

app.get(
  '/api/jobs/applications',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { applications: rows } = await callDb('jobs_applications', { userId: req.userId });
    const applications = (rows || []).map((a) => ({
      appId: Number(a.app_id),
      jobId: Number(a.job_id),
      title: a.title || '',
      company: a.company || '',
      location: a.location || '',
      jobType: a.job_type || 'Full-time',
      salaryRange: a.salary_range || '',
      resumeNote: a.resume_note || '',
      status: a.status || 'Under Review',
      appliedDate: a.applied_date,
      formattedDate: formatShortDate(a.applied_date)
    }));
    const stats = applications.reduce(
      (acc, appItem) => {
        acc.total += 1;
        if (appItem.status === 'Under Review') acc.underReview += 1;
        else if (appItem.status === 'Interview Scheduled') acc.interview += 1;
        else if (appItem.status === 'Offer Received') acc.offer += 1;
        return acc;
      },
      { total: 0, underReview: 0, interview: 0, offer: 0 }
    );
    return res.json({ success: true, applications, stats });
  })
);

app.post(
  '/api/jobs/create',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { title, company, location, jobType, salaryRange, description } = req.body || {};
    if (!title || !company || !location || !description) {
      return res.status(400).json({ success: false, error: 'Please fill in all required job fields' });
    }

    await callDb('jobs_create', {
      userId: req.userId,
      title,
      company,
      location,
      jobType,
      salaryRange,
      description
    });

    return res.json({ success: true, message: 'Job posted' });
  })
);

app.post(
  '/api/jobs/apply',
  requireAuth,
  asyncHandler(async (req, res) => {
    const jobId = Number(req.body && req.body.jobId);
    const note = (req.body && req.body.note) || 'Applied via CareerConnect Easy Apply';
    if (!jobId) return res.status(400).json({ success: false, error: 'Invalid jobId' });

    const { alreadyApplied } = await callDb('jobs_apply', { userId: req.userId, jobId, note });
    return res.json({ success: true, message: alreadyApplied ? 'Already applied' : 'Applied' });
  })
);

app.post(
  '/api/jobs/application-status',
  requireAuth,
  asyncHandler(async (req, res) => {
    const appId = Number(req.body && req.body.appId);
    const status = String((req.body && req.body.status) || '').trim();
    if (!appId) return res.status(400).json({ success: false, error: 'Invalid appId' });
    if (!ALLOWED_APPLICATION_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, error: 'Invalid application status' });
    }

    const result = await callDb('jobs_application_status', { userId: req.userId, appId, status });
    if (!result || !result.application) {
      return res.status(404).json({ success: false, error: 'Application not found' });
    }
    return res.json({ success: true, application: result.application });
  })
);

app.post(
  '/api/jobs/withdraw',
  requireAuth,
  asyncHandler(async (req, res) => {
    const appId = Number(req.body && req.body.appId);
    if (!appId) return res.status(400).json({ success: false, error: 'Invalid appId' });

    await callDb('jobs_application_withdraw', { userId: req.userId, appId });
    return res.json({ success: true, message: 'Application withdrawn' });
  })
);

// ====================================================================
// SEARCH & USER DIRECTORY APIs (For Global Search & @Mentions)
// ====================================================================
app.get(
  '/api/search',
  requireAuth,
  asyncHandler(async (req, res) => {
    const q = (req.query.q ? String(req.query.q) : '').trim();
    const { users } = await callDb('search_users', { userId: req.userId, q });
    return res.json({ success: true, query: q, users: (users || []).map(serializeUserSummary) });
  })
);

app.get(
  '/api/users/directory',
  requireAuth,
  asyncHandler(async (req, res) => {
    const q = (req.query.q ? String(req.query.q) : '').trim();
    const { users } = await callDb('users_directory', { q });
    return res.json({ success: true, users: (users || []).map(serializeUserSummary) });
  })
);

// Global JSON error handler
app.use((err, req, res, next) => {
  console.error('[API Error]', err);
  const status =
    err.code === 'MISSING_SUPABASE_CONFIG' || err.code === 'MISSING_BREVO_CONFIG' ? 503 : err.status || 500;
  res.status(status).json({
    success: false,
    error: err.message || 'Internal server error'
  });
});

module.exports = app;
