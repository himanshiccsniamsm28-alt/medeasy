import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

// Audio TTS requires v1beta endpoint
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const ALLOWED_IMAGE_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
]);

const LANGUAGE_META: Record<string, { name: string; bcp47: string }> = {
  en: { name: "English", bcp47: "en-IN" },
  hi: { name: "Hindi (Devanagari script)", bcp47: "hi-IN" },
  bn: { name: "Bengali (Bangla script)", bcp47: "bn-IN" },
  ta: { name: "Tamil (Tamil script)", bcp47: "ta-IN" },
  te: { name: "Telugu (Telugu script)", bcp47: "te-IN" },
  mr: { name: "Marathi (Devanagari script)", bcp47: "mr-IN" },
  gu: { name: "Gujarati (Gujarati script)", bcp47: "gu-IN" },
  pa: { name: "Punjabi (Gurmukhi script)", bcp47: "pa-IN" },
};

function getLanguageInfo(code: unknown): { code: string; name: string; bcp47: string } {
  const key = typeof code === "string" && code in LANGUAGE_META ? code : "hi";
  return { code: key, ...LANGUAGE_META[key] };
}

function extractApiError(err: unknown): { status: number; message: string } {
  const e = err as { status?: number; message?: string; error?: { code?: number; message?: string } };
  const rawMessage = e?.error?.message || e?.message || "An unexpected server error occurred.";
  const status = Number(e?.status || e?.error?.code || 500);
  if (rawMessage.includes("API_KEY_INVALID") || rawMessage.includes("API key not valid")) {
    return {
      status: 400,
      message: "Gemini API key is not valid. Please check your key in Settings > Secrets.",
    };
  }
  if (rawMessage.includes("PERMISSION_DENIED") || status === 403) {
    return {
      status: 403,
      message: "Access denied by the AI service. Please verify your API key in Settings > Secrets.",
    };
  }
  if (rawMessage.includes("RESOURCE_EXHAUSTED") || status === 429) {
    return {
      status: 429,
      message: "AI request limit reached right now. Please wait a moment and try again.",
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage,
  };
}

function ensureApiKey(res: express.Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: "AI service is not configured. Please add GEMINI_API_KEY in Settings > Secrets.",
    });
    return false;
  }
  return true;
}

const app = express();
app.use(express.json({ limit: "15mb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

app.post("/api/scan-prescription", async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const body = req.body ?? {};
    const rawBase64 = typeof body.imageBase64 === "string" ? body.imageBase64.trim() : "";
    const rawMime = typeof body.mimeType === "string" ? body.mimeType.trim().toLowerCase() : "image/jpeg";
    const normalizedMime = rawMime === "image/jpg" ? "image/jpeg" : rawMime;
    const langInfo = getLanguageInfo(body.language);

    if (!rawBase64) {
      res.status(400).json({ error: "Please upload or capture a prescription image." });
      return;
    }
    if (!ALLOWED_IMAGE_MIME.has(rawMime)) {
      res.status(400).json({ error: "Unsupported image format. Please use JPG, PNG, or WebP." });
      return;
    }

    const cleanedBase64 = rawBase64.includes(",") ? rawBase64.split(",")[1] : rawBase64;
    if (cleanedBase64.length > 14_000_000) {
      res.status(413).json({ error: "Image is too large. Please upload an image under 10 MB." });
      return;
    }

    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      store: false,
      system_instruction:
        `You are a careful medical prescription OCR assistant for MedEasy, helping rural and elderly patients in India. ` +
        `ABSOLUTE SAFETY RULES:\n` +
        `1. NEVER guess, invent, or autocomplete illegible medicine names, dosages, frequencies, or durations.\n` +
        `2. If ANY part of a medicine name, dosage, frequency, or duration is smudged, faded, ambiguous, cut off, or hard to read, set that specific field to exactly 'NEEDS VERIFICATION', set needsVerification to true, and clearly explain why in unclearReason.\n` +
        `3. Do NOT assume missing food timing or duration.\n` +
        `4. Never recommend changing, stopping, or substituting prescribed medication.\n` +
        `5. Provide simple everyday explanations in English AND in ${langInfo.name}. Populate summaryHi, spokenScriptHi, and plainExplanationHi using ${langInfo.name} so the patient reads and hears it in their chosen regional language.\n` +
        `6. If the image is NOT a prescription or contains no readable medicines, return an empty medicines array and explain clearly in warnings.`,
      input: [
        {
          type: "image",
          mime_type: normalizedMime,
          data: cleanedBase64,
        },
        {
          type: "text",
          text: `Read this prescription image carefully. Extract every medicine line in structured format. Mark any smudged, unclear, or missing field strictly as 'NEEDS VERIFICATION'. Translate clear instructions into simple English and simple ${langInfo.name}.`,
        },
      ],
      generation_config: { thinking_level: "low" },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            clinicName: { type: "string" },
            doctorName: { type: "string" },
            patientName: { type: "string" },
            prescriptionDate: { type: "string" },
            rawText: { type: "string" },
            isSampleDocument: { type: "boolean" },
            summaryEn: { type: "string" },
            summaryHi: { type: "string" },
            spokenScriptEn: { type: "string" },
            spokenScriptHi: { type: "string" },
            warnings: { type: "array", items: { type: "string" } },
            medicines: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  medicine: { type: "string" },
                  dosage: { type: "string" },
                  frequency: { type: "string" },
                  duration: { type: "string" },
                  timingNote: { type: "string" },
                  activeIngredientHint: { type: "string" },
                  needsVerification: { type: "boolean" },
                  unclearReason: { type: "string" },
                  plainExplanationEn: { type: "string" },
                  plainExplanationHi: { type: "string" },
                },
                required: [
                  "medicine",
                  "dosage",
                  "frequency",
                  "duration",
                  "timingNote",
                  "activeIngredientHint",
                  "needsVerification",
                  "unclearReason",
                  "plainExplanationEn",
                  "plainExplanationHi",
                ],
              },
            },
          },
          required: [
            "clinicName",
            "doctorName",
            "patientName",
            "prescriptionDate",
            "rawText",
            "isSampleDocument",
            "summaryEn",
            "summaryHi",
            "spokenScriptEn",
            "spokenScriptHi",
            "warnings",
            "medicines",
          ],
        },
      },
    });

    const jsonStr = interaction.output_text?.trim();
    if (!jsonStr) {
      res.status(502).json({ error: "Could not read a valid response from the AI service." });
      return;
    }
    res.json(JSON.parse(jsonStr));
  } catch (err) {
    const { status, message } = extractApiError(err);
    console.error("Error in /api/scan-prescription:", message);
    res.status(status).json({ error: message });
  }
});

// NEW: Read medicine strip, carton box, or bottle photo to extract name & printed expiry date
app.post("/api/scan-expiry", async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const body = req.body ?? {};
    const rawBase64 = typeof body.imageBase64 === "string" ? body.imageBase64.trim() : "";
    const rawMime = typeof body.mimeType === "string" ? body.mimeType.trim().toLowerCase() : "image/jpeg";
    const normalizedMime = rawMime === "image/jpg" ? "image/jpeg" : rawMime;
    const langInfo = getLanguageInfo(body.language);

    if (!rawBase64) {
      res.status(400).json({ error: "Please upload or capture a photo of the medicine pack." });
      return;
    }
    if (!ALLOWED_IMAGE_MIME.has(rawMime)) {
      res.status(400).json({ error: "Unsupported image format. Please use JPG, PNG, or WebP." });
      return;
    }

    const cleanedBase64 = rawBase64.includes(",") ? rawBase64.split(",")[1] : rawBase64;
    if (cleanedBase64.length > 14_000_000) {
      res.status(413).json({ error: "Image is too large. Please upload an image under 10 MB." });
      return;
    }

    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      store: false,
      system_instruction:
        `You are a careful medicine packaging reader for MedEasy. Your job is to read the printed medicine name, strength, manufacturing date (MFG), expiry date (EXP / Use By), batch number, and packaging unit from a photo of a medicine strip, box, or bottle.\n` +
        `ABSOLUTE SAFETY RULES:\n` +
        `1. NEVER guess or invent an expiry date or medicine name.\n` +
        `2. If the printed EXP / expiry date is blurry, cut off, reflective, or missing, return expiryDate as "" and rawExpiryText as "NEEDS VERIFICATION", and set needsVerification to true.\n` +
        `3. When only month and year are printed (e.g., "03/2027" or "AUG 27"), convert expiryDate to the LAST day of that month in YYYY-MM-DD format (e.g., "2027-03-31" or "2027-08-31").\n` +
        `4. Guess unit strictly from packaging ("tablets", "capsules", "ml", "sachets", "bottle"). Default to "tablets" only if pills/blister strip are visible.\n` +
        `5. Write noteLocal in simple ${langInfo.name} explaining what was read and reminding the patient to confirm the foil/box stamp before taking.`,
      input: [
        {
          type: "image",
          mime_type: normalizedMime,
          data: cleanedBase64,
        },
        {
          type: "text",
          text: `Read the medicine name, strength, EXP date, MFG date, and batch number from this medicine pack photo. Provide noteEn in English and noteLocal in ${langInfo.name}.`,
        },
      ],
      generation_config: { thinking_level: "low" },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            name: { type: "string" },
            rawExpiryText: { type: "string" },
            expiryDate: { type: "string" },
            mfgDate: { type: "string" },
            batchNumber: { type: "string" },
            unit: {
              type: "string",
              enum: ["tablets", "capsules", "ml", "sachets", "bottle"],
            },
            estimatedQuantity: { type: "integer" },
            needsVerification: { type: "boolean" },
            noteEn: { type: "string" },
            noteLocal: { type: "string" },
          },
          required: [
            "name",
            "rawExpiryText",
            "expiryDate",
            "mfgDate",
            "batchNumber",
            "unit",
            "estimatedQuantity",
            "needsVerification",
            "noteEn",
            "noteLocal",
          ],
        },
      },
    });

    const jsonStr = interaction.output_text?.trim();
    if (!jsonStr) {
      res.status(502).json({ error: "Could not read details from the medicine pack photo." });
      return;
    }
    res.json(JSON.parse(jsonStr));
  } catch (err) {
    const { status, message } = extractApiError(err);
    console.error("Error in /api/scan-expiry:", message);
    res.status(status).json({ error: message });
  }
});

app.post("/api/simplify", async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const body = req.body ?? {};
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const langInfo = getLanguageInfo(body.language);
    if (!text || text.length > 4000) {
      res.status(400).json({ error: "Please enter medical text (up to 4,000 characters) to simplify." });
      return;
    }

    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      store: false,
      system_instruction:
        `You explain medical prescriptions and medical terms in simple, warm, everyday language for elderly patients and families in India. ` +
        `Do NOT change the medical meaning. Do NOT diagnose, prescribe, or suggest changing any dose. ` +
        `If any abbreviation, word, or dosage is unclear, explicitly say it must be confirmed with a doctor or pharmacist. ` +
        `Write simpleHindi, spokenScriptHi, confirmationNoteHi, and each term's meaningHi in simple ${langInfo.name}.`,
      input: `Explain this prescription instruction clearly in simple English and simple ${langInfo.name}:\n\n"${text}"`,
      generation_config: { thinking_level: "minimal" },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            simpleEnglish: { type: "string" },
            simpleHindi: { type: "string" },
            spokenScriptEn: { type: "string" },
            spokenScriptHi: { type: "string" },
            needsDoctorConfirmation: { type: "boolean" },
            confirmationNoteEn: { type: "string" },
            confirmationNoteHi: { type: "string" },
            terms: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  term: { type: "string" },
                  meaningEn: { type: "string" },
                  meaningHi: { type: "string" },
                },
                required: ["term", "meaningEn", "meaningHi"],
              },
            },
          },
          required: [
            "simpleEnglish",
            "simpleHindi",
            "spokenScriptEn",
            "spokenScriptHi",
            "needsDoctorConfirmation",
            "confirmationNoteEn",
            "confirmationNoteHi",
            "terms",
          ],
        },
      },
    });

    const jsonStr = interaction.output_text?.trim();
    if (!jsonStr) {
      res.status(502).json({ error: "No explanation returned from AI service." });
      return;
    }
    res.json(JSON.parse(jsonStr));
  } catch (err) {
    const { status, message } = extractApiError(err);
    console.error("Error in /api/simplify:", message);
    res.status(status).json({ error: message });
  }
});

app.post("/api/safety-check", async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const body = req.body ?? {};
    const items = Array.isArray(body.medicines) ? body.medicines.slice(0, 60) : [];
    const langInfo = getLanguageInfo(body.language);
    if (items.length === 0) {
      res.status(400).json({ error: "No medicines provided for safety check." });
      return;
    }

    const sanitized = items.map((m: Record<string, unknown>) => ({
      prescriptionLabel: String(m.prescriptionLabel ?? "").slice(0, 120),
      medicine: String(m.medicine ?? "").slice(0, 120),
      dosage: String(m.dosage ?? "").slice(0, 80),
      frequency: String(m.frequency ?? "").slice(0, 80),
      duration: String(m.duration ?? "").slice(0, 80),
      activeIngredientHint: String(m.activeIngredientHint ?? "").slice(0, 120),
      needsVerification: Boolean(m.needsVerification),
    }));

    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      store: false,
      system_instruction:
        `You are a medication safety review helper for MedEasy. ONLY flag items for double-checking with a doctor or pharmacist. ` +
        `NEVER diagnose, prescribe, or advise changing/stopping any medicine. ` +
        `Write summaryHi, titleHi, and detailHi in simple ${langInfo.name}.`,
      input: `Review this patient's medicine list strictly for unclear names, missing dosages, possible duplicate active ingredients, and conflicting instructions:\n\n${JSON.stringify(sanitized, null, 2)}`,
      generation_config: { thinking_level: "low" },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            summaryEn: { type: "string" },
            summaryHi: { type: "string" },
            findings: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  severity: { type: "string", enum: ["high", "medium", "info"] },
                  category: {
                    type: "string",
                    enum: [
                      "unclear_name",
                      "missing_dosage",
                      "duplicate_ingredient",
                      "conflicting_instruction",
                    ],
                  },
                  titleEn: { type: "string" },
                  titleHi: { type: "string" },
                  detailEn: { type: "string" },
                  detailHi: { type: "string" },
                  affectedMedicines: { type: "array", items: { type: "string" } },
                },
                required: [
                  "severity",
                  "category",
                  "titleEn",
                  "titleHi",
                  "detailEn",
                  "detailHi",
                  "affectedMedicines",
                ],
              },
            },
          },
          required: ["summaryEn", "summaryHi", "findings"],
        },
      },
    });

    const jsonStr = interaction.output_text?.trim();
    if (!jsonStr) {
      res.status(502).json({ error: "No safety review returned from AI service." });
      return;
    }
    res.json(JSON.parse(jsonStr));
  } catch (err) {
    const { status, message } = extractApiError(err);
    console.error("Error in /api/safety-check:", message);
    res.status(status).json({ error: message });
  }
});

app.post("/api/tts", async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const body = req.body ?? {};
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const langInfo = getLanguageInfo(body.language);
    if (!text || text.length > 2500) {
      res.status(400).json({ error: "Please provide text (up to 2,500 characters) to read aloud." });
      return;
    }

    const interaction = await audioAi.interactions.create({
      model: "gemini-3.8-flash-lite-tts",
      store: false,
      input: [
        {
          type: "text",
          text,
          annotations: [
            {
              type: "speech_metadata",
              style: `Warm, calm, slow and clear healthcare helper speaking simple ${langInfo.name} for an elderly listener`,
            },
          ],
        },
      ],
      response_format: { type: "audio" },
      generation_config: {
        speech_config: [
          {
            language: langInfo.bcp47,
            voice: "Kore",
          },
        ],
      },
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: "Could not generate voice audio. Try device speech playback." });
      return;
    }

    res.json({
      audioBase64: audio.data,
      mimeType: "audio/wav",
    });
  } catch (err) {
    const { status, message } = extractApiError(err);
    console.error("Error in /api/tts:", message);
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`MedEasy server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start MedEasy server:", err);
  process.exit(1);
});
