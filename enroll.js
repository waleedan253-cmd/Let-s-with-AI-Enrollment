// ============================================================
// ENROLLMENT FORM LOGIC
// ============================================================

// File upload handling
const uploadZone = document.getElementById("uploadZone");
const fileInput = document.getElementById("paymentScreenshot");
const previewImg = document.getElementById("previewImg");
const previewBox = document.getElementById("uploadPreview");

if (uploadZone && fileInput) {
  uploadZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    uploadZone.classList.add("drag-over");
  });

  uploadZone.addEventListener("dragleave", () => {
    uploadZone.classList.remove("drag-over");
  });

  uploadZone.addEventListener("drop", (e) => {
    e.preventDefault();
    uploadZone.classList.remove("drag-over");
    const files = e.dataTransfer.files;
    if (files[0]) {
      handleFilePreview(files[0]);
      fileInput.files = files;
    }
  });

  fileInput.addEventListener("change", () => {
    if (fileInput.files[0]) handleFilePreview(fileInput.files[0]);
  });
}

function handleFilePreview(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    previewImg.src = e.target.result;
    previewBox.style.display = "block";
  };
  reader.readAsDataURL(file);
}

// Form submission
const enrollForm = document.getElementById("enrollForm");
if (enrollForm) {
  enrollForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = document.getElementById("studentName").value.trim();
    const email = document.getElementById("studentEmail").value.trim();
    const whatsapp = document.getElementById("studentWhatsapp").value.trim();
    const file = fileInput.files[0];

    if (!name || !email || !whatsapp || !file) {
      showErrorState(
        "Incomplete Form",
        "Fields Missing!",
        "Please fill in all fields — Name, Email, WhatsApp, and Payment Screenshot — before submitting.",
      );
      return;
    }

    // Check if email already enrolled
    const { data: existing } = await db
      .from("enrollments")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (existing) {
      showErrorState(
        "Already Registered",
        "Already Enrolled!",
        "This email is already registered in our system. Each student can only enroll once. Please contact admin if you have any questions.",
        "envelope-check",
        "rgba(255,193,7,0.15)",
        "#ffc107",
      );
      return;
    }

    setSubmitLoading(true);

    try {
      // 1. Upload image to Supabase Storage
      const ext = file.name.split(".").pop();
      const fileName = `payment_${Date.now()}_${Math.random().toString(36).substr(2, 8)}.${ext}`;

      const { data: uploadData, error: uploadError } = await db.storage
        .from(STORAGE_BUCKET)
        .upload(fileName, file, { cacheControl: "3600", upsert: false });

      if (uploadError)
        throw new Error("Image upload failed: " + uploadError.message);

      // 2. Get public URL
      const { data: urlData } = db.storage
        .from(STORAGE_BUCKET)
        .getPublicUrl(fileName);
      const imageUrl = urlData.publicUrl;

      // 3. Insert enrollment record
      const { data: enrollData, error: enrollError } = await db
        .from("enrollments")
        .insert([
          {
            name,
            email: email.toLowerCase(),
            whatsapp,
            payment_screenshot: imageUrl,
            status: "pending",
            payment_schedule: null,
            approved_at: null,
          },
        ])
        .select()
        .single();

      if (enrollError)
        throw new Error("Enrollment failed: " + enrollError.message);

      // 4. Show success
      document.getElementById("successEnrollId").textContent =
        "#" + enrollData.id.toString().substr(0, 8).toUpperCase();
      document.getElementById("enrollFormCard").style.display = "none";
      document.getElementById("successCard").style.display = "block";
      showToast("Enrollment submitted successfully!", "success");
    } catch (err) {
      console.error(err);
      showToast(err.message || "Something went wrong. Try again.", "error");
    } finally {
      setSubmitLoading(false);
    }
  });
}

function setSubmitLoading(loading) {
  const btn = document.getElementById("submitBtn");
  const text = document.getElementById("submitText");
  const spinner = document.getElementById("submitSpinner");
  if (btn && text && spinner) {
    btn.disabled = loading;
    text.style.display = loading ? "none" : "flex";
    spinner.style.display = loading ? "block" : "none";
  }
}

function resetForm() {
  if (enrollForm) enrollForm.reset();
  if (previewBox) previewBox.style.display = "none";
  if (previewImg) previewImg.src = "";

  const formCard = document.getElementById("enrollFormCard");
  const successCard = document.getElementById("successCard");
  if (formCard) formCard.style.display = "block";
  if (successCard) successCard.style.display = "none";

  // Reset success card styling
  const successIcon = document.querySelector(".success-icon");
  const successTitle = document.querySelector("#successCard h3");
  const successText = document.querySelector("#successCard p");

  if (successIcon) {
    successIcon.innerHTML = '<i class="bi bi-check2-circle"></i>';
    successIcon.style.background = "rgba(67, 233, 123, 0.15)";
    successIcon.style.borderColor = "var(--accent3)";
    successIcon.style.color = "var(--accent3)";
  }

  if (successTitle) {
    successTitle.textContent = "Enrollment Submitted!";
  }

  if (successText) {
    successText.textContent =
      "Thank you for enrolling! Your application has been submitted successfully. Our admin will review your payment and approve your enrollment shortly. You'll receive a WhatsApp confirmation once approved.";
  }
}

function showErrorState(
  enrollId,
  title,
  message,
  icon = "exclamation-triangle",
  bgColor = "rgba(255,101,132,0.15)",
  borderColor = "var(--accent2)",
) {
  document.getElementById("successEnrollId").textContent = enrollId;
  document.getElementById("enrollFormCard").style.display = "none";
  document.getElementById("successCard").style.display = "block";

  const successIcon = document.querySelector(".success-icon");
  const successTitle = document.querySelector("#successCard h3");
  const successText = document.querySelector("#successCard p");

  if (successIcon) {
    successIcon.innerHTML = `<i class="bi bi-${icon}"></i>`;
    successIcon.style.background = bgColor;
    successIcon.style.borderColor = borderColor;
    successIcon.style.color = borderColor;
  }

  if (successTitle) successTitle.textContent = title;
  if (successText) successText.textContent = message;
}
