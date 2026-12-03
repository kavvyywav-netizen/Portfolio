/**
 * Mini AI Girl Assistant ("Aria")
 * - Controls character animations (wave, idle, happy, thinking)
 * - Handles conversational Q&A (calls /api/chat + smart local fallback)
 * - Navigates sections, opens project docs & certificates
 * - Manages the secure "Share Notes" file upload workflow (PDF, DOCX, TXT)
 */
class MiniAIAssistant {
  constructor() {
    this.avatarBtn = document.getElementById("ai-avatar-trigger");
    this.chatWindow = document.getElementById("ai-chat-window");
    this.speechBubble = document.getElementById("ai-speech-bubble");
    this.bubbleText = document.getElementById("ai-bubble-text");
    this.bubbleClose = document.getElementById("ai-bubble-close");
    this.closeBtn = document.getElementById("ai-close-btn");

    this.tabChatBtn = document.getElementById("tab-chat-btn");
    this.tabNotesBtn = document.getElementById("tab-notes-btn");
    this.panelChat = document.getElementById("ai-panel-chat");
    this.panelNotes = document.getElementById("ai-panel-notes");

    this.messagesList = document.getElementById("ai-messages-list");
    this.chatForm = document.getElementById("ai-chat-form");
    this.chatInput = document.getElementById("ai-chat-input");
    this.statusText = document.getElementById("ai-status-text");

    // Share Notes Elements
    this.notesForm = document.getElementById("share-notes-form");
    this.noteFileInput = document.getElementById("note-file-input");
    this.fileDropLabel = document.getElementById("file-drop-label");
    this.progressWrap = document.getElementById("note-upload-progress-wrap");
    this.progressBar = document.getElementById("note-upload-progress-bar");
    this.noteFeedback = document.getElementById("note-status-feedback");
    this.noteSubmitBtn = document.getElementById("note-submit-btn");

    this.portfolioData = window.DEFAULT_PORTFOLIO_DATA;
    this.init();
  }

  setPortfolioData(data) {
    this.portfolioData = data;
  }

  init() {
    // Initial greeting wave stops after 3 seconds
    setTimeout(() => {
      if (this.avatarBtn.classList.contains("state-wave")) {
        this.setMood("idle");
      }
    }, 3200);

    // Welcome message inside chat
    this.appendBotMessage(
      "Hi! I'm Aria, Kavya's AI assistant. Ask me about Kavya's Generative AI projects, technical skills, GitHub links, or click 'Share Notes' above to send her study notes!",
      [
        { label: "View Projects", action: () => this.navigateTo("#projects") },
        { label: "Share Notes", action: () => this.switchTab("notes") }
      ]
    );

    // Toggle chat on avatar or bubble click
    this.avatarBtn.addEventListener("click", () => {
      this.setMood("happy");
      this.toggleChat(true);
      setTimeout(() => this.setMood("idle"), 1400);
    });

    this.speechBubble.addEventListener("click", (e) => {
      if (e.target === this.bubbleClose) return;
      this.setMood("happy");
      this.toggleChat(true);
      setTimeout(() => this.setMood("idle"), 1400);
    });

    this.bubbleClose.addEventListener("click", (e) => {
      e.stopPropagation();
      this.speechBubble.classList.add("hidden");
    });

    this.closeBtn.addEventListener("click", () => this.toggleChat(false));

    // Tab switching
    this.tabChatBtn.addEventListener("click", () => this.switchTab("chat"));
    this.tabNotesBtn.addEventListener("click", () => this.switchTab("notes"));

    // Quick prompt chips
    document.querySelectorAll(".chip-btn").forEach((chip) => {
      chip.addEventListener("click", () => {
        const prompt = chip.getAttribute("data-prompt");
        this.handleUserQuery(prompt);
      });
    });

    // Chat form submit
    this.chatForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = this.chatInput.value.trim();
      if (!text) return;
      this.chatInput.value = "";
      this.handleUserQuery(text);
    });

    // Share Notes file selection & validation
    this.noteFileInput.addEventListener("change", () => this.validateSelectedFile());
    this.notesForm.addEventListener("submit", (e) => this.handleShareNotesSubmit(e));
  }

  setMood(state) {
    this.avatarBtn.classList.remove("state-wave", "state-happy", "state-thinking");
    if (state !== "idle") {
      this.avatarBtn.classList.add(`state-${state}`);
    }
    this.statusText.textContent =
      state === "thinking" ? "Thinking..." : "Online & ready to help";
  }

  toggleChat(open) {
    if (open) {
      this.chatWindow.classList.remove("hidden");
      this.speechBubble.classList.add("hidden");
    } else {
      this.chatWindow.classList.add("hidden");
    }
  }

  switchTab(tab) {
    const isChat = tab === "chat";
    this.tabChatBtn.classList.toggle("active", isChat);
    this.tabNotesBtn.classList.toggle("active", !isChat);
    this.tabChatBtn.setAttribute("aria-pressed", String(isChat));
    this.tabNotesBtn.setAttribute("aria-pressed", String(!isChat));
    this.panelChat.classList.toggle("hidden", !isChat);
    this.panelNotes.classList.toggle("hidden", isChat);
  }

  navigateTo(hash) {
    const target = document.querySelector(hash);
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  }

  appendUserMessage(text) {
    const div = document.createElement("div");
    div.className = "msg-bubble msg-user";
    div.textContent = text;
    this.messagesList.appendChild(div);
    this.messagesList.scrollTop = this.messagesList.scrollHeight;
  }

  appendBotMessage(text, actions = []) {
    const div = document.createElement("div");
    div.className = "msg-bubble msg-bot";

    const p = document.createElement("p");
    p.textContent = text;
    div.appendChild(p);

    if (actions.length > 0) {
      const btnRow = document.createElement("div");
      btnRow.className = "msg-action-links";
      actions.forEach((act) => {
        if (act.href) {
          const a = document.createElement("a");
          a.className = "msg-action-btn";
          a.href = act.href;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.textContent = act.label;
          btnRow.appendChild(a);
        } else {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "msg-action-btn";
          btn.textContent = act.label;
          btn.addEventListener("click", act.action);
          btnRow.appendChild(btn);
        }
      });
      div.appendChild(btnRow);
    }

    this.messagesList.appendChild(div);
    this.messagesList.scrollTop = this.messagesList.scrollHeight;
  }

  async handleUserQuery(query) {
    this.appendUserMessage(query);
    this.setMood("thinking");

    try {
      // Attempt serverless LLM endpoint first (keeps API keys 100% hidden)
      const res = await fetch(window.APP_CONFIG.API_ENDPOINTS.CHAT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: query,
          portfolioContext: {
            projects: this.portfolioData.projects.filter((p) => p.status === "completed"),
            skills: this.portfolioData.skills,
            certifications: this.portfolioData.certifications
          }
        })
      });

      if (res.ok) {
        const data = await res.json();
        this.setMood("happy");
        this.appendBotMessage(data.reply, this.getContextualActions(query));
        setTimeout(() => this.setMood("idle"), 1500);
        return;
      }
    } catch (_) {
      // Graceful local portfolio intelligence when running statically without Vercel dev server
    }

    // Deterministic Portfolio Assistant Engine (works offline/locally with zero latency)
    await new Promise((r) => setTimeout(r, 550));
    const response = this.generateLocalPortfolioReply(query);
    this.setMood("happy");
    this.appendBotMessage(response.text, response.actions);
    setTimeout(() => this.setMood("idle"), 1500);
  }

  getContextualActions(query) {
    const q = query.toLowerCase();
    if (q.includes("project")) return [{ label: "Go to Projects", action: () => this.navigateTo("#projects") }];
    if (q.includes("cert") || q.includes("doc")) return [{ label: "View Certifications", action: () => this.navigateTo("#certifications") }];
    if (q.includes("note") || q.includes("share")) return [{ label: "Open Share Notes", action: () => this.switchTab("notes") }];
    if (q.includes("github")) return [{ label: "Open GitHub", href: window.APP_CONFIG.PROFILE.github }];
    return [];
  }

  generateLocalPortfolioReply(query) {
    const q = query.toLowerCase();
    const completedProjects = this.portfolioData.projects.filter((p) => p.status === "completed");

    if (q.includes("who") || q.includes("introduce") || q.includes("kavya") || q.includes("about")) {
      return {
        text: "Kavya is an aspiring Generative AI Developer and Web Developer passionate about building LLM applications, RAG pipelines, and clean, responsive full-stack web experiences. She is actively seeking Generative AI and Software Engineering internships!",
        actions: [
          { label: "About Section", action: () => this.navigateTo("#about") },
          { label: "Contact Kavya", action: () => this.navigateTo("#contact") }
        ]
      };
    }

    if (q.includes("skill") || q.includes("stack") || q.includes("python") || q.includes("java")) {
      const core = this.portfolioData.skills.filter((s) => s.type === "core").map((s) => s.name).join(", ");
      const tools = this.portfolioData.skills.filter((s) => s.type === "tool").map((s) => s.name).slice(0, 4).join(", ");
      return {
        text: `Kavya's core languages are ${core}. On the AI & tooling side, she builds with ${tools}, and more.`,
        actions: [{ label: "Explore Skills", action: () => this.navigateTo("#skills") }]
      };
    }

    if (q.includes("project") || q.includes("rag") || q.includes("sql") || q.includes("build")) {
      const titles = completedProjects.map((p) => `• ${p.title}`).join("\n");
      return {
        text: `Kavya showcases ${completedProjects.length} completed projects:\n${titles}\nEach includes a live demo, GitHub repo, and PDF documentation!`,
        actions: [{ label: "Jump to Projects", action: () => this.navigateTo("#projects") }]
      };
    }

    if (q.includes("github") || q.includes("repo") || q.includes("code")) {
      return {
        text: "You can inspect Kavya's source code on GitHub or open any project card's GitHub link directly.",
        actions: [
          { label: "Visit GitHub Profile", href: window.APP_CONFIG.PROFILE.github },
          { label: "See Project Repos", action: () => this.navigateTo("#projects") }
        ]
      };
    }

    if (q.includes("cert") || q.includes("doc") || q.includes("pdf") || q.includes("resume")) {
      return {
        text: `Kavya holds ${this.portfolioData.certifications.length} verified certifications in Generative AI, Google Cloud, and SQL. You can preview or download any certificate or project PDF directly!`,
        actions: [
          { label: "View Certifications", action: () => this.navigateTo("#certifications") },
          { label: "Project Docs", action: () => this.navigateTo("#projects") }
        ]
      };
    }

    if (q.includes("note") || q.includes("upload") || q.includes("share")) {
      return {
        text: "You can share PDF, DOCX, or TXT notes directly with Kavya using the Share Notes tab!",
        actions: [{ label: "Open Share Notes", action: () => this.switchTab("notes") }]
      };
    }

    return {
      text: "I can introduce Kavya, walk you through her completed Generative AI & Web projects, show her certifications/PDF docs, or help you share notes with her. Where would you like to go?",
      actions: [
        { label: "Projects", action: () => this.navigateTo("#projects") },
        { label: "Skills", action: () => this.navigateTo("#skills") },
        { label: "Share Notes", action: () => this.switchTab("notes") }
      ]
    };
  }

  /* ========================================================================
     SHARE NOTES FEATURE — VALIDATION & BACKEND UPLOAD
     ======================================================================== */
  validateSelectedFile() {
    const file = this.noteFileInput.files[0];
    this.noteFeedback.textContent = "";
    this.noteFeedback.className = "form-feedback";

    if (!file) {
      this.fileDropLabel.textContent = "📎 Click to select PDF, DOCX, or TXT (Max 5MB)";
      return null;
    }

    const allowedExtensions = ["pdf", "docx", "txt"];
    const ext = file.name.split(".").pop().toLowerCase();
    const maxBytes = 5 * 1024 * 1024; // 5MB

    if (!allowedExtensions.includes(ext)) {
      this.noteFeedback.textContent = "Invalid file type. Only PDF, DOCX, and TXT files are accepted.";
      this.noteFeedback.classList.add("error");
      this.noteFileInput.value = "";
      this.fileDropLabel.textContent = "📎 Click to select PDF, DOCX, or TXT (Max 5MB)";
      return null;
    }

    if (file.size > maxBytes) {
      this.noteFeedback.textContent = "File exceeds the 5MB size limit. Please choose a smaller document.";
      this.noteFeedback.classList.add("error");
      this.noteFileInput.value = "";
      this.fileDropLabel.textContent = "📎 Click to select PDF, DOCX, or TXT (Max 5MB)";
      return null;
    }

    this.fileDropLabel.textContent = `✅ ${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
    return file;
  }

  async handleShareNotesSubmit(e) {
    e.preventDefault();
    const visitorName = document.getElementById("note-visitor-name").value.trim();
    const message = document.getElementById("note-visitor-msg").value.trim();
    const file = this.validateSelectedFile();

    if (!visitorName || !message || !file) {
      this.noteFeedback.textContent = "Please enter your name, a short message, and select a valid PDF, DOCX, or TXT file.";
      this.noteFeedback.classList.add("error");
      return;
    }

    this.noteSubmitBtn.disabled = true;
    this.setMood("thinking");
    this.progressWrap.classList.remove("hidden");
    this.progressBar.style.width = "30%";
    this.noteFeedback.textContent = "Encrypting & uploading notes to Kavya's private vault...";
    this.noteFeedback.className = "form-feedback";

    try {
      // Read file as Base64 for serverless validation & private bucket storage
      const base64Data = await this.fileToBase64(file);
      this.progressBar.style.width = "65%";

      const response = await fetch(window.APP_CONFIG.API_ENDPOINTS.SHARE_NOTES, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visitorName,
          message,
          fileName: file.name,
          mimeType: file.type || "application/octet-stream",
          fileSize: file.size,
          fileBase64: base64Data
        })
      });

      const result = await response.json();

      // Strictly verify backend confirmation before claiming delivery
      if (!response.ok || !result.success) {
        throw new Error(result.error || "Server rejected the file upload. Verify backend configuration.");
      }

      this.progressBar.style.width = "100%";
      this.setMood("happy");
      this.noteFeedback.textContent = "Notes securely delivered to Kavya! Only she can access them.";
      this.noteFeedback.classList.add("success");
      this.notesForm.reset();
      this.fileDropLabel.textContent = "📎 Click to select PDF, DOCX, or TXT (Max 5MB)";

      setTimeout(() => {
        this.progressWrap.classList.add("hidden");
        this.progressBar.style.width = "0%";
        this.setMood("idle");
      }, 2500);
    } catch (err) {
      // Never pretend the file was delivered on error
      this.progressWrap.classList.add("hidden");
      this.progressBar.style.width = "0%";
      this.setMood("idle");
      this.noteFeedback.textContent = `Upload failed: ${err.message}`;
      this.noteFeedback.classList.add("error");
    } finally {
      this.noteSubmitBtn.disabled = false;
    }
  }

  fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result.split(",")[1];
        resolve(base64);
      };
      reader.onerror = () => reject(new Error("Could not read file from device."));
      reader.readAsDataURL(file);
    });
  }
}

window.MiniAIAssistant = MiniAIAssistant;
