/**
 * Vercel Serverless Function: /api/contact
 * Stores validated contact form submissions securely in PostgreSQL.
 */
import { createClient } from "@supabase/supabase-js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  const { name, email, subject, message } = req.body || {};
  if (!name || !email || !subject || !message) {
    return res.status(400).json({ success: false, error: "All fields are required." });
  }

  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(500).json({
      success: false,
      error: "Backend database not configured yet. Please add Supabase environment variables."
    });
  }

  try {
    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const { error } = await supabaseAdmin.from("contact_messages").insert([
      {
        name: String(name).slice(0, 100),
        email: String(email).slice(0, 120),
        subject: String(subject).slice(0, 150),
        message: String(message).slice(0, 2000)
      }
    ]);

    if (error) throw new Error(error.message);
    return res.status(200).json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}
