const form = document.getElementById("registerForm");
const passwordInput = document.getElementById("password");
const confirmPasswordInput = document.getElementById("confirmPassword");
const strengthDisplay = document.getElementById("passwordStrength");
const toggleButtons = document.querySelectorAll(".password-toggle");

function evaluatePassword(password) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
}

function renderStrength(score) {
  if (!score) return "Start typing...";
  if (score <= 2) return "Weak";
  if (score === 3) return "Fair";
  if (score === 4) return "Good";
  return "Strong";
}

function validateForm() {
  const fullname = form.fullname.value.trim();
  const username = form.username.value.trim();
  const email = form.email.value.trim();
  const phone = form.phone.value.trim();
  const password = passwordInput.value;
  const confirmPassword = confirmPasswordInput.value;

  if (!fullname || !username || !email || !phone || !password || !confirmPassword) {
    alert("Please fill in all fields.");
    return false;
  }

  if (!email.includes("@")) {
    alert("Please enter a valid email address.");
    return false;
  }

  if (password !== confirmPassword) {
    alert("Passwords do not match.");
    return false;
  }

  if (password.length < 8) {
    alert("Password must be at least 8 characters.");
    return false;
  }

  return true;
}

passwordInput.addEventListener("input", () => {
  const score = evaluatePassword(passwordInput.value);
  strengthDisplay.innerHTML = `Password strength: <strong>${renderStrength(score)}</strong>`;
});

confirmPasswordInput.addEventListener("input", () => {
  if (!confirmPasswordInput.value) {
    strengthDisplay.innerHTML = "Password strength: <strong>Start typing...</strong>";
    return;
  }

  const score = evaluatePassword(passwordInput.value);
  strengthDisplay.innerHTML = `Password strength: <strong>${renderStrength(score)}</strong>`;
});

form.addEventListener("submit", (event) => {
  if (!validateForm()) {
    event.preventDefault();
  }
});

toggleButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const input = button.previousElementSibling;
    if (input.type === "password") {
      input.type = "text";
      button.innerHTML = '<i class="fa-solid fa-eye-slash"></i>';
    } else {
      input.type = "password";
      button.innerHTML = '<i class="fa-solid fa-eye"></i>';
    }
  });
});
