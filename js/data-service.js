/**
 * Modular Data & Storage Layer
 * Connects to Supabase when configured, with automatic fallback to DEFAULT_PORTFOLIO_DATA
 * so the portfolio works out-of-the-box locally and after Vercel deployment.
 */
class PortfolioDataService {
  constructor() {
    const { SUPABASE_URL, SUPABASE_ANON_KEY } = window.APP_CONFIG;
    this.isConfigured =
      SUPABASE_URL &&
      !SUPABASE_URL.includes("YOUR_PROJECT_ID") &&
      SUPABASE_ANON_KEY &&
      !SUPABASE_ANON_KEY.includes("YOUR_PUBLIC_ANON_KEY");

    this.supabase = this.isConfigured
      ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
      : null;
  }

  async getPortfolioContent() {
    if (!this.supabase) {
      return structuredClone(window.DEFAULT_PORTFOLIO_DATA);
    }

    try {
      const [projectsRes, certsRes, skillsRes, expRes] = await Promise.all([
        this.supabase.from("projects").select("*").order("created_at", { ascending: false }),
        this.supabase.from("certifications").select("*").order("created_at", { ascending: false }),
        this.supabase.from("skills").select("*").order("created_at", { ascending: true }),
        this.supabase.from("experience").select("*").order("created_at", { ascending: false })
      ]);

      return {
        projects: projectsRes.data?.length ? projectsRes.data : window.DEFAULT_PORTFOLIO_DATA.projects,
        certifications: certsRes.data?.length ? certsRes.data : window.DEFAULT_PORTFOLIO_DATA.certifications,
        skills: skillsRes.data?.length ? skillsRes.data : window.DEFAULT_PORTFOLIO_DATA.skills,
        experience: expRes.data?.length ? expRes.data : window.DEFAULT_PORTFOLIO_DATA.experience
      };
    } catch (err) {
      console.warn("Falling back to default portfolio seed data:", err.message);
      return structuredClone(window.DEFAULT_PORTFOLIO_DATA);
    }
  }

  /**
   * Generates a clean, downloadable PDF blob on the fly if an admin hasn't uploaded
   * an external PDF file yet, ensuring zero broken links or fake buttons.
   */
  createGeneratedPdfBlobUrl(title, subtitle, bodyLines) {
    const sanitize = (str) => String(str || "").replace(/[()\\]/g, " ");
    const lines = [
      `BT /F1 18 Tf 50 770 Td (${sanitize(title)}) Tj ET`,
      `BT /F1 12 Tf 50 745 Td (${sanitize(subtitle)}) Tj ET`,
      ...bodyLines.map((line, idx) => `BT /F1 11 Tf 50 ${710 - idx * 20} Td (${sanitize(line)}) Tj ET`)
    ].join("\n");

    const pdfContent = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 820] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length ${lines.length} >> stream
${lines}
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000246 00000 n 
0000000${298 + lines.length} 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
${368 + lines.length}
%%EOF`;

    const blob = new Blob([pdfContent], { type: "application/pdf" });
    return URL.createObjectURL(blob);
  }
}

window.dataService = new PortfolioDataService();

