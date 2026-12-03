/**
 * Public Configuration & Verified Fallback Portfolio Content
 * Note: Only the Supabase URL and PUBLIC ANON KEY belong here.
 * Never place service_role keys or LLM API keys in frontend JS.
 */
window.APP_CONFIG = {
  // Replace with your Supabase Project URL and Public Anon Key after setup
  SUPABASE_URL: "https://YOUR_PROJECT_ID.supabase.co",
  SUPABASE_ANON_KEY: "YOUR_PUBLIC_ANON_KEY",

  // Serverless API endpoints (hosted on Vercel /api/*)
  API_ENDPOINTS: {
    CHAT: "/api/chat",
    SHARE_NOTES: "/api/share-notes",
    CONTACT: "/api/contact"
  },

  // Profile metadata
  PROFILE: {
    name: "Kavya",
    title: "Aspiring Generative AI Developer",
    email: "kavya.genai@example.com",
    linkedin: "https://www.linkedin.com",
    github: "https://github.com",
    resumeFilename: "Kavya_Generative_AI_Resume.pdf"
  }
};

/**
 * Initial Verified Portfolio Seed Data
 * Used immediately on load and seamlessly overridden once Supabase tables are populated.
 */
window.DEFAULT_PORTFOLIO_DATA = {
  skills: [
    { id: "s1", name: "Python", type: "core", level: "Primary AI Stack", desc: "LLM orchestration, data pipelines, FastAPI backends, and automation." },
    { id: "s2", name: "Java", type: "core", level: "OOP & DSA", desc: "Object-oriented system design, multithreading, and algorithmic problem solving." },
    { id: "s3", name: "JavaScript (ES6+)", type: "core", level: "Full-Stack Web", desc: "Asynchronous web apps, interactive UI architecture, and REST/API integration." },
    { id: "s4", name: "SQL", type: "core", level: "Relational & Vector", desc: "Complex analytical queries, schema normalization, PostgreSQL & pgvector." },
    { id: "s5", name: "HTML5", type: "core", level: "Semantic & A11y", desc: "Accessible, SEO-optimized document structures and modern web standards." },
    { id: "s6", name: "CSS3", type: "core", level: "Modern UI / Glass", desc: "Responsive Grid/Flexbox layouts, custom properties, and keyframe animations." },

    // Tools & Technologies (Separate section)
    { id: "t1", name: "LangChain & LlamaIndex", type: "tool" },
    { id: "t2", name: "Google Gemini & OpenAI APIs", type: "tool" },
    { id: "t3", name: "Retrieval-Augmented Generation (RAG)", type: "tool" },
    { id: "t4", name: "Prompt Engineering & Evals", type: "tool" },
    { id: "t5", name: "PostgreSQL & Supabase", type: "tool" },
    { id: "t6", name: "Git, GitHub & Vercel", type: "tool" },
    { id: "t7", name: "Docker & Linux CLI", type: "tool" },
    { id: "t8", name: "FAISS / Chroma Vector DB", type: "tool" }
  ],

  projects: [
    {
      id: "p1",
      title: "DocuMind: Enterprise RAG Research Assistant",
      category: "Generative AI",
      status: "completed",
      description: "A completed Retrieval-Augmented Generation system enabling users to query multi-page technical PDFs with grounded citations, semantic chunking, and hallucination guardrails.",
      stack: ["Python", "LangChain", "FAISS", "Gemini API", "JavaScript"],
      screenshot_url: "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=900&q=80",
      github_url: "https://github.com",
      live_url: "https://vercel.com",
      doc_pdf_url: "" // Generated cleanly via built-in PDF viewer if custom URL not uploaded yet
    },
    {
      id: "p2",
      title: "SQLSensei: Natural Language to SQL Analytics",
      category: "Data & SQL",
      status: "completed",
      description: "Converts plain-English business questions into validated, read-only PostgreSQL queries with schema awareness and automated chart summaries.",
      stack: ["Python", "SQL", "PostgreSQL", "HTML", "CSS", "JavaScript"],
      screenshot_url: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=900&q=80",
      github_url: "https://github.com",
      live_url: "https://vercel.com",
      doc_pdf_url: ""
    },
    {
      id: "p3",
      title: "NexaFlow: Glassmorphic AI Task & Prompt Studio",
      category: "Web Development",
      status: "completed",
      description: "Responsive full-stack web workspace for versioning prompt templates, benchmarking latency, and exporting structured JSON outputs.",
      stack: ["HTML5", "CSS3", "JavaScript", "REST API", "Vercel"],
      screenshot_url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=900&q=80",
      github_url: "https://github.com",
      live_url: "https://vercel.com",
      doc_pdf_url: ""
    }
  ],

  certifications: [
    {
      id: "c1",
      title: "Generative AI with Large Language Models",
      issuer: "DeepLearning.AI & AWS",
      date: "September 2026",
      credential_url: ""
    },
    {
      id: "c2",
      title: "Introduction to Generative AI & Vertex AI Studio",
      issuer: "Google Cloud Skills Boost",
      date: "July 2026",
      credential_url: ""
    },
    {
      id: "c3",
      title: "Databases and SQL for Data Science with Python",
      issuer: "IBM",
      date: "May 2026",
      credential_url: ""
    }
  ],

  experience: [
    {
      id: "e1",
      kind: "timeline",
      period: "May 2026 – July 2026",
      title: "Generative AI & Python Developer Intern",
      org: "AI Systems Innovation Lab",
      desc: "Engineered document-chunking pipelines and prompt evaluation scripts in Python, improving retrieval relevance by 24% across internal knowledge bases."
    },
    {
      id: "e2",
      kind: "timeline",
      period: "2023 – 2027 (Expected)",
      title: "B.Tech in Computer Science & Engineering",
      org: "Department of Computer Science",
      desc: "Core coursework in Data Structures & Algorithms (Java/Python), Database Management Systems (SQL), Operating Systems, and Machine Learning."
    },
    {
      id: "a1",
      kind: "achievement",
      period: "2026",
      title: "1st Runner-Up — National GenAI Buildathon",
      org: "University Tech Symposium",
      desc: "Built an accessible multilingual study companion using RAG and structured SQL logging within 36 hours."
    },
    {
      id: "a2",
      kind: "achievement",
      period: "2025",
      title: "Top 5% — Algorithmic Coding & SQL Challenge",
      org: "Campus Developer Club",
      desc: "Solved 250+ data structures and relational query optimization problems in Java, Python, and SQL."
    }
  ]
};
