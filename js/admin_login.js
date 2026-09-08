const adminLoginForm = document.getElementById("adminLoginForm");

function validateAdminLogin() {
  const username = adminLoginForm.adminUsername.value.trim();
  const password = adminLoginForm.adminPassword.value;

  if (!username || !password) {
    alert("Enter admin username and password.");
    return false;
  }

  return true;
}

if (adminLoginForm) {
  adminLoginForm.addEventListener("submit", (event) => {
    if (!validateAdminLogin()) {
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
