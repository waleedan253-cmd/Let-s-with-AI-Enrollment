// ============================================================
// CONFIGURATION — Replace with your actual keys
// ============================================================
const SUPABASE_URL = "https://aomtewqcrlkypfdakcbv.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFvbXRld3FjcmxreXBmZGFrY2J2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA4MTQ2NjQsImV4cCI6MjA4NjM5MDY2NH0.HhM7V9FN0x7LhPC_0NENiFQFgu2jxsYYt-I5hIoaMe4";
const STORAGE_BUCKET = "Let's with Ai";
const ADMIN_EMAIL = "waleedancoding@gmail.com";

// Init Supabase
const { createClient } = supabase;
const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ============================================================
// HELPER FUNCTIONS
// ============================================================
function formatDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function escHtml(str) {
  const div = document.createElement("div");
  div.appendChild(document.createTextNode(str || ""));
  return div.innerHTML;
}

function showToast(msg, type = "info") {
  const container = document.getElementById("toastContainer");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerHTML = `
        <div style="display:flex;align-items:center;gap:10px;">
            <i class="bi bi-${type === "success" ? "check2-circle" : type === "error" ? "exclamation-circle" : "info-circle"}" 
               style="font-size:1rem;flex-shrink:0;color:${type === "success" ? "var(--accent3)" : type === "error" ? "var(--accent2)" : "var(--accent)"}"></i>
            <span>${msg}</span>
        </div>
    `;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = "slideOut 0.3s ease forwards";
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.add("open");
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.remove("open");
}

// Close modal on overlay click
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".modal-overlay").forEach((m) => {
    m.addEventListener("click", (e) => {
      if (e.target === m) closeModal(m.id);
    });
  });
});

function viewImage(url) {
  const modalImage = document.getElementById("modalImage");
  if (modalImage) {
    modalImage.src = url;
    openModal("imageModal");
  }
}
