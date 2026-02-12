// ============================================================
// ADMIN DASHBOARD LOGIC
// ============================================================

let currentApproveId = null;
let allEnrollments = [];

// Check authentication
async function checkAuth() {
  const {
    data: { session },
  } = await db.auth.getSession();
  if (!session || session.user.email !== ADMIN_EMAIL) {
    window.location.href = "admin-login.html";
    return false;
  }
  return true;
}

// Load enrollments
async function loadEnrollments() {
  try {
    const { data, error } = await db
      .from("enrollments")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    allEnrollments = data || [];
    renderTables();
    updateStats();
  } catch (err) {
    showToast("Failed to load enrollments: " + err.message, "error");
  }
}

// Render tables
function renderTables() {
  const pending = allEnrollments.filter((e) => e.status === "pending");
  const approved = allEnrollments.filter((e) => e.status === "approved");

  // Update count badges
  const pendingCount = document.getElementById("pendingCount");
  const approvedCount = document.getElementById("approvedCount");
  if (pendingCount) pendingCount.textContent = pending.length;
  if (approvedCount) approvedCount.textContent = approved.length;

  // PENDING TABLE
  const pendingBody = document.getElementById("pendingTableBody");
  if (pendingBody) {
    if (pending.length === 0) {
      pendingBody.innerHTML =
        '<tr><td colspan="7"><div class="empty-state"><i class="bi bi-hourglass"></i><p>No pending enrollments.</p></div></td></tr>';
    } else {
      pendingBody.innerHTML = pending
        .map(
          (e, i) => `
                <tr>
                    <td style="color:var(--text-muted);font-size:0.8rem;">${i + 1}</td>
                    <td><strong>${escHtml(e.name)}</strong></td>
                    <td style="color:var(--text-muted)">${escHtml(e.email)}</td>
                    <td style="color:var(--text-muted)">${escHtml(e.whatsapp)}</td>
                    <td style="color:var(--text-muted);font-size:0.82rem;">${formatDate(e.created_at)}</td>
                    <td>
                        ${
                          e.payment_screenshot
                            ? `<img src="${e.payment_screenshot}" class="receipt-thumb" onclick="viewImage('${e.payment_screenshot}')" title="View screenshot">`
                            : '<span style="color:var(--text-muted);font-size:0.8rem;">No image</span>'
                        }
                    </td>
                    <td>
                        <button class="btn-approve" onclick="openApproveModal('${e.id}')">
                            <i class="bi bi-check2"></i> Approve
                        </button>
                    </td>
                </tr>
            `,
        )
        .join("");
    }
  }

  // APPROVED TABLE
  const approvedBody = document.getElementById("approvedTableBody");
  if (approvedBody) {
    if (approved.length === 0) {
      approvedBody.innerHTML =
        '<tr><td colspan="7"><div class="empty-state"><i class="bi bi-people"></i><p>No approved students yet.</p></div></td></tr>';
    } else {
      approvedBody.innerHTML = approved
        .map((e, i) => {
          const nextDate = getNextPaymentDate(e);
          return `
                    <tr>
                        <td style="color:var(--text-muted);font-size:0.8rem;">${i + 1}</td>
                        <td><strong>${escHtml(e.name)}</strong></td>
                        <td style="color:var(--text-muted)">${escHtml(e.email)}</td>
                        <td style="color:var(--text-muted)">${escHtml(e.whatsapp)}</td>
                        <td style="color:var(--text-muted);font-size:0.82rem;">${e.approved_at ? formatDate(e.approved_at) : "—"}</td>
                        <td style="font-size:0.82rem;color:${nextDate ? "#ffc107" : "var(--text-muted)"};">${nextDate || "Schedule complete"}</td>
                        <td>
                            <button class="btn-view" onclick="viewStudentProfile('${e.id}')">
                                <i class="bi bi-person-circle"></i> Profile
                            </button>
                            <button class="btn-view" style="margin-left:6px;background:rgba(67,233,123,0.1);border-color:rgba(67,233,123,0.3);color:var(--accent3);" onclick="copyProfileLink('${e.id}')">
                                <i class="bi bi-link-45deg"></i> Copy Link
                            </button>
                        </td>
                    </tr>
                `;
        })
        .join("");
    }
  }

  // ALL TABLE
  const allBody = document.getElementById("allTableBody");
  if (allBody) {
    if (allEnrollments.length === 0) {
      allBody.innerHTML =
        '<tr><td colspan="6"><div class="empty-state"><i class="bi bi-inbox"></i><p>No enrollments yet.</p></div></td></tr>';
    } else {
      allBody.innerHTML = allEnrollments
        .map(
          (e, i) => `
                <tr>
                    <td style="color:var(--text-muted);font-size:0.8rem;">${i + 1}</td>
                    <td><strong>${escHtml(e.name)}</strong></td>
                    <td style="color:var(--text-muted)">${escHtml(e.email)}</td>
                    <td><span class="badge-status ${e.status === "pending" ? "badge-pending" : "badge-approved"}">${e.status}</span></td>
                    <td style="color:var(--text-muted);font-size:0.82rem;">${formatDate(e.created_at)}</td>
                    <td>
                        ${
                          e.status === "pending"
                            ? `<button class="btn-approve" onclick="openApproveModal('${e.id}')"><i class="bi bi-check2"></i> Approve</button>`
                            : `<button class="btn-view" onclick="viewStudentProfile('${e.id}')"><i class="bi bi-person-circle"></i> Profile</button>`
                        }
                    </td>
                </tr>
            `,
        )
        .join("");
    }
  }
}

// Update stats
function updateStats() {
  const pending = allEnrollments.filter((e) => e.status === "pending").length;
  const approved = allEnrollments.filter((e) => e.status === "approved").length;

  const statTotal = document.getElementById("statTotal");
  const statPending = document.getElementById("statPending");
  const statApproved = document.getElementById("statApproved");
  const statRevenue = document.getElementById("statRevenue");

  if (statTotal) statTotal.textContent = allEnrollments.length;
  if (statPending) statPending.textContent = pending;
  if (statApproved) statApproved.textContent = approved;
  if (statRevenue) statRevenue.textContent = (approved * 1000).toLocaleString();
}

// Get next payment date
function getNextPaymentDate(enrollment) {
  if (!enrollment.payment_schedule) return null;
  const today = new Date();
  const upcoming = enrollment.payment_schedule.find(
    (p) => new Date(p.date) >= today,
  );
  return upcoming ? formatDate(upcoming.date) : null;
}

// Switch admin tabs
function switchAdminTab(tab, el) {
  document
    .querySelectorAll(".admin-tab")
    .forEach((t) => t.classList.remove("active"));
  document
    .querySelectorAll(".tab-content")
    .forEach((t) => t.classList.remove("active"));
  el.classList.add("active");
  const tabContent = document.getElementById("tab-" + tab);
  if (tabContent) tabContent.classList.add("active");
}

// Open approve modal
function openApproveModal(id) {
  currentApproveId = id;
  const enrollment = allEnrollments.find((e) => e.id === id);
  if (!enrollment) return;

  const detailsDiv = document.getElementById("approveStudentDetails");
  if (detailsDiv) {
    detailsDiv.innerHTML = `
            <div class="info-row"><span class="info-key">Name</span><span class="info-val">${escHtml(enrollment.name)}</span></div>
            <div class="info-row"><span class="info-key">Email</span><span class="info-val">${escHtml(enrollment.email)}</span></div>
            <div class="info-row"><span class="info-key">WhatsApp</span><span class="info-val">${escHtml(enrollment.whatsapp)}</span></div>
            <div class="info-row"><span class="info-key">Applied</span><span class="info-val">${formatDate(enrollment.created_at)}</span></div>
            ${enrollment.payment_screenshot ? `<div style="margin-top:12px;"><img src="${enrollment.payment_screenshot}" style="width:100%;max-height:160px;object-fit:contain;border-radius:10px;border:1px solid var(--border);background:#111;cursor:pointer;" onclick="viewImage('${enrollment.payment_screenshot}')"></div>` : ""}
        `;
  }

  // Default start date = today
  const today = new Date().toISOString().split("T")[0];
  const startDateInput = document.getElementById("approvalStartDate");
  if (startDateInput) startDateInput.value = today;

  openModal("approveModal");
}

// Confirm approve
async function confirmApprove() {
  const startDateInput = document.getElementById("approvalStartDate");
  const startDateStr = startDateInput ? startDateInput.value : "";

  if (!startDateStr) {
    showToast("Please set a start date.", "error");
    return;
  }

  const btn = document.getElementById("confirmApproveBtn");
  if (btn) {
    btn.disabled = true;
    btn.innerHTML =
      '<div class="spinner" style="display:inline-block;width:16px;height:16px;"></div>';
  }

  try {
    const schedule = generatePaymentSchedule(startDateStr, 6, 1000);
    const now = new Date().toISOString();

    const { error } = await db
      .from("enrollments")
      .update({
        status: "approved",
        approved_at: now,
        payment_schedule: schedule,
      })
      .eq("id", currentApproveId);

    if (error) throw error;

    closeModal("approveModal");
    showToast("Enrollment approved! Student payment schedule set.", "success");
    loadEnrollments();
  } catch (err) {
    showToast("Approval failed: " + err.message, "error");
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML =
        '<i class="bi bi-check2-circle me-1"></i> Confirm Approval';
    }
  }
}

// Generate payment schedule
function generatePaymentSchedule(startDateStr, months, amount) {
  const schedule = [];
  const start = new Date(startDateStr);

  for (let i = 0; i < months; i++) {
    const d = new Date(start);
    d.setMonth(d.getMonth() + i);
    schedule.push({
      month: i + 1,
      date: d.toISOString().split("T")[0],
      amount,
      label: `Installment ${i + 1}`,
    });
  }
  return schedule;
}

// View student profile
function viewStudentProfile(id) {
  window.location.href = `student-profile.html?id=${id}&from=admin`;
}

// Copy profile link
function copyProfileLink(id) {
  const url = `${window.location.origin}/student-profile.html?id=${id}`;
  navigator.clipboard
    .writeText(url)
    .then(() => {
      showToast("Profile link copied! Send it to the student.", "success");
    })
    .catch(() => {
      prompt("Copy this link and send to student:", url);
    });
}

// Admin logout
async function adminLogout() {
  await db.auth.signOut();
  window.location.href = "index.html";
  showToast("Logged out successfully.", "success");
}

// Initialize
(async () => {
  const isAuth = await checkAuth();
  if (isAuth) {
    loadEnrollments();
  }
})();
