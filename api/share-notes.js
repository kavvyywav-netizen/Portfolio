/**
 * Vercel Serverless Function: /api/share-notes
 * Validates file type (PDF, DOCX, TXT) and size (<= 5MB) server-side,
 * uploads the document into a PRIVATE Supabase Storage bucket using the
 * server-only SUPABASE_SERVICE_ROLE_KEY, and logs metadata in `visitor_notes`.
 */
import { createClient } from "@supabase/supabase-js";

const ALLOWED_EXTENSIONS = new Set(["pdf", "docx", "txt"]);
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(500).json({
      success: false,
      error: "Server storage credentials are not configured yet."
    });
  }

  try {
    const { visitorName, message, fileName, mimeType, fileSize, fileBase64 } = req.body || {};

    if (!visitorName || !message || !fileName || !fileBase64) {
      return res.status(400).json({ success: false, error: "Missing required fields." });
    }

    const ext = String(fileName).split(".").pop().toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return res.status(400).json({ success: false, error: "Only PDF, DOCX, and TXT files are allowed." });
    }

    const buffer = Buffer.from(fileBase64, "base64");
    if (buffer.length > MAX_FILE_BYTES || Number(fileSize) > MAX_FILE_BYTES) {
      return res.status(400).json({ success: false, error: "File exceeds 5MB limit." });
    }

    // Initialize admin client on the server ONLY
    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const safeFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `${Date.now()}_${safeFileName}`;

    const { error: uploadError } = await supabaseAdmin.storage
      .from("private-visitor-notes")
      .upload(storagePath, buffer, {
        contentType: mimeType || "application/octet-stream",
        upsert: false
      });

    if (uploadError) {
      throw new Error(uploadError.message);
    }

    const { error: dbError } = await supabaseAdmin.from("visitor_notes").insert([
      {
        visitor_name: visitorName.slice(0, 80),
        message: message.slice(0, 500),
        file_name: safeFileName,
        file_size: buffer.length,
        storage_path: storagePath
      }
    ]);

    if (dbError) {
      // Rollback storage object if database insert fails
      await supabaseAdmin.storage.from("private-visitor-notes").remove([storagePath]);
      throw new Error(dbError.message);
    }

    return res.status(200).json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message || "Internal upload error" });
  }
}
