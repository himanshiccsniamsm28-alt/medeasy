import { useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  FileImage,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import type {
  ExtractedMedicine,
  FamilyMember,
  Language,
  MedicineReminder,
  PrescriptionRecord,
  ScanApiResponse,
  TimeSlot,
} from "../types/medeasy";
import { getCopy } from "../lib/i18n";
import { fileToCompressedBase64, SAMPLE_RX_URL, urlToBase64 } from "../lib/media";
import { isUnclearValue } from "../lib/safety";
import { todayISO } from "../lib/storage";
import { VoiceControls } from "./VoiceControls";

interface PrescriptionScannerProps {
  lang: Language;
  activeMember: FamilyMember;
  isOnline: boolean;
  preferOnlineVoice: boolean;
  voiceRate: number;
  onSavePrescription: (rx: PrescriptionRecord) => void;
  onCreateReminders: (reminders: MedicineReminder[]) => void;
}

function guessSlotsFromFreq(freq: string): TimeSlot[] {
  const f = freq.toLowerCase();
  if (f.includes("qid") || f.includes("four")) return ["morning", "afternoon", "evening", "night"];
  if (f.includes("tid") || f.includes("tds") || f.includes("three") || f.includes("thrice")) {
    return ["morning", "afternoon", "night"];
  }
  if (f.includes("bd") || f.includes("bid") || f.includes("twice") || f.includes("two")) {
    return ["morning", "night"];
  }
  if (f.includes("hs") || f.includes("bed") || f.includes("night")) return ["night"];
  return ["morning"];
}

function parseDurationDays(dur: string): number {
  const match = dur.match(/\d+/);
  return match ? Math.max(1, Math.min(365, Number(match[0]))) : 5;
}

export function PrescriptionScanner({
  lang,
  activeMember,
  isOnline,
  preferOnlineVoice,
  voiceRate,
  onSavePrescription,
  onCreateReminders,
}: PrescriptionScannerProps) {
  const copy = getCopy(lang);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [imageBase64, setImageBase64] = useState<string>("");
  const [mimeType, setMimeType] = useState<string>("image/jpeg");
  const [isSample, setIsSample] = useState(false);

  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [result, setResult] = useState<ScanApiResponse | null>(null);
  const [editableMeds, setEditableMeds] = useState<ExtractedMedicine[]>([]);
  const [userConfirmed, setUserConfirmed] = useState(false);
  const [rxTitle, setRxTitle] = useState("");

  const resetAll = () => {
    setPreviewUrl("");
    setImageBase64("");
    setResult(null);
    setEditableMeds([]);
    setUserConfirmed(false);
    setError("");
    setSuccessMsg("");
    setIsSample(false);
    setRxTitle("");
  };

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    setSuccessMsg("");
    setResult(null);
    setEditableMeds([]);
    setUserConfirmed(false);
    setIsSample(false);
    try {
      const processed = await fileToCompressedBase64(file);
      setPreviewUrl(processed.dataUrl);
      setImageBase64(processed.base64);
      setMimeType(processed.mimeType);
      setRxTitle(`Prescription · ${todayISO()}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read image file.");
    }
  };

  const handleLoadSample = async () => {
    setError("");
    setSuccessMsg("");
    setResult(null);
    setEditableMeds([]);
    setUserConfirmed(false);
    setIsSample(true);
    setRxTitle("Sample Clinic Prescription (Demo)");
    try {
      const processed = await urlToBase64(SAMPLE_RX_URL);
      setPreviewUrl(SAMPLE_RX_URL);
      setImageBase64(processed.base64);
      setMimeType(processed.mimeType);
    } catch {
      setError(
        lang === "hi"
          ? "नमूना पर्चा लोड नहीं हो सका। कृपया दोबारा प्रयास करें।"
          : "Could not load the sample prescription image."
      );
    }
  };

  const handleExtract = async () => {
    if (!imageBase64) {
      setError(
        lang === "hi"
          ? "कृपया पहले पर्चे की फोटो चुनें या नमूना पर्चा लोड करें।"
          : "Please upload a prescription image or load the sample first."
      );
      return;
    }
    if (!isOnline) {
      setError(
        lang === "hi"
          ? "AI पर्चा पढ़ने के लिए इंटरनेट कनेक्शन आवश्यक है। आपके पहले से सहेजे रिकॉर्ड ऑफ़लाइन उपलब्ध हैं।"
          : "AI prescription reading requires an internet connection. Your previously saved records remain available offline."
      );
      return;
    }

    setScanning(true);
    setError("");
    setSuccessMsg("");
    setUserConfirmed(false);

    try {
      const res = await fetch("/api/scan-prescription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64,
          mimeType,
          language: lang === "en" ? "hi" : lang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not scan prescription.");
      }
      const typed = data as ScanApiResponse;
      setResult(typed);
      setEditableMeds(
        (typed.medicines ?? []).map((m, idx) => {
          const flagged =
            m.needsVerification ||
            isUnclearValue(m.medicine) ||
            isUnclearValue(m.dosage) ||
            isUnclearValue(m.frequency) ||
            isUnclearValue(m.duration);
          return {
            ...m,
            id: `scan-${Date.now()}-${idx}`,
            needsVerification: flagged,
            verifiedByUser: !flagged,
          };
        })
      );
      if (typed.clinicName && !rxTitle) {
        setRxTitle(`${typed.clinicName}${typed.isSampleDocument ? " (Demo)" : ""}`);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === "hi"
            ? "पर्चा पढ़ने में समस्या आई। कृपया साफ फोटो लेकर दोबारा प्रयास करें।"
            : "Could not extract text from this prescription. Please try a clearer image."
      );
    } finally {
      setScanning(false);
    }
  };

  const updateMedicineField = (
    id: string,
    field: keyof Pick<
      ExtractedMedicine,
      "medicine" | "dosage" | "frequency" | "duration" | "timingNote"
    >,
    value: string
  ) => {
    setEditableMeds((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        const next = { ...m, [field]: value };
        const stillUnclear =
          isUnclearValue(next.medicine) ||
          isUnclearValue(next.dosage) ||
          isUnclearValue(next.frequency) ||
          isUnclearValue(next.duration);
        return {
          ...next,
          needsVerification: stillUnclear,
          verifiedByUser: !stillUnclear,
        };
      })
    );
  };

  const handleAddRow = () => {
    setEditableMeds((prev) => [
      ...prev,
      {
        id: `manual-${Date.now()}`,
        medicine: "",
        dosage: "NEEDS VERIFICATION",
        frequency: "NEEDS VERIFICATION",
        duration: "NEEDS VERIFICATION",
        timingNote: "",
        activeIngredientHint: "",
        needsVerification: true,
        unclearReason: "Added manually — please enter verified details.",
        plainExplanationEn: "Confirm exact details with your doctor or pharmacist.",
        plainExplanationHi: "कृपया डॉक्टर या फार्मासिस्ट से सही जानकारी की पुष्टि करें।",
        verifiedByUser: false,
      },
    ]);
  };

  const handleRemoveRow = (id: string) => {
    setEditableMeds((prev) => prev.filter((m) => m.id !== id));
  };

  const buildRecord = (): PrescriptionRecord => ({
    id: `rx-${Date.now()}`,
    memberId: activeMember.id,
    title: rxTitle.trim() || result?.clinicName || `Prescription · ${todayISO()}`,
    clinicName: result?.clinicName || "Clinic not specified",
    doctorName: result?.doctorName || "Doctor not specified",
    patientName: result?.patientName || activeMember.name,
    prescriptionDate: result?.prescriptionDate || todayISO(),
    savedAt: new Date().toISOString(),
    imageDataUrl: previewUrl || undefined,
    rawText: result?.rawText || "",
    summaryEn: result?.summaryEn || "",
    summaryHi: result?.summaryHi || "",
    spokenScriptEn: result?.spokenScriptEn || "",
    spokenScriptHi: result?.spokenScriptHi || "",
    warnings: result?.warnings || [],
    medicines: editableMeds,
    userConfirmed,
    isSample: isSample || Boolean(result?.isSampleDocument),
    synced: false,
  });

  const handleSave = () => {
    if (!userConfirmed) {
      setError(
        lang === "hi"
          ? "सहेजने से पहले कृपया पुष्टि बॉक्स पर निशान लगाएँ।"
          : "Please check the confirmation box after reviewing the extracted details."
      );
      return;
    }
    const record = buildRecord();
    onSavePrescription(record);
    setSuccessMsg(
      lang === "hi"
        ? "पर्चा आपके स्वास्थ्य रिकॉर्ड में सहेज लिया गया है।"
        : "Prescription saved to Digital Health Records."
    );
  };

  const handleCreateRemindersFromRx = () => {
    if (!userConfirmed) {
      setError(
        lang === "hi"
          ? "रिमाइंडर बनाने से पहले कृपया जानकारी की पुष्टि करें।"
          : "Please review and confirm the extracted details before creating reminders."
      );
      return;
    }
    const safeMeds = editableMeds.filter(
      (m) => !isUnclearValue(m.medicine) && !isUnclearValue(m.dosage)
    );
    if (safeMeds.length === 0) {
      setError(
        lang === "hi"
          ? "रिमाइंडर बनाने के लिए कम से कम एक स्पष्ट दवा और खुराक होनी चाहिए।"
          : "At least one verified medicine with a clear name and dosage is needed to create reminders."
      );
      return;
    }
    const reminders: MedicineReminder[] = safeMeds.map((m, idx) => {
      const slots = guessSlotsFromFreq(m.frequency);
      const t = m.timingNote.toLowerCase();
      return {
        id: `rem-${Date.now()}-${idx}`,
        memberId: activeMember.id,
        medicine: m.medicine,
        dosage: m.dosage,
        slots,
        exactTime: slots[0] === "night" ? "21:00" : "08:30",
        foodRelation: t.includes("before")
          ? "before_food"
          : t.includes("after")
            ? "after_food"
            : "unspecified",
        durationDays: parseDurationDays(m.duration),
        startDate: todayISO(),
        verified: !m.needsVerification,
        notes: m.timingNote || undefined,
        active: true,
        isSample: isSample || Boolean(result?.isSampleDocument),
      };
    });
    onCreateReminders(reminders);
    setSuccessMsg(
      lang === "hi"
        ? `${reminders.length} स्पष्ट दवाओं के रिमाइंडर बना दिए गए हैं।`
        : `Created ${reminders.length} reminder(s) for verified medicines. Unclear items were skipped for safety.`
    );
  };

  const unclearCount = editableMeds.filter((m) => m.needsVerification).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#132A26] sm:text-3xl">
            {copy.quickTools.scan}
          </h1>
          <p className="mt-1 text-sm text-[#435E58]">
            {lang === "hi"
              ? `सदस्य: ${activeMember.name} · स्पष्ट या धुंधली लिखावट को सुरक्षित रूप से पहचानें`
              : `For ${activeMember.name} · Upload or photograph a handwritten or printed prescription`}
          </p>
        </div>
        {(previewUrl || result) && (
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D8E5E1] bg-white px-4 text-sm font-semibold text-[#435E58] hover:bg-[#EFF6F4]"
          >
            <RotateCcw className="h-4 w-4" />
            {lang === "hi" ? "नया पर्चा" : "Start Over"}
          </button>
        )}
      </div>

      {/* Prominent Safety Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#F2D29B] bg-[#FEF5E6] p-4">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#8C4E00]" />
        <p className="text-sm leading-relaxed text-[#5C3400]">
          {copy.common.confirmSafetyWarning}
        </p>
      </div>

      {/* Upload Controls */}
      <section className="rounded-3xl border border-[#D8E5E1] bg-white p-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="flex flex-col justify-between gap-4 lg:col-span-6">
            <div>
              <h2 className="text-lg font-bold text-[#132A26]">
                {lang === "hi" ? "1. पर्चे की फोटो अपलोड करें" : "1. Upload or capture prescription"}
              </h2>
              <p className="mt-1 text-sm text-[#435E58]">
                {lang === "hi"
                  ? "अच्छी रोशनी में सीधी फोटो लें ताकि नाम और मात्रा साफ दिखें।"
                  : "Use bright lighting and hold the camera straight so medicine names and dosages stay sharp."}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                onChange={(e) => handleFileSelected(e.target.files?.[0])}
              />
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#157A5C] px-4 text-sm font-semibold text-white hover:bg-[#0F6048] transition-colors"
              >
                <Camera className="h-5 w-5" />
                {lang === "hi" ? "कैमरे से फोटो लें" : "Take Photo"}
              </button>

              <input
                ref={uploadInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => handleFileSelected(e.target.files?.[0])}
              />
              <button
                type="button"
                onClick={() => uploadInputRef.current?.click()}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[#D8E5E1] bg-[#F6FAF9] px-4 text-sm font-semibold text-[#132A26] hover:bg-[#EFF6F4] transition-colors"
              >
                <Upload className="h-5 w-5" />
                {lang === "hi" ? "इमेज चुनें" : "Choose Image"}
              </button>
            </div>

            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#BDD9EA] bg-[#E8F3FA] px-4 text-sm font-semibold text-[#175C85] hover:bg-[#DCECF6] transition-colors"
            >
              <FileImage className="h-4 w-4" />
              {lang === "hi"
                ? "नमूना पर्चा लोड करें (डेमो)"
                : "Load Sample Prescription (Demo)"}
            </button>

            <button
              type="button"
              onClick={handleExtract}
              disabled={!imageBase64 || scanning}
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#132A26] px-5 text-base font-semibold text-white hover:bg-[#1E3F39] disabled:opacity-50 transition-colors"
            >
              {scanning ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  {lang === "hi" ? "पर्चा पढ़ा जा रहा है..." : "Reading prescription..."}
                </>
              ) : (
                <>
                  {lang === "hi" ? "पर्चे से दवाइयाँ निकालें" : "Extract Medicines with AI"}
                </>
              )}
            </button>

            {!isOnline && (
              <p className="text-xs font-medium text-[#8C4E00]">
                {lang === "hi"
                  ? "आप ऑफ़लाइन हैं — AI स्कैनिंग के लिए इंटरनेट चालू करें।"
                  : "You are offline. Connect to the internet to run AI OCR extraction."}
              </p>
            )}
          </div>

          <div className="flex min-h-[260px] items-center justify-center overflow-hidden rounded-2xl border border-[#D8E5E1] bg-[#EFF6F4] lg:col-span-6">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Uploaded prescription preview"
                referrerPolicy="no-referrer"
                className="max-h-[420px] w-full object-contain"
              />
            ) : (
              <div className="p-6 text-center text-[#5F7973]">
                <FileImage className="mx-auto h-10 w-10 text-[#7A948E]" />
                <p className="mt-2 text-sm font-medium">
                  {lang === "hi"
                    ? "यहाँ पर्चे की फोटो दिखाई देगी"
                    : "Your prescription preview will appear here"}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {error && (
        <div
          className="flex items-start gap-3 rounded-2xl border border-[#F3C2C2] bg-[#FDECEC] p-4 text-sm text-[#9E2121]"
          role="alert"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-start gap-3 rounded-2xl border border-[#BCE2D2] bg-[#E8F5EF] p-4 text-sm text-[#105741]">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Extraction Results & Structured Table */}
      {result && (
        <section className="space-y-6 rounded-3xl border border-[#D8E5E1] bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#D8E5E1] pb-4">
            <div>
              <h2 className="text-xl font-bold text-[#132A26]">
                {lang === "hi"
                  ? "2. निकाली गई दवाइयों की जाँच करें"
                  : "2. Review & confirm extracted medicines"}
              </h2>
              <p className="mt-1 text-sm text-[#435E58]">
                {result.clinicName || "Clinic not shown"} · {result.doctorName || "Doctor not shown"} ·{" "}
                {result.prescriptionDate || todayISO()}
                {(isSample || result.isSampleDocument) && ` · ${copy.common.sampleBadge}`}
              </p>
            </div>
            {unclearCount > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#FEF5E6] px-3 py-2 text-xs font-semibold text-[#8C4E00]">
                <AlertTriangle className="h-4 w-4" />
                {unclearCount}{" "}
                {lang === "hi" ? "दवा पुष्टि आवश्यक" : "item(s) need verification"}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-2xl bg-[#F6FAF9] p-4">
              <p className="text-xs font-semibold text-[#5F7973]">Simple English Summary</p>
              <p className="mt-1 text-sm leading-relaxed text-[#132A26]">{result.summaryEn}</p>
            </div>
            <div className="rounded-2xl bg-[#E8F3FA]/70 p-4">
              <p className="text-xs font-semibold text-[#175C85]">सरल हिंदी सारांश</p>
              <p className="mt-1 text-sm leading-relaxed text-[#132A26]">{result.summaryHi}</p>
            </div>
          </div>

          <VoiceControls
            textEn={result.spokenScriptEn || result.summaryEn}
            textLocal={result.spokenScriptHi || result.summaryHi}
            defaultLanguage={lang}
            preferOnlineVoice={preferOnlineVoice}
            voiceRate={voiceRate}
            isOnline={isOnline}
            label={lang === "hi" ? "इस पर्चे को आवाज़ में सुनें" : "Listen to this prescription"}
          />

          {result.warnings.length > 0 && (
            <div className="rounded-2xl border border-[#F2D29B] bg-[#FEF5E6] p-4">
              <p className="text-sm font-semibold text-[#8C4E00]">
                {lang === "hi" ? "सावधानी और जाँच बिंदु" : "Safety notes to verify"}
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#5C3400]">
                {result.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Record Title */}
          <div>
            <label className="block text-sm font-semibold text-[#132A26]">
              {lang === "hi" ? "इस पर्चे का नाम" : "Prescription label"}
            </label>
            <input
              type="text"
              value={rxTitle}
              onChange={(e) => setRxTitle(e.target.value)}
              placeholder={lang === "hi" ? "उदा. क्लिनिक पर्चा" : "e.g. Clinic follow-up prescription"}
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#D8E5E1] bg-white px-4 text-sm text-[#132A26] focus:border-[#157A5C]"
            />
          </div>

          {/* Required Table Format: Medicine | Dosage | Frequency | Duration */}
          <div className="overflow-x-auto rounded-2xl border border-[#D8E5E1]">
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead className="bg-[#EFF6F4] text-xs font-semibold text-[#435E58]">
                <tr>
                  <th className="px-4 py-3">Medicine</th>
                  <th className="px-4 py-3">Dosage</th>
                  <th className="px-4 py-3">Frequency</th>
                  <th className="px-4 py-3">Duration</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EFEC] text-sm">
                {editableMeds.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-[#5F7973]">
                      {lang === "hi"
                        ? "कोई स्पष्ट दवा नहीं मिली। कृपया साफ फोटो अपलोड करें या नीचे से जोड़ें।"
                        : "No readable medicines were extracted. Try a clearer image or add verified lines manually."}
                    </td>
                  </tr>
                ) : (
                  editableMeds.map((med) => (
                    <tr
                      key={med.id}
                      className={med.needsVerification ? "bg-[#FEF5E6]/50" : "bg-white"}
                    >
                      <td className="px-3 py-3 align-top">
                        <input
                          type="text"
                          value={med.medicine}
                          onChange={(e) => updateMedicineField(med.id, "medicine", e.target.value)}
                          className={`min-h-[40px] w-full rounded-lg border px-2.5 text-sm font-medium ${
                            isUnclearValue(med.medicine)
                              ? "border-[#E3A038] bg-[#FEF5E6] text-[#8C4E00]"
                              : "border-[#D8E5E1] bg-white text-[#132A26]"
                          }`}
                        />
                        {med.needsVerification && (
                          <p className="mt-1 text-xs font-semibold text-[#8C4E00]">
                            {copy.common.needsVerification}
                            {med.unclearReason ? ` — ${med.unclearReason}` : ""}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-3 align-top">
                        <input
                          type="text"
                          value={med.dosage}
                          onChange={(e) => updateMedicineField(med.id, "dosage", e.target.value)}
                          className={`min-h-[40px] w-full rounded-lg border px-2.5 font-mono text-sm tabular-nums ${
                            isUnclearValue(med.dosage)
                              ? "border-[#E3A038] bg-[#FEF5E6] text-[#8C4E00]"
                              : "border-[#D8E5E1] bg-white text-[#132A26]"
                          }`}
                        />
                      </td>
                      <td className="px-3 py-3 align-top">
                        <input
                          type="text"
                          value={med.frequency}
                          onChange={(e) => updateMedicineField(med.id, "frequency", e.target.value)}
                          className={`min-h-[40px] w-full rounded-lg border px-2.5 text-sm ${
                            isUnclearValue(med.frequency)
                              ? "border-[#E3A038] bg-[#FEF5E6] text-[#8C4E00]"
                              : "border-[#D8E5E1] bg-white text-[#132A26]"
                          }`}
                        />
                      </td>
                      <td className="px-3 py-3 align-top">
                        <input
                          type="text"
                          value={med.duration}
                          onChange={(e) => updateMedicineField(med.id, "duration", e.target.value)}
                          className={`min-h-[40px] w-full rounded-lg border px-2.5 font-mono text-sm tabular-nums ${
                            isUnclearValue(med.duration)
                              ? "border-[#E3A038] bg-[#FEF5E6] text-[#8C4E00]"
                              : "border-[#D8E5E1] bg-white text-[#132A26]"
                          }`}
                        />
                      </td>
                      <td className="px-3 py-3 align-top text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(med.id)}
                          aria-label="Remove medicine row"
                          className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#5F7973] hover:bg-[#FDECEC] hover:text-[#9E2121]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            onClick={handleAddRow}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D8E5E1] bg-[#F6FAF9] px-4 text-sm font-semibold text-[#132A26] hover:bg-[#EFF6F4]"
          >
            <Plus className="h-4 w-4" />
            {lang === "hi" ? "एक और दवा पंक्ति जोड़ें" : "Add Medicine Row"}
          </button>

          {/* Simple per-medicine explanation */}
          {editableMeds.length > 0 && (
            <div className="divide-y divide-[#E6EFEC] rounded-2xl border border-[#D8E5E1] px-4">
              {editableMeds.map((med) => (
                <div key={`exp-${med.id}`} className="py-3">
                  <p className="text-sm font-semibold text-[#132A26]">
                    {med.medicine || copy.common.needsVerification}
                  </p>
                  <p className="mt-0.5 text-sm text-[#435E58]">
                    {lang === "hi" ? med.plainExplanationHi : med.plainExplanationEn}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Mandatory Confirmation */}
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#D8E5E1] bg-[#F6FAF9] p-4">
            <input
              type="checkbox"
              checked={userConfirmed}
              onChange={(e) => setUserConfirmed(e.target.checked)}
              className="mt-1 h-5 w-5 rounded border-[#9CB5AE] accent-[#157A5C]"
            />
            <span className="text-sm leading-relaxed text-[#132A26]">
              {lang === "hi"
                ? "मैंने निकाली गई जानकारी की जाँच कर ली है। मैं समझता/समझती हूँ कि किसी भी अस्पष्ट दवा या खुराक को लेने से पहले डॉक्टर या फार्मासिस्ट से पुष्टि ज़रूरी है।"
                : "I have reviewed these extracted details against the original prescription and understand that any unclear medicine, dosage, or timing must be verified with a doctor or pharmacist before use."}
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleSave}
              disabled={!userConfirmed}
              className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl bg-[#157A5C] px-6 text-base font-semibold text-white hover:bg-[#0F6048] disabled:opacity-50"
            >
              <Save className="h-5 w-5" />
              {lang === "hi" ? "स्वास्थ्य रिकॉर्ड में सहेजें" : "Save Prescription"}
            </button>
            <button
              type="button"
              onClick={handleCreateRemindersFromRx}
              disabled={!userConfirmed}
              className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl border border-[#BDD9EA] bg-[#E8F3FA] px-5 text-base font-semibold text-[#175C85] hover:bg-[#DCECF6] disabled:opacity-50"
            >
              <Plus className="h-5 w-5" />
              {lang === "hi" ? "स्पष्ट दवाओं के रिमाइंडर बनाएँ" : "Create Reminders (Verified Only)"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
