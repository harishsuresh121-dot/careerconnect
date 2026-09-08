const userLoginForm = document.getElementById("loginForm");

function validateUserLogin() {
  const username = userLoginForm.username.value.trim();
  const password = userLoginForm.password.value;

  if (!username || !password) {
    alert("Enter both username and password.");
    return false;
  }

  return true;
}

if (userLoginForm) {
  userLoginForm.addEventListener("submit", (event) => {
    if (!validateUserLogin()) {
      event.preventDefault();
    }
  });
}

function attachPasswordToggle(button) {
  button.addEventListener("click", () => {
    const row = button.closest(".password-row");
    if (!row) return;
    const passwordField = row.querySelector("input[type='password'], input[type='text']");
    if (!passwordField) return;

    if (passwordField.type === "password") {
      passwordField.type = "text";
      button.innerHTML = '<i class="fa-solid fa-eye-slash"></i>';
    } else {
      passwordField.type = "password";
      button.innerHTML = '<i class="fa-solid fa-eye"></i>';
    }
  });
}

document.querySelectorAll(".password-toggle").forEach(attachPasswordToggle);
