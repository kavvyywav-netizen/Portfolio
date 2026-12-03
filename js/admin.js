/**
 * Private Admin Dashboard Controller
 * Uses Supabase Auth (Email + Password) with Row-Level Security (RLS)
 * so only the authenticated portfolio owner can mutate tables or generate
 * signed URLs for private visitor notes.
 */
document.addEventListener("DOMContentLoaded", async () => {
  const supabase = window.dataService.supabase;
  const loginScreen = document.getElementById("admin-login-screen");
  const dashboardScreen = document.getElementById("admin-dashboard-screen");
  const authError = document.getElementById("admin-auth-error");

  if (!supabase) {
    authError.textContent =
      "Supabase is not configured yet in js/config.js. Complete the backend setup guide to enable Admin authentication.";
    return;
  }

  // Check active session
  const { data: { session } } = await supabase.auth.getSession();
  if (session) {
    showDashboard(session.user);
  }

  // Login Form
  document.getElementById("admin-login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    authError.textContent = "";
    const email = document.getElementById("admin-email").value.trim();
    const password = document.getElementById("admin-password").value;

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      authError.textContent = error.message;
      return;
    }
    showDashboard(data.user);
  });

  // Logout
  document.getElementById("admin-logout-btn").addEventListener("click", async () => {
    await supabase.auth.signOut();
    dashboardScreen.classList.add("hidden");
    loginScreen.classList.remove("hidden");
  });

  // Sidebar Navigation
  document.querySelectorAll(".admin-nav-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".admin-nav-item").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      const targetId = btn.getAttribute("data-section");
      document.querySelectorAll(".admin-panel").forEach((p) => p.classList.add("hidden"));
      document.getElementById(targetId).classList.remove("hidden");
      document.getElementById("admin-section-heading").textContent = btn.textContent.replace(/\d+$/, "").trim();
    });
  });

  async function showDashboard(user) {
    loginScreen.classList.add("hidden");
    dashboardScreen.classList.remove("hidden");
    document.getElementById("admin-user-email").textContent = user.email;
    await loadAllAdminData();
  }

  async function loadAllAdminData() {
    await Promise.all([
      loadProjects(),
      loadCertifications(),
      loadSkillsAndExperience(),
      loadPrivateVisitorNotes(),
      loadContactMessages()
    ]);
  }

  /* ------------------------------------------------------------------------
     1. PROJECTS & DOCUMENTATION CRUD
     ------------------------------------------------------------------------ */
  const projForm = document.getElementById("admin-project-form");
  const cancelEditBtn = document.getElementById("cancel-edit-proj-btn");

  projForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const saveBtn = document.getElementById("save-project-btn");
    saveBtn.disabled = true;
    saveBtn.textContent = "Uploading & Saving...";

    try {
      const id = document.getElementById("proj-id").value;
      let screenshotUrl = document.getElementById("proj-image-url").value.trim();
      let docPdfUrl = document.getElementById("proj-doc-url").value.trim();

      const imgFile = document.getElementById("proj-image-file").files[0];
      if (imgFile) {
        screenshotUrl = await uploadPublicAsset("portfolio-assets", `screenshots/${Date.now()}_${imgFile.name}`, imgFile);
      }

      const docFile = document.getElementById("proj-doc-file").files[0];
      if (docFile) {
        docPdfUrl = await uploadPublicAsset("portfolio-assets", `docs/${Date.now()}_${docFile.name}`, docFile);
      }

      const payload = {
        title: document.getElementById("proj-title").value.trim(),
        category: document.getElementById("proj-category").value,
        description: document.getElementById("proj-desc").value.trim(),
        stack: document.getElementById("proj-stack").value.split(",").map((s) => s.trim()).filter(Boolean),
        status: document.getElementById("proj-status").value,
        github_url: document.getElementById("proj-github").value.trim(),
        live_url: document.getElementById("proj-live").value.trim(),
        screenshot_url: screenshotUrl || "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=900&q=80",
        doc_pdf_url: docPdfUrl
      };

      if (id) {
        const { error } = await supabase.from("projects").update(payload).eq("id", id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("projects").insert([payload]);
        if (error) throw error;
      }

      resetProjectForm();
      await loadProjects();
    } catch (err) {
      alert("Project save error: " + err.message);
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = "Save Project";
    }
  });

  cancelEditBtn.addEventListener("click", resetProjectForm);

  function resetProjectForm() {
    projForm.reset();
    document.getElementById("proj-id").value = "";
    document.getElementById("project-form-title").textContent = "Add New Completed Project";
    cancelEditBtn.classList.add("hidden");
  }

  async function loadProjects() {
    const { data } = await supabase.from("projects").select("*").order("created_at", { ascending: false });
    const list = document.getElementById("admin-projects-list");
    list.innerHTML = "";

    (data || []).forEach((p) => {
      const row = document.createElement("div");
      row.className = "admin-row-item";
      row.innerHTML = `
        <div>
          <strong>${p.title}</strong>
          <div class="admin-row-meta">${p.category} • Status: <b>${p.status}</b></div>
        </div>
        <div class="admin-row-actions">
          <button class="btn btn-sm btn-secondary edit-btn">Edit</button>
          <button class="btn btn-sm btn-danger del-btn">Delete</button>
        </div>
      `;

      row.querySelector(".edit-btn").addEventListener("click", () => {
        document.getElementById("proj-id").value = p.id;
        document.getElementById("proj-title").value = p.title;
        document.getElementById("proj-category").value = p.category;
        document.getElementById("proj-desc").value = p.description;
        document.getElementById("proj-stack").value = Array.isArray(p.stack) ? p.stack.join(", ") : p.stack;
        document.getElementById("proj-status").value = p.status;
        document.getElementById("proj-github").value = p.github_url;
        document.getElementById("proj-live").value = p.live_url;
        document.getElementById("proj-image-url").value = p.screenshot_url || "";
        document.getElementById("proj-doc-url").value = p.doc_pdf_url || "";
        document.getElementById("project-form-title").textContent = `Editing: ${p.title}`;
        cancelEditBtn.classList.remove("hidden");
        window.scrollTo({ top: 0, behavior: "smooth" });
      });

      row.querySelector(".del-btn").addEventListener("click", async () => {
        if (!confirm(`Delete "${p.title}"?`)) return;
        await supabase.from("projects").delete().eq("id", p.id);
        await loadProjects();
      });

      list.appendChild(row);
    });
  }

  /* ------------------------------------------------------------------------
     2. CERTIFICATIONS CRUD
     ------------------------------------------------------------------------ */
  document.getElementById("admin-cert-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    let credentialUrl = document.getElementById("cert-url").value.trim();
    const file = document.getElementById("cert-file").files[0];

    if (file) {
      credentialUrl = await uploadPublicAsset("portfolio-assets", `certs/${Date.now()}_${file.name}`, file);
    }

    const { error } = await supabase.from("certifications").insert([
      {
        title: document.getElementById("cert-title").value.trim(),
        issuer: document.getElementById("cert-issuer").value.trim(),
        date: document.getElementById("cert-date").value.trim(),
        credential_url: credentialUrl
      }
    ]);

    if (error) return alert(error.message);
    e.target.reset();
    await loadCertifications();
  });

  async function loadCertifications() {
    const { data } = await supabase.from("certifications").select("*").order("created_at", { ascending: false });
    const list = document.getElementById("admin-certs-list");
    list.innerHTML = "";

    (data || []).forEach((c) => {
      const row = document.createElement("div");
      row.className = "admin-row-item";
      row.innerHTML = `
        <div>
          <strong>${c.title}</strong>
          <div class="admin-row-meta">${c.issuer} • ${c.date}</div>
        </div>
        <button class="btn btn-sm btn-danger">Remove</button>
      `;
      row.querySelector("button").addEventListener("click", async () => {
        await supabase.from("certifications").delete().eq("id", c.id);
        await loadCertifications();
      });
      list.appendChild(row);
    });
  }

  /* ------------------------------------------------------------------------
     3. SKILLS & EXPERIENCE CRUD
     ------------------------------------------------------------------------ */
  document.getElementById("admin-skill-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const { error } = await supabase.from("skills").insert([
      {
        name: document.getElementById("skill-name").value.trim(),
        type: document.getElementById("skill-type").value,
        level: document.getElementById("skill-level").value.trim(),
        desc: document.getElementById("skill-desc").value.trim()
      }
    ]);
    if (error) return alert(error.message);
    e.target.reset();
    await loadSkillsAndExperience();
  });

  document.getElementById("admin-exp-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const { error } = await supabase.from("experience").insert([
      {
        kind: document.getElementById("exp-kind").value,
        period: document.getElementById("exp-period").value.trim(),
        title: document.getElementById("exp-title").value.trim(),
        org: document.getElementById("exp-org").value.trim(),
        desc: document.getElementById("exp-desc").value.trim()
      }
    ]);
    if (error) return alert(error.message);
    e.target.reset();
    await loadSkillsAndExperience();
  });

  async function loadSkillsAndExperience() {
    const [skillsRes, expRes] = await Promise.all([
      supabase.from("skills").select("*"),
      supabase.from("experience").select("*")
    ]);

    const skillList = document.getElementById("admin-skills-list");
    skillList.innerHTML = "";
    (skillsRes.data || []).forEach((s) => {
      const row = document.createElement("div");
      row.className = "admin-row-item";
      row.innerHTML = `
        <div><strong>${s.name}</strong> <span class="admin-row-meta">(${s.type})</span></div>
        <button class="btn btn-sm btn-danger">Delete</button>
      `;
      row.querySelector("button").addEventListener("click", async () => {
        await supabase.from("skills").delete().eq("id", s.id);
        await loadSkillsAndExperience();
      });
      skillList.appendChild(row);
    });

    const expList = document.getElementById("admin-exp-list");
    expList.innerHTML = "";
    (expRes.data || []).forEach((item) => {
      const row = document.createElement("div");
      row.className = "admin-row-item";
      row.innerHTML = `
        <div>
          <strong>${item.title}</strong> — ${item.org}
          <div class="admin-row-meta">${item.kind} • ${item.period}</div>
        </div>
        <button class="btn btn-sm btn-danger">Delete</button>
      `;
      row.querySelector("button").addEventListener("click", async () => {
        await supabase.from("experience").delete().eq("id", item.id);
        await loadSkillsAndExperience();
      });
      expList.appendChild(row);
    });
  }

  /* ------------------------------------------------------------------------
     4. PRIVATE VISITOR NOTES (SIGNED URL DOWNLOADS ONLY FOR ADMIN)
     ------------------------------------------------------------------------ */
  document.getElementById("refresh-notes-btn").addEventListener("click", loadPrivateVisitorNotes);

  async function loadPrivateVisitorNotes() {
    const { data, error } = await supabase
      .from("visitor_notes")
      .select("*")
      .order("created_at", { ascending: false });

    const list = document.getElementById("admin-notes-list");
    const badge = document.getElementById("notes-count-badge");
    list.innerHTML = "";

    if (error) {
      list.innerHTML = `<p class="error-msg">${error.message}</p>`;
      return;
    }

    badge.textContent = (data || []).length;

    if (!data || data.length === 0) {
      list.innerHTML = `<p class="muted-text">No visitor notes submitted yet.</p>`;
      return;
    }

    for (const note of data) {
      const row = document.createElement("div");
      row.className = "admin-row-item";
      row.innerHTML = `
        <div>
          <strong>From: ${note.visitor_name}</strong> • <span class="admin-row-meta">${new Date(note.created_at).toLocaleString()}</span>
          <p style="margin: 0.35rem 0;">${note.message}</p>
          <div class="admin-row-meta">File: ${note.file_name} (${(note.file_size / 1024).toFixed(1)} KB)</div>
        </div>
        <div class="admin-row-actions">
          <button class="btn btn-sm btn-primary download-note-btn">Download Private File</button>
          <button class="btn btn-sm btn-danger delete-note-btn">Delete</button>
        </div>
      `;

      // Generate a short-lived signed URL (valid 60s) from the PRIVATE bucket
      row.querySelector(".download-note-btn").addEventListener("click", async () => {
        const { data: signed, error: signErr } = await supabase.storage
          .from("private-visitor-notes")
          .createSignedUrl(note.storage_path, 60);

        if (signErr) return alert("Failed to generate private link: " + signErr.message);
        window.open(signed.signedUrl, "_blank", "noopener,noreferrer");
      });

      row.querySelector(".delete-note-btn").addEventListener("click", async () => {
        if (!confirm("Delete this private note and file permanently?")) return;
        await supabase.storage.from("private-visitor-notes").remove([note.storage_path]);
        await supabase.from("visitor_notes").delete().eq("id", note.id);
        await loadPrivateVisitorNotes();
      });

      list.appendChild(row);
    }
  }

  /* ------------------------------------------------------------------------
     5. CONTACT MESSAGES VIEWER
     ------------------------------------------------------------------------ */
  async function loadContactMessages() {
    const { data } = await supabase.from("contact_messages").select("*").order("created_at", { ascending: false });
    const list = document.getElementById("admin-messages-list");
    list.innerHTML = "";

    (data || []).forEach((m) => {
      const row = document.createElement("div");
      row.className = "admin-row-item";
      row.innerHTML = `
        <div>
          <strong>${m.name}</strong> (${m.email}) — <em>${m.subject}</em>
          <p style="margin-top:0.3rem;">${m.message}</p>
        </div>
        <span class="admin-row-meta">${new Date(m.created_at).toLocaleDateString()}</span>
      `;
      list.appendChild(row);
    });
  }

  async function uploadPublicAsset(bucket, path, file) {
    const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: true });
    if (error) throw error;
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return data.publicUrl;
  }
});
