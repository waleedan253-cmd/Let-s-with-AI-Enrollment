// ============================================================
// STUDENT PROFILE LOGIC
// ============================================================

// Load student profile
async function loadStudentProfile() {
  const params = new URLSearchParams(window.location.search);
  const studentId = params.get("id");
  const fromAdmin = params.get("from") === "admin";

  if (!studentId) {
    window.location.href = "index.html";
    return;
  }

  try {
    const { data, error } = await db
      .from("enrollments")
      .select("*")
      .eq("id", studentId)
      .eq("status", "approved")
      .single();

    if (error || !data) {
      showToast("Student not found or not approved yet.", "error");
      setTimeout(() => {
        window.location.href = "index.html";
      }, 2000);
      return;
    }

    displayStudentProfile(data, fromAdmin);
  } catch (err) {
    console.error(err);
    showToast("Failed to load profile: " + err.message, "error");
    setTimeout(() => {
      window.location.href = "index.html";
    }, 2000);
  }
}

// Display student profile
function displayStudentProfile(enrollment, fromAdmin) {
  // Set back button
  const backBtn = document.getElementById("profileBackBtn");
  if (backBtn) {
    if (fromAdmin) {
      backBtn.href = "admin-dashboard.html";
      backBtn.innerHTML = '<i class="bi bi-arrow-left"></i> Back to Dashboard';
    } else {
      backBtn.href = "index.html";
      backBtn.innerHTML = '<i class="bi bi-arrow-left"></i> Back';
    }
  }

  // Set profile info
  const profileName = document.getElementById("profileName");
  const profileEmail = document.getElementById("profileEmail");
  const profileWhatsapp = document.getElementById("profileWhatsapp");
  const profileAvatar = document.getElementById("profileAvatar");
  const profileEnrollDate = document.getElementById("profileEnrollDate");
  const profileApproveDate = document.getElementById("profileApproveDate");

  if (profileName) profileName.textContent = enrollment.name;
  if (profileEmail) profileEmail.textContent = enrollment.email;
  if (profileWhatsapp) profileWhatsapp.textContent = enrollment.whatsapp;
  if (profileAvatar)
    profileAvatar.textContent = enrollment.name.charAt(0).toUpperCase();
  if (profileEnrollDate)
    profileEnrollDate.textContent = formatDate(enrollment.created_at);
  if (profileApproveDate)
    profileApproveDate.textContent = enrollment.approved_at
      ? formatDate(enrollment.approved_at)
      : "—";

  // Build payment schedule
  const scheduleEl = document.getElementById("paymentScheduleList");
  const alertEl = document.getElementById("nextPaymentAlert");

  if (scheduleEl) scheduleEl.innerHTML = "";
  if (alertEl) alertEl.style.display = "none";

  if (enrollment.payment_schedule && enrollment.payment_schedule.length > 0) {
    const today = new Date();
    let nextFound = false;

    enrollment.payment_schedule.forEach((item, i) => {
      const payDate = new Date(item.date);
      const isPast = payDate < today;
      const isNext = !nextFound && !isPast;
      if (isNext) nextFound = true;

      let numClass = isPast ? "paid" : isNext ? "upcoming" : "";
      let badgeHtml = isPast
        ? '<span class="payment-badge badge-paid"><i class="bi bi-check2"></i> Paid</span>'
        : isNext
          ? '<span class="payment-badge badge-upcoming"><i class="bi bi-alarm"></i> Due</span>'
          : '<span class="payment-badge badge-future"><i class="bi bi-clock"></i> Upcoming</span>';

      if (scheduleEl) {
        scheduleEl.innerHTML += `
                    <div class="payment-item">
                        <div class="payment-num ${numClass}">${i + 1}</div>
                        <div class="payment-info">
                            <div class="payment-date">Installment ${i + 1}</div>
                            <div class="payment-desc">${formatDate(item.date)}</div>
                        </div>
                        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                            <div class="payment-amount">1,000 PKR</div>
                            ${badgeHtml}
                        </div>
                    </div>
                `;
      }

      if (isNext && alertEl) {
        alertEl.style.display = "block";
        const nextPaymentText = document.getElementById("nextPaymentText");
        if (nextPaymentText) {
          nextPaymentText.textContent = `Payment due on ${formatDate(item.date)} — 1,000 PKR`;
        }
      }
    });
  } else {
    if (scheduleEl) {
      scheduleEl.innerHTML =
        '<div class="empty-state"><i class="bi bi-calendar-x"></i><p>No payment schedule available yet.</p></div>';
    }
  }
}

// Initialize
loadStudentProfile();
