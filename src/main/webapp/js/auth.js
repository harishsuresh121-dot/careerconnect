/**
 * CareerConnect - Auth Handling
 */
document.addEventListener('DOMContentLoaded', () => {
  // 1. Handle Login Form & 6-Digit Email OTP Verification
  const loginForm = document.getElementById('loginForm');
  const credentialsWrap = document.getElementById('loginCredentialsWrap');
  const otpVerifySection = document.getElementById('otpVerifySection');
  const otpVerifyForm = document.getElementById('otpVerifyForm');
  const otpCodeInput = document.getElementById('otpCodeInput');
  const otpSentSubtitle = document.getElementById('otpSentSubtitle');
  const resendOtpBtn = document.getElementById('resendOtpBtn');
  const backToLoginBtn = document.getElementById('backToLoginBtn');
  const authAlertBanner = document.getElementById('authAlertBanner');
  const forgotPasswordLink = document.getElementById('forgotPasswordLink');
  const forgotPasswordSection = document.getElementById('forgotPasswordSection');
  const forgotPasswordForm = document.getElementById('forgotPasswordForm');
  const forgotEmailInput = document.getElementById('forgotEmailInput');
  const sendResetLinkBtn = document.getElementById('sendResetLinkBtn');
  const backFromForgotBtn = document.getElementById('backFromForgotBtn');
  const resetPasswordSection = document.getElementById('resetPasswordSection');
  const resetPasswordForm = document.getElementById('resetPasswordForm');
  const resetNewPasswordInput = document.getElementById('resetNewPasswordInput');
  const resetConfirmPasswordInput = document.getElementById('resetConfirmPasswordInput');
  const saveResetPasswordBtn = document.getElementById('saveResetPasswordBtn');
  const backFromResetBtn = document.getElementById('backFromResetBtn');
  let pendingChallengeToken = '';
  let pendingResetToken = '';

  const showAuthBanner = (message, type = 'error') => {
    if (!authAlertBanner) return;
    authAlertBanner.textContent = message;
    authAlertBanner.className = `auth-alert-banner ${type}`;
  };

  const hideAllLoginSections = () => {
    if (credentialsWrap) credentialsWrap.classList.add('hidden');
    if (otpVerifySection) otpVerifySection.classList.add('hidden');
    if (forgotPasswordSection) forgotPasswordSection.classList.add('hidden');
    if (resetPasswordSection) resetPasswordSection.classList.add('hidden');
  };

  const showLoginCredentials = () => {
    hideAllLoginSections();
    if (credentialsWrap) credentialsWrap.classList.remove('hidden');
  };

  const showOtpStep = (data) => {
    pendingChallengeToken = data.challengeToken || '';
    if (otpSentSubtitle) {
      otpSentSubtitle.textContent = `Enter the 6-digit code sent to ${data.maskedEmail || 'your email'}.`;
    }
    hideAllLoginSections();
    if (otpVerifySection) otpVerifySection.classList.remove('hidden');
    if (otpCodeInput) {
      otpCodeInput.value = '';
      otpCodeInput.focus();
    }
  };

  const showForgotPasswordStep = () => {
    hideAllLoginSections();
    if (forgotPasswordSection) forgotPasswordSection.classList.remove('hidden');
    if (forgotEmailInput) {
      const typedEmail = document.getElementById('loginEmail');
      if (typedEmail && typedEmail.value.trim()) {
        forgotEmailInput.value = typedEmail.value.trim();
      }
      forgotEmailInput.focus();
    }
  };

  const showResetPasswordStep = (token) => {
    pendingResetToken = token || '';
    hideAllLoginSections();
    if (resetPasswordSection) resetPasswordSection.classList.remove('hidden');
    if (resetNewPasswordInput) {
      resetNewPasswordInput.value = '';
      resetNewPasswordInput.focus();
    }
    if (resetConfirmPasswordInput) resetConfirmPasswordInput.value = '';
  };

  if (otpCodeInput) {
    otpCodeInput.addEventListener('input', () => {
      otpCodeInput.value = otpCodeInput.value.replace(/\D/g, '').slice(0, 6);
    });
  }

  // Handle Google OAuth redirect or Password Reset link redirect
  const urlParams = new URLSearchParams(window.location.search);
  const oauthError = urlParams.get('oauthError');
  const urlOtpChallenge = urlParams.get('otpChallenge');
  const urlResetToken = urlParams.get('resetToken');
  if (oauthError) {
    showAuthBanner(oauthError, 'error');
    App.toast(oauthError, 'error');
    if (window.history && window.history.replaceState) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  } else if (urlOtpChallenge && otpVerifySection) {
    showOtpStep({
      challengeToken: urlOtpChallenge,
      maskedEmail: urlParams.get('maskedEmail') || 'your Google email',
      senderEmail: urlParams.get('senderEmail') || ''
    });
    App.toast('Google account verified! Enter the 6-digit code sent to your email.', 'success');
    if (window.history && window.history.replaceState) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  } else if (urlResetToken && resetPasswordSection) {
    showResetPasswordStep(urlResetToken);
    if (window.history && window.history.replaceState) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }

  if (forgotPasswordLink) {
    forgotPasswordLink.addEventListener('click', showForgotPasswordStep);
  }
  if (backFromForgotBtn) {
    backFromForgotBtn.addEventListener('click', showLoginCredentials);
  }
  if (backFromResetBtn) {
    backFromResetBtn.addEventListener('click', () => {
      pendingResetToken = '';
      showLoginCredentials();
    });
  }

  if (forgotPasswordForm) {
    forgotPasswordForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = forgotEmailInput ? forgotEmailInput.value.trim() : '';
      if (!email) {
        App.toast('Please enter your email address.', 'error');
        return;
      }

      if (sendResetLinkBtn) {
        sendResetLinkBtn.disabled = true;
        sendResetLinkBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Sending reset link...';
      }

      try {
        const res = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ email }).toString()
        });
        const data = await res.json();
        if (data.success) {
          App.toast(data.message || 'Password reset link sent!', 'success');
          showLoginCredentials();
          showAuthBanner(data.message || 'Password reset link sent to your email.', 'success');
        } else {
          App.toast(data.error || 'Could not send reset link.', 'error');
        }
      } catch (err) {
        App.toast('Network error sending password reset link.', 'error');
      } finally {
        if (sendResetLinkBtn) {
          sendResetLinkBtn.disabled = false;
          sendResetLinkBtn.textContent = 'Send Reset Link';
        }
      }
    });
  }

  if (resetPasswordForm) {
    resetPasswordForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const newPassword = resetNewPasswordInput ? resetNewPasswordInput.value : '';
      const confirmPassword = resetConfirmPasswordInput ? resetConfirmPasswordInput.value : '';

      if (newPassword.length < 6) {
        App.toast('Password must be at least 6 characters.', 'error');
        return;
      }
      if (newPassword !== confirmPassword) {
        App.toast('Passwords do not match.', 'error');
        return;
      }

      if (saveResetPasswordBtn) {
        saveResetPasswordBtn.disabled = true;
        saveResetPasswordBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Updating password...';
      }

      try {
        const res = await fetch('/api/auth/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            resetToken: pendingResetToken,
            newPassword
          }).toString()
        });
        const data = await res.json();
        if (data.success) {
          pendingResetToken = '';
          App.toast(data.message || 'Password updated!', 'success');
          showLoginCredentials();
          showAuthBanner(data.message || 'Password updated! You can now sign in.', 'success');
        } else {
          App.toast(data.error || 'Could not update password.', 'error');
        }
      } catch (err) {
        App.toast('Network error updating password.', 'error');
      } finally {
        if (saveResetPasswordBtn) {
          saveResetPasswordBtn.disabled = false;
          saveResetPasswordBtn.textContent = 'Update Password';
        }
      }
    });
  }

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('loginEmail').value.trim();
      const password = document.getElementById('loginPassword').value;
      const btn = loginForm.querySelector('button[type="submit"]');

      if (!email || !password) {
        App.toast('Please fill in both email and password.', 'error');
        return;
      }

      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Sending 6-digit code...';

      try {
        const formData = new URLSearchParams();
        formData.append('email', email);
        formData.append('password', password);

        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: formData.toString()
        });

        const data = await res.json();
        if (data.success && data.requiresOtp) {
          App.toast(data.message || '6-digit code sent to your email!', 'success');
          showOtpStep(data);
          btn.disabled = false;
          btn.innerHTML = 'Sign In';
        } else if (data.success) {
          App.toast('Login successful! Redirecting...', 'success');
          setTimeout(() => {
            window.location.href = data.redirect || 'feed.html';
          }, 600);
        } else {
          App.toast(data.error || 'Invalid credentials', 'error');
          btn.disabled = false;
          btn.innerHTML = 'Sign In';
        }
      } catch (err) {
        App.toast('Server connection failed.', 'error');
        btn.disabled = false;
        btn.innerHTML = 'Sign In';
      }
    });
  }

  if (otpVerifyForm) {
    otpVerifyForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const code = otpCodeInput ? otpCodeInput.value.replace(/\D/g, '').trim() : '';
      const verifyBtn = document.getElementById('verifyOtpBtn');

      if (!/^\d{6}$/.test(code)) {
        App.toast('Please enter the 6-digit numeric code sent to your email.', 'error');
        return;
      }

      verifyBtn.disabled = true;
      verifyBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Verifying...';

      try {
        const formData = new URLSearchParams();
        formData.append('challengeToken', pendingChallengeToken);
        formData.append('code', code);

        const res = await fetch('/api/auth/verify-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: formData.toString()
        });

        const data = await res.json();
        if (data.success) {
          App.toast('Verification successful! Redirecting...', 'success');
          setTimeout(() => {
            window.location.href = data.redirect || 'feed.html';
          }, 600);
        } else {
          App.toast(data.error || 'Invalid verification code.', 'error');
          verifyBtn.disabled = false;
          verifyBtn.innerHTML = 'Verify &amp; Sign In';
        }
      } catch (err) {
        App.toast('Network error verifying code.', 'error');
        verifyBtn.disabled = false;
        verifyBtn.innerHTML = 'Verify &amp; Sign In';
      }
    });
  }

  if (resendOtpBtn) {
    resendOtpBtn.addEventListener('click', async () => {
      if (!pendingChallengeToken) return;
      resendOtpBtn.disabled = true;
      resendOtpBtn.textContent = 'Sending...';
      try {
        const formData = new URLSearchParams();
        formData.append('challengeToken', pendingChallengeToken);
        const res = await fetch('/api/auth/resend-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: formData.toString()
        });
        const data = await res.json();
        if (data.success) {
          pendingChallengeToken = data.challengeToken || pendingChallengeToken;
          App.toast(data.message || 'A new 6-digit code has been sent.', 'success');
        } else {
          App.toast(data.error || 'Could not resend code.', 'error');
        }
      } catch (err) {
        App.toast('Network error resending code.', 'error');
      } finally {
        resendOtpBtn.disabled = false;
        resendOtpBtn.textContent = 'Resend 6-digit code';
      }
    });
  }

  if (backToLoginBtn) {
    backToLoginBtn.addEventListener('click', () => {
      pendingChallengeToken = '';
      if (otpVerifySection) otpVerifySection.classList.add('hidden');
      if (credentialsWrap) credentialsWrap.classList.remove('hidden');
      const emailInput = document.getElementById('loginEmail');
      if (emailInput) emailInput.focus();
    });
  }

  // 2. Handle Register Form & Inline 6-Digit Email OTP Box
  const registerForm = document.getElementById('registerForm');
  const regEmailInput = document.getElementById('regEmail');
  const sendRegOtpBtn = document.getElementById('sendRegOtpBtn');
  const regInlineOtpInput = document.getElementById('regInlineOtpInput');
  const regOtpInlineHint = document.getElementById('regOtpInlineHint');
  let pendingRegChallengeToken = '';
  let pendingRegEmail = '';

  if (regInlineOtpInput) {
    regInlineOtpInput.addEventListener('input', () => {
      regInlineOtpInput.value = regInlineOtpInput.value.replace(/\D/g, '').slice(0, 6);
    });
  }

  if (regEmailInput) {
    regEmailInput.addEventListener('input', () => {
      const current = regEmailInput.value.trim().toLowerCase();
      if (pendingRegEmail && current !== pendingRegEmail) {
        pendingRegChallengeToken = '';
        pendingRegEmail = '';
        if (sendRegOtpBtn) sendRegOtpBtn.textContent = 'Send OTP';
        if (regOtpInlineHint) {
          regOtpInlineHint.classList.remove('sent');
          regOtpInlineHint.classList.add('hidden');
          regOtpInlineHint.textContent = '';
        }
      }
    });
  }

  async function requestInlineRegistrationOtp() {
    const email = regEmailInput ? regEmailInput.value.trim() : '';
    const nameEl = document.getElementById('regName');
    const name = nameEl ? nameEl.value.trim() : '';

    if (!email) {
      App.toast('Please enter your email address first.', 'error');
      if (regEmailInput) regEmailInput.focus();
      return false;
    }

    if (sendRegOtpBtn) {
      sendRegOtpBtn.disabled = true;
      sendRegOtpBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
    }

    try {
      const formData = new URLSearchParams();
      formData.append('email', email);
      formData.append('name', name);

      const res = await fetch('/api/auth/register/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formData.toString()
      });
      const data = await res.json();
      if (data.success && data.challengeToken) {
        pendingRegChallengeToken = data.challengeToken;
        pendingRegEmail = email.toLowerCase();
        if (sendRegOtpBtn) sendRegOtpBtn.textContent = 'Resend OTP';
        if (regOtpInlineHint) {
          regOtpInlineHint.classList.remove('hidden');
          regOtpInlineHint.classList.add('sent');
          regOtpInlineHint.textContent = `6-digit code sent to ${data.maskedEmail || email}.`;
        }
        App.toast(data.message || '6-digit verification code sent to your email!', 'success');
        if (regInlineOtpInput) regInlineOtpInput.focus();
        return true;
      } else {
        App.toast(data.error || 'Could not send verification code.', 'error');
        return false;
      }
    } catch (err) {
      App.toast('Network error sending verification code.', 'error');
      return false;
    } finally {
      if (sendRegOtpBtn) {
        sendRegOtpBtn.disabled = false;
        if (sendRegOtpBtn.innerHTML.includes('fa-spinner')) {
          sendRegOtpBtn.textContent = pendingRegChallengeToken ? 'Resend OTP' : 'Send OTP';
        }
      }
    }
  }

  if (sendRegOtpBtn) {
    sendRegOtpBtn.addEventListener('click', () => {
      requestInlineRegistrationOtp();
    });
  }

  if (registerForm) {
    const passwordInput = document.getElementById('regPassword');
    const strengthFill = document.getElementById('strengthFill');

    if (passwordInput && strengthFill) {
      passwordInput.addEventListener('input', () => {
        const val = passwordInput.value;
        if (val.length === 0) {
          strengthFill.className = 'strength-fill';
        } else if (val.length < 6) {
          strengthFill.className = 'strength-fill strength-weak';
        } else if (val.length < 9 || !/[0-9]/.test(val) || !/[A-Z]/.test(val)) {
          strengthFill.className = 'strength-fill strength-medium';
        } else {
          strengthFill.className = 'strength-fill strength-strong';
        }
      });
    }

    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('regName').value.trim();
      const email = regEmailInput ? regEmailInput.value.trim() : '';
      const headline = document.getElementById('regHeadline').value.trim();
      const password = document.getElementById('regPassword').value;
      const code = regInlineOtpInput ? regInlineOtpInput.value.replace(/\D/g, '').trim() : '';
      const btn = registerForm.querySelector('button[type="submit"]');

      if (!name || !email || !password) {
        App.toast('Please fill in all required fields.', 'error');
        return;
      }

      if (!pendingRegChallengeToken || pendingRegEmail !== email.toLowerCase()) {
        await requestInlineRegistrationOtp();
        return;
      }

      if (!/^\d{6}$/.test(code)) {
        App.toast('Please enter the 6-digit OTP sent to your email.', 'error');
        if (regInlineOtpInput) regInlineOtpInput.focus();
        return;
      }

      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Verifying &amp; Creating account...';

      try {
        const formData = new URLSearchParams();
        formData.append('challengeToken', pendingRegChallengeToken);
        formData.append('code', code);
        formData.append('name', name);
        formData.append('headline', headline);
        formData.append('password', password);

        const res = await fetch('/api/auth/register/verify-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: formData.toString()
        });

        const data = await res.json();
        if (data.success) {
          App.toast('Email verified! Redirecting...', 'success');
          setTimeout(() => {
            window.location.href = data.redirect || 'feed.html';
          }, 600);
        } else {
          App.toast(data.error || 'Invalid verification code.', 'error');
          btn.disabled = false;
          btn.innerHTML = 'Agree &amp; Join';
        }
      } catch (err) {
        App.toast('Network error during registration.', 'error');
        btn.disabled = false;
        btn.innerHTML = 'Agree &amp; Join';
      }
    });
  }

});
