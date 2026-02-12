// ============================================================
// ADMIN LOGIN LOGIC
// ============================================================

async function adminLogin() {
  const email = document.getElementById("adminEmail").value.trim();
  const password = document.getElementById("adminPassword").value;
  const errEl = document.getElementById("loginError");

  if (errEl) errEl.style.display = "none";

  if (!email || !password) {
    if (errEl) {
      errEl.textContent = "Please enter email and password.";
      errEl.style.display = "block";
    }
    return;
  }

  const loginText = document.getElementById("loginText");
  const loginSpinner = document.getElementById("loginSpinner");

  if (loginText) loginText.style.display = "none";
  if (loginSpinner) loginSpinner.style.display = "block";

  try {
    const { data, error } = await db.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;

    // Redirect to dashboard
    window.location.href = "admin-dashboard.html";
  } catch (err) {
    if (errEl) {
      errEl.textContent = err.message || "Invalid credentials.";
      errEl.style.display = "block";
    }
  } finally {
    if (loginText) loginText.style.display = "flex";
    if (loginSpinner) loginSpinner.style.display = "none";
  }
}

// Check if already logged in
async function checkSession() {
  const {
    data: { session },
  } = await db.auth.getSession();
  if (session && session.user.email === ADMIN_EMAIL) {
    window.location.href = "admin-dashboard.html";
  }
}

// Run session check on page load
checkSession();
