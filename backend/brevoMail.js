const DEFAULT_SENDER_EMAIL = 'harishsuresh121@gmail.com';
const DEFAULT_SENDER_NAME = 'CareerConnect';
const BREVO_SMTP_EMAIL_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';

function readEnv(name) {
  const val = process.env[name];
  if (typeof val !== 'string') return '';
  return val.trim().replace(/^['"]|['"]$/g, '');
}

function escapeHtml(val = '') {
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Send a 6-digit verification code via Brevo Transactional Email v3 API.
 */
async function sendOtpEmail(
  {
    toEmail,
    toName,
    code,
    expiresMinutes = 10,
    subject,
    heading = 'Verify your email',
    introText = 'use the 6-digit verification code below to continue:',
    footerNote = 'If you did not request this code, you can safely ignore this email.'
  },
  fetchImpl = fetch
) {
  const apiKey = readEnv('BREVO_API_KEY');
  const senderEmail = readEnv('BREVO_SENDER_EMAIL') || DEFAULT_SENDER_EMAIL;
  const senderName = readEnv('BREVO_SENDER_NAME') || DEFAULT_SENDER_NAME;

  if (!apiKey) {
    const err = new Error(
      `Brevo email service is not configured. Add BREVO_API_KEY to Vercel Environment Variables and verify ${senderEmail} in Brevo Senders.`
    );
    err.code = 'MISSING_BREVO_CONFIG';
    throw err;
  }

  const safeName = escapeHtml(toName || toEmail);
  const safeCode = escapeHtml(code);
  const safeSender = escapeHtml(senderEmail);
  const safeHeading = escapeHtml(heading);
  const safeIntro = escapeHtml(introText);
  const safeFooter = escapeHtml(footerNote);

  const payload = {
    sender: {
      name: senderName,
      email: senderEmail
    },
    to: [
      {
        name: toName || toEmail,
        email: toEmail
      }
    ],
    subject: subject || `${code} is your CareerConnect verification code`,
    htmlContent: `
      <div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e0e4ec;border-radius:12px;background:#ffffff;color:#191919;">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:18px;">
          <img src="https://careerconnect-networking.vercel.app/images/email-logo.png" alt="CareerConnect" width="36" height="36" style="border-radius:6px;object-fit:cover;display:block;" />
          <span style="font-size:18px;font-weight:700;color:#155e52;">CareerConnect</span>
        </div>
        <h2 style="margin:0 0 10px;font-size:20px;">${safeHeading}</h2>
        <p style="margin:0 0 18px;font-size:14px;color:#575757;line-height:1.5;">
          Hi ${safeName}, ${safeIntro}
        </p>
        <div style="background:#e8f3ee;border:1px dashed #155e52;border-radius:10px;padding:18px;text-align:center;margin:0 0 18px;">
          <span style="font-size:32px;font-weight:800;letter-spacing:8px;color:#0e473e;font-family:'Courier New',monospace;">${safeCode}</span>
        </div>
        <p style="margin:0 0 8px;font-size:13px;color:#575757;">
          This code expires in <strong>${Number(expiresMinutes)} minutes</strong>. Do not share it with anyone.
        </p>
        <p style="margin:0;font-size:12px;color:#737373;">
          Sent via Brevo from ${safeSender}. ${safeFooter}
        </p>
      </div>
    `
  };

  const res = await fetchImpl(BREVO_SMTP_EMAIL_ENDPOINT, {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'api-key': apiKey,
      'content-type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const errMsg = (data && (data.message || data.code)) || `Brevo email API failed (${res.status})`;
    const err = new Error(`Brevo delivery failed: ${errMsg}`);
    err.status = 502;
    throw err;
  }

  return {
    messageId: (data && data.messageId) || null,
    senderEmail
  };
}

/**
 * Send a 6-digit login verification code via Brevo.
 */
async function sendLoginOtpEmail({ toEmail, toName, code, expiresMinutes = 10 }, fetchImpl = fetch) {
  return sendOtpEmail(
    {
      toEmail,
      toName,
      code,
      expiresMinutes,
      subject: `${code} is your CareerConnect verification code`,
      heading: 'Verify your sign-in',
      introText: 'use the 6-digit verification code below to finish signing in to your CareerConnect account:',
      footerNote: 'If you did not try to sign in, you can safely ignore this email.'
    },
    fetchImpl
  );
}

/**
 * Send a 6-digit email verification code for new account registration via Brevo.
 */
async function sendRegistrationOtpEmail({ toEmail, toName, code, expiresMinutes = 10 }, fetchImpl = fetch) {
  return sendOtpEmail(
    {
      toEmail,
      toName,
      code,
      expiresMinutes,
      subject: `${code} is your CareerConnect registration code`,
      heading: 'Verify your email address',
      introText: 'use the 6-digit verification code below to verify your email and create your CareerConnect account:',
      footerNote: 'If you did not try to create a CareerConnect account, you can safely ignore this email.'
    },
    fetchImpl
  );
}

/**
 * Send a password reset link email via Brevo Transactional Email v3 API.
 */
async function sendPasswordResetEmail(
  { toEmail, toName, resetUrl, expiresMinutes = 15 },
  fetchImpl = fetch
) {
  const apiKey = readEnv('BREVO_API_KEY');
  const senderEmail = readEnv('BREVO_SENDER_EMAIL') || DEFAULT_SENDER_EMAIL;
  const senderName = readEnv('BREVO_SENDER_NAME') || DEFAULT_SENDER_NAME;

  if (!apiKey) {
    const err = new Error(
      `Brevo email service is not configured. Add BREVO_API_KEY to Vercel Environment Variables and verify ${senderEmail} in Brevo Senders.`
    );
    err.code = 'MISSING_BREVO_CONFIG';
    throw err;
  }

  const safeName = escapeHtml(toName || toEmail);
  const safeUrl = escapeHtml(resetUrl);
  const safeSender = escapeHtml(senderEmail);

  const payload = {
    sender: {
      name: senderName,
      email: senderEmail
    },
    to: [
      {
        name: toName || toEmail,
        email: toEmail
      }
    ],
    subject: 'Reset your CareerConnect password',
    htmlContent: `
      <div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e0e4ec;border-radius:12px;background:#ffffff;color:#191919;">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:18px;">
          <img src="https://careerconnect-networking.vercel.app/images/email-logo.png" alt="CareerConnect" width="36" height="36" style="border-radius:6px;object-fit:cover;display:block;" />
          <span style="font-size:18px;font-weight:700;color:#155e52;">CareerConnect</span>
        </div>
        <h2 style="margin:0 0 10px;font-size:20px;">Reset your password</h2>
        <p style="margin:0 0 18px;font-size:14px;color:#575757;line-height:1.5;">
          Hi ${safeName}, we received a request to reset your CareerConnect password. Click the button below to choose a new password:
        </p>
        <div style="text-align:center;margin:0 0 20px;">
          <a href="${safeUrl}" style="display:inline-block;background:#155e52;color:#ffffff;font-weight:700;font-size:14px;text-decoration:none;padding:12px 26px;border-radius:999px;">
            Reset Password
          </a>
        </div>
        <p style="margin:0 0 10px;font-size:12.5px;color:#575757;word-break:break-all;">
          Or copy and paste this link into your browser:<br />
          <a href="${safeUrl}" style="color:#155e52;">${safeUrl}</a>
        </p>
        <p style="margin:0 0 8px;font-size:13px;color:#575757;">
          This link expires in <strong>${Number(expiresMinutes)} minutes</strong> and can only be used once.
        </p>
        <p style="margin:0;font-size:12px;color:#737373;">
          Sent via Brevo from ${safeSender}. If you did not request a password reset, you can safely ignore this email.
        </p>
      </div>
    `
  };

  const res = await fetchImpl(BREVO_SMTP_EMAIL_ENDPOINT, {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'api-key': apiKey,
      'content-type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const errMsg = (data && (data.message || data.code)) || `Brevo email API failed (${res.status})`;
    const err = new Error(`Brevo delivery failed: ${errMsg}`);
    err.status = 502;
    throw err;
  }

  return {
    messageId: (data && data.messageId) || null,
    senderEmail
  };
}

module.exports = {
  DEFAULT_SENDER_EMAIL,
  BREVO_SMTP_EMAIL_ENDPOINT,
  sendLoginOtpEmail,
  sendRegistrationOtpEmail,
  sendPasswordResetEmail
};
