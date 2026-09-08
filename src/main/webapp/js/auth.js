/**
 * CareerConnect - Auth Handling & Demo Switcher
 */
document.addEventListener('DOMContentLoaded', () => {
  // 1. Handle Login Form
  const loginForm = document.getElementById('loginForm');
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
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Signing in...';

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
        if (data.success) {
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

  // 2. Handle Register Form
  const registerForm = document.getElementById('registerForm');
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
      const email = document.getElementById('regEmail').value.trim();
      const headline = document.getElementById('regHeadline').value.trim();
      const password = document.getElementById('regPassword').value;
      const btn = registerForm.querySelector('button[type="submit"]');

      if (!name || !email || !password) {
        App.toast('Please fill in all required fields.', 'error');
        return;
      }

      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Creating account...';

      try {
        const formData = new URLSearchParams();
        formData.append('name', name);
        formData.append('email', email);
        formData.append('headline', headline);
        formData.append('password', password);

        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: formData.toString()
        });

        const data = await res.json();
        if (data.success) {
          App.toast('Registration successful! Redirecting...', 'success');
          setTimeout(() => {
            window.location.href = data.redirect || 'feed.html';
          }, 600);
        } else {
          App.toast(data.error || 'Registration failed.', 'error');
          btn.disabled = false;
          btn.innerHTML = 'Agree & Join';
        }
      } catch (err) {
        App.toast('Network error during registration.', 'error');
        btn.disabled = false;
        btn.innerHTML = 'Agree & Join';
      }
    });
  }

  // 3. Quick Demo Login Chips
  document.querySelectorAll('.demo-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const email = chip.getAttribute('data-email');
      const pass = chip.getAttribute('data-pass');
      const emailInput = document.getElementById('loginEmail');
      const passInput = document.getElementById('loginPassword');
      if (emailInput && passInput) {
        emailInput.value = email;
        passInput.value = pass;
        const form = document.getElementById('loginForm');
        if (form) {
          form.dispatchEvent(new Event('submit'));
        }
      }
    });
  });
});
