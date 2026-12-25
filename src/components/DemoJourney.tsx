import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Save,
} from "lucide-react";
import type {
  FamilyMember,
  Language,
  MedicineReminder,
  PrescriptionRecord,
  ScanApiResponse,
} from "../types/medeasy";
import { SAMPLE_RX_URL, urlToBase64 } from "../lib/media";
import { createSampleState, todayISO } from "../lib/storage";
import { VoiceControls } from "./VoiceControls";

interface DemoJourneyProps {
  lang: Language;
  activeMember: FamilyMember;
  isOnline: boolean;
  preferOnlineVoice: boolean;
  voiceRate: number;
  onSaveDemoPrescription: (rx: PrescriptionRecord) => void;
  onAddDemoReminder: (rem: MedicineReminder) => void;
  onFinish: () => void;
}

const STEP_LABELS = {
  en: [
    "Sample Prescription",
    "Extract Medicines",
    "Spot Unclear Text",
    "Confirm Details",
    "Simple Hindi",
    "Listen Aloud",
    "Create Reminder",
    "Saved to Records",
  ],
  hi: [
    "नमूना पर्चा",
    "दवाइयाँ निकालना",
    "अस्पष्ट लिखावट जाँच",
    "विवरण की पुष्टि",
    "सरल हिंदी अनुवाद",
    "आवाज़ में सुनें",
    "रिमाइंडर बनाएँ",
    "रिकॉर्ड में सहेजें",
  ],
};

export function DemoJourney({
  lang,
  activeMember,
  isOnline,
  preferOnlineVoice,
  voiceRate,
  onSaveDemoPrescription,
  onAddDemoReminder,
  onFinish,
}: DemoJourneyProps) {
  const sampleRxFallback = createSampleState().prescriptions[0];
  const [step, setStep] = useState(0);
  const [loadingOcr, setLoadingOcr] = useState(false);
  const [ocrError, setOcrError] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [reminderCreated, setReminderCreated] = useState(false);
  const [savedRecord, setSavedRecord] = useState(false);
  const [usedLiveAi, setUsedLiveAi] = useState(false);
  const [rxData, setRxData] = useState<PrescriptionRecord>(sampleRxFallback);

  const labels = lang === "hi" ? STEP_LABELS.hi : STEP_LABELS.en;

  const handleExtractStep = async () => {
    setOcrError("");
    if (isOnline) {
      setLoadingOcr(true);
      try {
        const processed = await urlToBase64(SAMPLE_RX_URL);
        const res = await fetch("/api/scan-prescription", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64: processed.base64,
            mimeType: processed.mimeType,
            language: lang === "en" ? "hi" : lang,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Live scan unavailable");
        const parsed = data as ScanApiResponse;
        setRxData({
          ...sampleRxFallback,
          id: `demo-rx-${Date.now()}`,
          memberId: activeMember.id,
          clinicName: parsed.clinicName || sampleRxFallback.clinicName,
          doctorName: parsed.doctorName || sampleRxFallback.doctorName,
          summaryEn: parsed.summaryEn || sampleRxFallback.summaryEn,
          summaryHi: parsed.summaryHi || sampleRxFallback.summaryHi,
          spokenScriptEn: parsed.spokenScriptEn || sampleRxFallback.spokenScriptEn,
          spokenScriptHi: parsed.spokenScriptHi || sampleRxFallback.spokenScriptHi,
          warnings: parsed.warnings?.length ? parsed.warnings : sampleRxFallback.warnings,
          medicines: (parsed.medicines ?? []).map((m, i) => ({
            ...m,
            id: `demo-m-${i}`,
          })),
          isSample: true,
        });
        setUsedLiveAi(true);
      } catch {
        setOcrError(
          lang === "hi"
            ? "लाइव AI स्कैन उपलब्ध नहीं था, इसलिए पूर्व-तैयार नमूना परिणाम दिखाया गया है।"
            : "Live AI extraction was unavailable right now, so the labelled sample extraction is shown to continue the walkthrough."
        );
        setUsedLiveAi(false);
      } finally {
        setLoadingOcr(false);
      }
    } else {
      setOcrError(
        lang === "hi"
          ? "आप ऑफ़लाइन हैं — डेमो जारी रखने के लिए चिह्नित नमूना परिणाम दिखाया गया है।"
          : "You are offline — showing the clearly labelled sample extraction so you can complete the demo."
      );
    }
    setStep(1);
  };

  const handleCreateDemoReminder = () => {
    onAddDemoReminder({
      id: `demo-rem-${Date.now()}`,
      memberId: activeMember.id,
      medicine: "Tab. Paracetamol",
      dosage: "500 mg",
      slots: ["morning", "night"],
      exactTime: "09:00",
      foodRelation: "after_food",
      durationDays: 5,
      startDate: todayISO(),
      verified: true,
      notes: "Sample demonstration reminder",
      active: true,
      isSample: true,
    });
    setReminderCreated(true);
  };

  const handleSaveDemo = () => {
    onSaveDemoPrescription({
      ...rxData,
      id: `demo-saved-${Date.now()}`,
      memberId: activeMember.id,
      title: "Guided Demo Prescription (Sample)",
      savedAt: new Date().toISOString(),
      userConfirmed: true,
      isSample: true,
      synced: false,
    });
    setSavedRecord(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#132A26] sm:text-3xl">
            {lang === "hi" ? "MedEasy गाइडेड डेमो मोड" : "Guided Sample Demonstration"}
          </h1>
          <p className="mt-1 text-sm text-[#8C4E00]">
            {lang === "hi"
              ? "स्पष्ट रूप से चिह्नित काल्पनिक नमूना डेटा — प्रस्तुति और अभ्यास के लिए।"
              : "Fictional sample data — walks through all 8 steps of the MedEasy journey."}
          </p>
        </div>
        <button
          type="button"
          onClick={onFinish}
          className="min-h-[44px] rounded-xl border border-[#D8E5E1] bg-white px-4 text-sm font-semibold text-[#435E58]"
        >
          {lang === "hi" ? "डैशबोर्ड पर लौटें" : "Back to Dashboard"}
        </button>
      </div>

      {/* Step Progress */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
        {labels.map((lbl, idx) => (
          <button
            key={lbl}
            type="button"
            onClick={() => setStep(idx)}
            className={`min-h-[48px] rounded-xl border px-2 py-2 text-left text-xs font-semibold transition-colors ${
              idx === step
                ? "border-[#157A5C] bg-[#157A5C] text-white"
                : idx < step
                  ? "border-[#BCE2D2] bg-[#E8F5EF] text-[#157A5C]"
                  : "border-[#D8E5E1] bg-white text-[#5F7973]"
            }`}
          >
            <span className="font-mono">{idx + 1}.</span> {lbl}
          </button>
        ))}
      </div>

      {ocrError && (
        <div className="rounded-xl border border-[#F2D29B] bg-[#FEF5E6] p-3 text-sm text-[#5C3400]">
          {ocrError}
        </div>
      )}

      <section className="rounded-3xl border border-[#D8E5E1] bg-white p-6 sm:p-8">
        {step === 0 && (
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <div className="overflow-hidden rounded-2xl border border-[#D8E5E1] bg-[#EFF6F4] lg:col-span-5">
              <img
                src={SAMPLE_RX_URL}
                alt="Fictional sample prescription document for demonstration"
                referrerPolicy="no-referrer"
                className="max-h-[400px] w-full object-contain"
              />
            </div>
            <div className="space-y-4 lg:col-span-7">
              <h2 className="text-2xl font-bold text-[#132A26]">
                {lang === "hi"
                  ? "चरण 1: नमूना पर्चा अपलोड करें"
                  : "Step 1: Sample prescription ready"}
              </h2>
              <p className="text-base leading-relaxed text-[#435E58]">
                {lang === "hi"
                  ? "इस काल्पनिक पर्चे में 3 साफ दवाएँ और 1 धुंधली हाथ से लिखी लाइन है, ताकि आप देख सकें कि MedEasy अस्पष्ट जानकारी को कैसे सुरक्षित रूप से चिह्नित करता है।"
                  : "This fictional sample prescription includes three legible medicines and one intentionally smudged line so you can see how MedEasy flags unclear handwriting for pharmacist verification."}
              </p>
              <button
                type="button"
                onClick={handleExtractStep}
                disabled={loadingOcr}
                className="inline-flex min-h-[52px] items-center gap-2 rounded-xl bg-[#157A5C] px-6 text-base font-semibold text-white hover:bg-[#0F6048]"
              >
                {loadingOcr ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    {lang === "hi" ? "पर्चा पढ़ा जा रहा है..." : "Extracting with Gemini AI..."}
                  </>
                ) : (
                  <>
                    {lang === "hi" ? "दवाइयाँ निकालें" : "Extract Medicine Information"}
                    <ArrowRight className="h-5 w-5" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {(step === 1 || step === 2) && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-[#132A26]">
              {step === 1
                ? lang === "hi"
                  ? "चरण 2: निकाली गई दवाइयों की तालिका"
                  : "Step 2: Structured medicine table"
                : lang === "hi"
                  ? "चरण 3: अस्पष्ट लिखावट की पहचान"
                  : "Step 3: Unclear text flagged safely"}
            </h2>
            {usedLiveAi && (
              <p className="text-xs font-semibold text-[#157A5C]">
                Extracted live using Gemini Vision OCR.
              </p>
            )}
            <div className="overflow-x-auto rounded-2xl border border-[#D8E5E1]">
              <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                <thead className="bg-[#EFF6F4] text-xs font-semibold text-[#435E58]">
                  <tr>
                    <th className="px-4 py-3">Medicine</th>
                    <th className="px-4 py-3">Dosage</th>
                    <th className="px-4 py-3">Frequency</th>
                    <th className="px-4 py-3">Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6EFEC]">
                  {rxData.medicines.map((m) => (
                    <tr
                      key={m.id}
                      className={
                        m.needsVerification
                          ? step === 2
                            ? "bg-[#FEF5E6] font-semibold text-[#8C4E00]"
                            : "bg-[#FEF5E6]/50"
                          : ""
                      }
                    >
                      <td className="px-4 py-3">
                        {m.medicine}
                        {m.needsVerification && (
                          <span className="ml-2 text-xs text-[#8C4E00]">
                            · NEEDS VERIFICATION
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">{m.dosage}</td>
                      <td className="px-4 py-3">{m.frequency}</td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">{m.duration}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {step === 2 && (
              <div className="flex items-start gap-3 rounded-2xl border border-[#F2D29B] bg-[#FEF5E6] p-4 text-sm text-[#5C3400]">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#8C4E00]" />
                <span>
                  {lang === "hi"
                    ? "MedEasy कभी भी अस्पष्ट नाम या खुराक का अंदाज़ा नहीं लगाता — तीसरी पंक्ति को डॉक्टर/फार्मासिस्ट जाँच के लिए चिह्नित किया गया है।"
                    : "MedEasy never guesses smudged handwriting. Unclear fields are marked NEEDS VERIFICATION so the patient asks a doctor or pharmacist."}
                </span>
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-[#132A26]">
              {lang === "hi"
                ? "चरण 4: जानकारी देखकर पुष्टि करें"
                : "Step 4: Review and confirm details"}
            </h2>
            <p className="text-sm text-[#435E58]">
              {lang === "hi"
                ? "सहेजने या रिमाइंडर बनाने से पहले यूज़र/देखभालकर्ता को पुष्टि बॉक्स पर निशान लगाना आवश्यक है।"
                : "Before saving or creating reminders, the user or caregiver explicitly confirms the extracted information."}
            </p>
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#D8E5E1] bg-[#F6FAF9] p-4">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-1 h-5 w-5 accent-[#157A5C]"
              />
              <span className="text-sm text-[#132A26]">
                {lang === "hi"
                  ? "मैंने इस नमूना पर्चे की जाँच कर ली है और अस्पष्ट दवा को डॉक्टर/फार्मासिस्ट से पूछने के लिए चिह्नित रखा है।"
                  : "I reviewed this sample prescription and will verify any unclear medicine with a doctor or pharmacist."}
              </span>
            </label>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-[#132A26]">
              {lang === "hi"
                ? "चरण 5: आसान हिंदी अनुवाद"
                : "Step 5: Translated into simple Hindi"}
            </h2>
            <div className="rounded-2xl bg-[#E8F3FA] p-5 text-base leading-relaxed text-[#132A26]">
              {rxData.summaryHi}
            </div>
            <div className="divide-y divide-[#E6EFEC] rounded-2xl border border-[#D8E5E1] px-4">
              {rxData.medicines.map((m) => (
                <div key={m.id} className="py-3">
                  <p className="font-semibold text-[#132A26]">{m.medicine}</p>
                  <p className="mt-0.5 text-sm text-[#435E58]">{m.plainExplanationHi}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-[#132A26]">
              {lang === "hi"
                ? "चरण 6: आवाज़ में सुनें"
                : "Step 6: Listen to instructions aloud"}
            </h2>
            <VoiceControls
              textEn={rxData.spokenScriptEn}
              textLocal={rxData.spokenScriptHi}
              defaultLanguage={lang}
              preferOnlineVoice={preferOnlineVoice}
              voiceRate={voiceRate}
              isOnline={isOnline}
            />
          </div>
        )}

        {step === 6 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-[#132A26]">
              {lang === "hi"
                ? "चरण 7: दवा रिमाइंडर बनाएँ"
                : "Step 7: Create a medicine reminder"}
            </h2>
            <p className="text-sm text-[#435E58]">
              {lang === "hi"
                ? "केवल पुष्टि की गई दवाओं के लिए रिमाइंडर बनाएँ। अस्पष्ट दवाएँ सुरक्षा के लिए छोड़ दी जाती हैं।"
                : "Only verified medicines are turned into reminders. Unclear items are skipped for safety."}
            </p>
            <button
              type="button"
              onClick={handleCreateDemoReminder}
              disabled={reminderCreated}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#157A5C] px-6 text-sm font-semibold text-white disabled:opacity-70"
            >
              {reminderCreated ? (
                <>
                  <CheckCircle2 className="h-5 w-5" />
                  {lang === "hi"
                    ? "रिमाइंडर बना दिया गया (Paracetamol 500 mg)"
                    : "Reminder created for Paracetamol 500 mg"}
                </>
              ) : (
                <>
                  {lang === "hi"
                    ? "Paracetamol 500 mg का रिमाइंडर बनाएँ"
                    : "Create Sample Reminder (Paracetamol 500 mg)"}
                </>
              )}
            </button>
          </div>
        )}

        {step === 7 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-[#132A26]">
              {lang === "hi"
                ? "चरण 8: स्वास्थ्य रिकॉर्ड में सहेजें"
                : "Step 8: Save to Digital Health Records"}
            </h2>
            <p className="text-sm text-[#435E58]">
              {lang === "hi"
                ? "सहेजे गए पर्चे ऑफ़लाइन भी देखे जा सकते हैं और हिंदी/अंग्रेज़ी में दोबारा सुने जा सकते हैं।"
                : "Saved prescriptions stay available offline on this device and can be viewed, printed, or heard aloud anytime."}
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleSaveDemo}
                disabled={savedRecord}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#157A5C] px-6 text-sm font-semibold text-white disabled:opacity-70"
              >
                {savedRecord ? <CheckCircle2 className="h-5 w-5" /> : <Save className="h-5 w-5" />}
                {savedRecord
                  ? lang === "hi"
                    ? "स्वास्थ्य रिकॉर्ड में सहेजा गया"
                    : "Saved to Health Records"
                  : lang === "hi"
                    ? "डेमो पर्चा सहेजें"
                    : "Save Sample Prescription"}
              </button>
              <button
                type="button"
                onClick={onFinish}
                className="inline-flex min-h-[48px] items-center rounded-xl border border-[#D8E5E1] bg-[#F6FAF9] px-5 text-sm font-semibold text-[#132A26]"
              >
                {lang === "hi" ? "डेमो पूरा करें" : "Finish Demo"}
              </button>
            </div>
          </div>
        )}

        {/* Navigation footer */}
        <div className="mt-8 flex items-center justify-between border-t border-[#E6EFEC] pt-4">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D8E5E1] px-4 text-sm font-semibold text-[#132A26] disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            {lang === "hi" ? "पिछला" : "Previous"}
          </button>

          <button
            type="button"
            disabled={step === labels.length - 1 || (step === 0 && loadingOcr)}
            onClick={() => {
              if (step === 0) {
                void handleExtractStep();
              } else {
                setStep((s) => Math.min(labels.length - 1, s + 1));
              }
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#132A26] px-5 text-sm font-semibold text-white disabled:opacity-40"
          >
            {lang === "hi" ? "अगला चरण" : "Next Step"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
