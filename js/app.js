/**
 * Main Portfolio Controller
 * Handles dynamic rendering, project filtering, PDF previews,
 * theme switching, smooth scroll, and contact form submission.
 */
document.addEventListener("DOMContentLoaded", async () => {
  const loader = document.getElementById("page-loader");
  document.getElementById("current-year").textContent = new Date().getFullYear();

  // Initialize Assistant
  const assistant = new window.MiniAIAssistant();

  // Load Portfolio Content (Supabase or Default Seed)
  const portfolioData = await window.dataService.getPortfolioContent();
  assistant.setPortfolioData(portfolioData);

  // Render Sections
  renderSkills(portfolioData.skills);
  renderProjects(portfolioData.projects, "all");
  renderCertifications(portfolioData.certifications);
  renderExperienceAndAchievements(portfolioData.experience);

  // Bind UI Controls
  setupThemeToggle();
  setupMobileNav();
  setupProjectFilters(portfolioData.projects);
  setupResumeDownload(portfolioData);
  setupModalControls();
  setupContactForm();
  setupScrollAnimations();

  // Hide Page Loader smoothly
  setTimeout(() => loader.classList.add("fade-out"), 350);
});

/* --------------------------------------------------------------------------
   1. RENDER TECHNICAL SKILLS & TOOLS
   -------------------------------------------------------------------------- */
function renderSkills(skills) {
  const coreGrid = document.getElementById("core-skills-grid");
  const toolsGrid = document.getElementById("tools-skills-grid");
  coreGrid.innerHTML = "";
  toolsGrid.innerHTML = "";

  skills.forEach((skill) => {
    if (skill.type === "core") {
      const card = document.createElement("article");
      card.className = "glass-card skill-card";
      card.innerHTML = `
        <div class="skill-top">
          <h4 class="skill-name">${escapeHTML(skill.name)}</h4>
          <span class="skill-badge">${escapeHTML(skill.level || "Core")}</span>
        </div>
        <p class="skill-desc">${escapeHTML(skill.desc || "")}</p>
      `;
      coreGrid.appendChild(card);
    } else {
      const pill = document.createElement("div");
      pill.className = "tool-pill";
      pill.innerHTML = `<span>⚡</span><span>${escapeHTML(skill.name)}</span>`;
      toolsGrid.appendChild(pill);
    }
  });
}

/* --------------------------------------------------------------------------
   2. RENDER COMPLETED PROJECTS ONLY + FILTERING
   -------------------------------------------------------------------------- */
function renderProjects(allProjects, category) {
  const grid = document.getElementById("projects-grid");
  grid.innerHTML = "";

  // Strictly display ONLY completed projects
  const completed = allProjects.filter((p) => p.status === "completed");
  const filtered =
    category === "all"
      ? completed
      : completed.filter((p) => p.category.toLowerCase() === category.toLowerCase());

  if (filtered.length === 0) {
    grid.innerHTML = `<p class="muted-text">No completed projects found in this category yet.</p>`;
    return;
  }

  filtered.forEach((proj) => {
    const stackArray = Array.isArray(proj.stack)
      ? proj.stack
      : String(proj.stack || "").split(",").map((s) => s.trim());

    const docUrl =
      proj.doc_pdf_url ||
      window.dataService.createGeneratedPdfBlobUrl(
        `${proj.title} — Architecture & Documentation`,
        `Category: ${proj.category} | Author: Kavya`,
        [
          `Tech Stack: ${stackArray.join(", ")}`,
          `Summary: ${proj.description.slice(0, 95)}...`,
          `Repository: ${proj.github_url}`,
          `Live Deployment: ${proj.live_url}`,
          `Status: 100% Completed & Verified`
        ]
      );

    const card = document.createElement("article");
    card.className = "glass-card project-card";
    card.innerHTML = `
      <div class="project-thumb-wrap">
        <img src="${escapeHTML(proj.screenshot_url)}" alt="${escapeHTML(proj.title)} screenshot" class="project-thumb" loading="lazy" />
        <span class="project-cat-tag">${escapeHTML(proj.category)}</span>
      </div>
      <div class="project-body">
        <h3 class="project-title">${escapeHTML(proj.title)}</h3>
        <p class="project-desc">${escapeHTML(proj.description)}</p>
        <div class="tech-tags">
          ${stackArray.map((t) => `<span class="tech-tag">${escapeHTML(t)}</span>`).join("")}
        </div>
        <div class="project-links">
          <a href="${escapeHTML(proj.github_url)}" target="_blank" rel="noopener noreferrer" class="proj-link-btn">GitHub</a>
          <a href="${escapeHTML(proj.live_url)}" target="_blank" rel="noopener noreferrer" class="proj-link-btn">Live Site</a>
          <button type="button" class="proj-link-btn doc-preview-btn">Docs PDF</button>
        </div>
      </div>
    `;

    card.querySelector(".doc-preview-btn").addEventListener("click", () => {
      openPreviewModal(`${proj.title} — Documentation`, docUrl, `${proj.title.replace(/\s+/g, "_")}_Docs.pdf`);
    });

    grid.appendChild(card);
  });
}

function setupProjectFilters(projects) {
  const buttons = document.querySelectorAll(".filter-btn");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      buttons.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      renderProjects(projects, btn.getAttribute("data-filter"));
    });
  });
}

/* --------------------------------------------------------------------------
   3. RENDER CERTIFICATIONS WITH PREVIEW & DOWNLOAD
   -------------------------------------------------------------------------- */
function renderCertifications(certs) {
  const grid = document.getElementById("certifications-grid");
  grid.innerHTML = "";

  certs.forEach((cert) => {
    const certPdfUrl =
      cert.credential_url ||
      window.dataService.createGeneratedPdfBlobUrl(
        `Certificate of Completion`,
        `Awarded to: Kavya`,
        [
          `Credential: ${cert.title}`,
          `Issuing Organization: ${cert.issuer}`,
          `Completion Date: ${cert.date}`,
          `Verification Status: Verified Portfolio Record`
        ]
      );

    const card = document.createElement("article");
    card.className = "glass-card cert-card";
    card.innerHTML = `
      <div>
        <span class="cert-issuer">${escapeHTML(cert.issuer)}</span>
        <h3 class="cert-title">${escapeHTML(cert.title)}</h3>
        <p class="cert-date">Completed: ${escapeHTML(cert.date)}</p>
      </div>
      <div class="cert-actions">
        <button type="button" class="btn btn-sm btn-secondary view-cert-btn">View</button>
        <a href="${certPdfUrl}" download="${escapeHTML(cert.title.replace(/\s+/g, "_"))}.pdf" class="btn btn-sm btn-outline">Download</a>
      </div>
    `;

    card.querySelector(".view-cert-btn").addEventListener("click", () => {
      openPreviewModal(cert.title, certPdfUrl, `${cert.title.replace(/\s+/g, "_")}.pdf`);
    });

    grid.appendChild(card);
  });
}

/* --------------------------------------------------------------------------
   4. RENDER EXPERIENCE TIMELINE & ACHIEVEMENTS
   -------------------------------------------------------------------------- */
function renderExperienceAndAchievements(items) {
  const timelineList = document.getElementById("experience-timeline");
  const achievementsList = document.getElementById("achievements-list");
  timelineList.innerHTML = "";
  achievementsList.innerHTML = "";

  items.forEach((item) => {
    if (item.kind === "timeline") {
      const el = document.createElement("article");
      el.className = "glass-card timeline-item";
      el.innerHTML = `
        <span class="timeline-period">${escapeHTML(item.period)}</span>
        <h4>${escapeHTML(item.title)}</h4>
        <div class="timeline-org">${escapeHTML(item.org)}</div>
        <p class="timeline-desc">${escapeHTML(item.desc)}</p>
      `;
      timelineList.appendChild(el);
    } else {
      const el = document.createElement("article");
      el.className = "glass-card achievement-card";
      el.innerHTML = `
        <span class="timeline-period">🏆 ${escapeHTML(item.period)}</span>
        <h4>${escapeHTML(item.title)}</h4>
        <div class="timeline-org">${escapeHTML(item.org)}</div>
        <p class="timeline-desc">${escapeHTML(item.desc)}</p>
      `;
      achievementsList.appendChild(el);
    }
  });
}

/* --------------------------------------------------------------------------
   5. MODAL PREVIEW & RESUME PDF DOWNLOAD
   -------------------------------------------------------------------------- */
function openPreviewModal(title, url, downloadName) {
  const modal = document.getElementById("preview-modal");
  const modalTitle = document.getElementById("modal-title");
  const modalBody = document.getElementById("modal-body");
  const downloadLink = document.getElementById("modal-download-link");

  modalTitle.textContent = title;
  downloadLink.href = url;
  downloadLink.setAttribute("download", downloadName);
  modalBody.innerHTML = `<iframe src="${url}" title="${escapeHTML(title)}"></iframe>`;
  modal.classList.remove("hidden");
}

function setupModalControls() {
  const modal = document.getElementById("preview-modal");
  const closeBtn = document.getElementById("modal-close-btn");
  closeBtn.addEventListener("click", () => modal.classList.add("hidden"));
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.add("hidden");
  });
}

function setupResumeDownload(portfolioData) {
  const btn = document.getElementById("download-resume-btn");
  btn.addEventListener("click", () => {
    const coreSkills = portfolioData.skills.filter((s) => s.type === "core").map((s) => s.name).join(", ");
    const completedProjects = portfolioData.projects.filter((p) => p.status === "completed").map((p) => p.title).join(" | ");

    const resumeUrl = window.dataService.createGeneratedPdfBlobUrl(
      "KAVYA — Aspiring Generative AI & Web Developer",
      "Email: kavya.genai@example.com | GitHub & LinkedIn Available on Portfolio",
      [
        `Core Languages: ${coreSkills}`,
        `AI Focus: LLM Orchestration, RAG Pipelines, Prompt Engineering, Vector DBs`,
        `Featured Projects: ${completedProjects}`,
        `Education: B.Tech in Computer Science & Engineering`
      ]
    );

    const a = document.createElement("a");
    a.href = resumeUrl;
    a.download = window.APP_CONFIG.PROFILE.resumeFilename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  });
}

/* --------------------------------------------------------------------------
   6. CONTACT FORM VALIDATION & SUBMISSION
   -------------------------------------------------------------------------- */
function setupContactForm() {
  const form = document.getElementById("contact-form");
  const feedback = document.getElementById("contact-feedback");
  const submitBtn = document.getElementById("contact-submit-btn");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    feedback.textContent = "";
    feedback.className = "form-feedback";

    const name = document.getElementById("sender-name").value.trim();
    const email = document.getElementById("sender-email").value.trim();
    const subject = document.getElementById("sender-subject").value.trim();
    const message = document.getElementById("sender-message").value.trim();

    // Clear previous errors
    ["err-name", "err-email", "err-subject", "err-message"].forEach(
      (id) => (document.getElementById(id).textContent = "")
    );

    let valid = true;
    if (name.length < 2) {
      document.getElementById("err-name").textContent = "Please enter your full name.";
      valid = false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      document.getElementById("err-email").textContent = "Please enter a valid email address.";
      valid = false;
    }
    if (subject.length < 3) {
      document.getElementById("err-subject").textContent = "Please enter a subject.";
      valid = false;
    }
    if (message.length < 10) {
      document.getElementById("err-message").textContent = "Message must be at least 10 characters.";
      valid = false;
    }
    if (!valid) return;

    submitBtn.disabled = true;
    submitBtn.textContent = "Sending...";

    try {
      const res = await fetch(window.APP_CONFIG.API_ENDPOINTS.CONTACT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, subject, message })
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Unable to send message right now.");
      }

      feedback.textContent = "Thank you! Your message has been sent to Kavya.";
      feedback.classList.add("success");
      form.reset();
    } catch (err) {
      feedback.textContent = `Delivery error: ${err.message}`;
      feedback.classList.add("error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Send Message";
    }
  });
}

/* --------------------------------------------------------------------------
   7. THEME TOGGLE, MOBILE NAV & SCROLL ANIMATIONS
   -------------------------------------------------------------------------- */
function setupThemeToggle() {
  const toggleBtn = document.getElementById("theme-toggle");
  const sunIcon = document.getElementById("theme-icon-sun");
  const moonIcon = document.getElementById("theme-icon-moon");

  const savedTheme = localStorage.getItem("kavya-theme") || "dark";
  document.documentElement.setAttribute("data-theme", savedTheme);
  updateThemeIcons(savedTheme, sunIcon, moonIcon);

  toggleBtn.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("kavya-theme", next);
    updateThemeIcons(next, sunIcon, moonIcon);
  });
}

function updateThemeIcons(theme, sun, moon) {
  sun.classList.toggle("hidden", theme === "dark");
  moon.classList.toggle("hidden", theme === "light");
}

function setupMobileNav() {
  const btn = document.getElementById("mobile-menu-btn");
  const links = document.getElementById("nav-links");

  btn.addEventListener("click", () => {
    const isOpen = links.classList.toggle("open");
    btn.setAttribute("aria-expanded", String(isOpen));
  });

  links.querySelectorAll("a").forEach((a) => {
    a.addEventListener("click", () => links.classList.remove("open"));
  });

  document.getElementById("back-to-top").addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

function setupScrollAnimations() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
        }
      });
    },
    { threshold: 0.12 }
  );

  document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
}

function escapeHTML(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
