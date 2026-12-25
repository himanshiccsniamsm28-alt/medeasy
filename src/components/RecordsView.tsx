import { useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Loader2,
  Lock,
  Printer,
  ShieldAlert,
  Trash2,
  Upload,
} from "lucide-react";
import type {
  DiagnosticReport,
  FamilyMember,
  InventoryItem,
  Language,
  PrescriptionRecord,
  SafetyFinding,
} from "../types/medeasy";
import { getCopy } from "../lib/i18n";
import { fileToCompressedBase64, SAMPLE_REPORT_URL } from "../lib/media";
import { runLocalSafetyCheck } from "../lib/safety";
import { todayISO } from "../lib/storage";
import { VoiceControls } from "./VoiceControls";

interface RecordsViewProps {
  lang: Language;
  activeMember: FamilyMember;
  prescriptions: PrescriptionRecord[];
  reports: DiagnosticReport[];
  inventory: InventoryItem[];
  isOnline: boolean;
  preferOnlineVoice: boolean;
  voiceRate: number;
  onAddReport: (report: DiagnosticReport) => void;
  onDeletePrescription: (id: string) => void;
  onDeleteReport: (id: string) => void;
}

export function RecordsView({
  lang,
  activeMember,
  prescriptions,
  reports,
  inventory,
  isOnline,
  preferOnlineVoice,
  voiceRate,
  onAddReport,
  onDeletePrescription,
  onDeleteReport,
}: RecordsViewProps) {
  const copy = getCopy(lang);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [tab, setTab] = useState<"all" | "prescriptions" | "reports" | "safety">("all");
  const [showUpload, setShowUpload] = useState(false);

  const [title, setTitle] = useState("");
  const [labName, setLabName] = useState("");
  const [reportDate, setReportDate] = useState(todayISO());
  const [summaryValues, setSummaryValues] = useState("");
  const [notes, setNotes] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Built-in Safety Check state
  const [aiFindings, setAiFindings] = useState<SafetyFinding[]>([]);
  const [aiSummary, setAiSummary] = useState("");
  const [safetyLoading, setSafetyLoading] = useState(false);
  const [safetyError, setSafetyError] = useState("");

  const memberRx = prescriptions
    .filter((p) => p.memberId === activeMember.id)
    .sort((a, b) => (a.prescriptionDate < b.prescriptionDate ? 1 : -1));
  const memberReports = reports
    .filter((r) => r.memberId === activeMember.id)
    .sort((a, b) => (a.reportDate < b.reportDate ? 1 : -1));
  const memberInv = inventory.filter((i) => i.memberId === activeMember.id);

  const localFindings = runLocalSafetyCheck(memberRx, memberInv);
  const allFindings = [...localFindings, ...aiFindings];

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    const processed = await fileToCompressedBase64(file);
    setImageUrl(processed.dataUrl);
  };

  const handleLoadSampleReport = () => {
    setTitle("Sample Diagnostic Lab Report (Demo)");
    setLabName("Sample Diagnostic Lab");
    setReportDate(todayISO());
    setSummaryValues("Fasting Blood Sugar: 108 mg/dL · Hemoglobin: 12.8 g/dL · BP: 126/80 mmHg");
    setNotes("Fictional sample report for demonstration only.");
    setImageUrl(SAMPLE_REPORT_URL);
  };

  const handleSaveReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddReport({
      id: `rep-${Date.now()}`,
      memberId: activeMember.id,
      title: title.trim(),
      labName: labName.trim() || "Diagnostic Lab",
      reportDate: reportDate || todayISO(),
      savedAt: new Date().toISOString(),
      notes: notes.trim(),
      summaryValues: summaryValues.trim(),
      imageDataUrl: imageUrl || undefined,
      isSample: imageUrl === SAMPLE_REPORT_URL,
      synced: false,
    });
    setTitle("");
    setLabName("");
    setSummaryValues("");
    setNotes("");
    setImageUrl("");
    setShowUpload(false);
  };

  const handleRunAiSafety = async () => {
    const meds = memberRx.flatMap((rx) =>
      rx.medicines.map((m) => ({
        prescriptionLabel: rx.title,
        medicine: m.medicine,
        dosage: m.dosage,
        frequency: m.frequency,
        duration: m.duration,
        activeIngredientHint: m.activeIngredientHint,
        needsVerification: m.needsVerification,
      }))
    );
    if (meds.length === 0) {
      setSafetyError("Save at least one prescription before running the AI safety check.");
      return;
    }
    if (!isOnline) {
      setSafetyError("Internet is needed for the AI safety check. Instant local checks are shown below.");
      return;
    }
    setSafetyLoading(true);
    setSafetyError("");
    try {
      const res = await fetch("/api/safety-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          medicines: meds,
          language: lang === "en" ? "hi" : lang,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Safety check failed.");
      setAiSummary(lang === "en" ? data.summaryEn : data.summaryHi || data.summaryEn);
      setAiFindings(
        (data.findings ?? []).map((f: SafetyFinding) => ({ ...f, source: "ai" as const }))
      );
    } catch (e) {
      setSafetyError(e instanceof Error ? e.message : "Could not run AI safety review.");
    } finally {
      setSafetyLoading(false);
    }
  };

  if (!activeMember.caregiverAuthorized) {
    return (
      <div className="rounded-3xl border border-[#F2D29B] bg-[#FEF5E6] p-8 text-center">
        <Lock className="mx-auto h-10 w-10 text-[#8C4E00]" />
        <h1 className="mt-3 text-xl font-bold text-[#132A26]">Records protected</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#5C3400]">
          Enable caregiver consent in Family Care to view this member's records.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#132A26] sm:text-3xl">
            {copy.quickTools.records}
          </h1>
          <p className="mt-1 text-sm text-[#435E58]">
            {activeMember.name} · {copy.common.worksOffline}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D8E5E1] bg-white px-4 text-sm font-semibold text-[#132A26] hover:bg-[#EFF6F4]"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>
          <button
            type="button"
            onClick={() => setShowUpload((s) => !s)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#157A5C] px-4 text-sm font-semibold text-white hover:bg-[#0F6048]"
          >
            <Upload className="h-4 w-4" />
            Upload Report
          </button>
        </div>
      </div>

      {/* Unified Filter Tabs including Safety Check */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[#EFF6F4] p-1 no-print">
        {(
          [
            ["all", "All"],
            ["prescriptions", `Prescriptions (${memberRx.length})`],
            ["reports", `Reports (${memberReports.length})`],
            ["safety", `Safety (${allFindings.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`min-h-[40px] rounded-lg px-4 text-sm font-semibold transition-colors whitespace-nowrap ${
              tab === key ? "bg-white text-[#132A26] shadow-xs" : "text-[#435E58]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Built-in Safety Check Section */}
      {(tab === "safety" || (tab === "all" && allFindings.length > 0)) && (
        <section className="space-y-4 rounded-3xl border border-[#D8E5E1] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="h-5 w-5 text-[#8C4E00]" />
              <h2 className="text-lg font-bold text-[#132A26]">
                {copy.quickTools.safety} ({allFindings.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => void handleRunAiSafety()}
              disabled={safetyLoading}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#132A26] px-4 text-xs font-semibold text-white hover:bg-[#1E3F39] disabled:opacity-50"
            >
              {safetyLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldAlert className="h-4 w-4" />
              )}
              Run AI Safety Check
            </button>
          </div>

          {safetyError && (
            <p className="rounded-xl border border-[#F3C2C2] bg-[#FDECEC] p-3 text-xs text-[#9E2121]">
              {safetyError}
            </p>
          )}
          {aiSummary && (
            <p className="rounded-xl bg-[#E8F3FA] p-3 text-sm text-[#175C85]">{aiSummary}</p>
          )}

          {allFindings.length === 0 ? (
            <div className="flex items-center gap-3 rounded-2xl bg-[#E8F5EF] p-4 text-sm text-[#105741]">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>No unclear items or duplicate active ingredients flagged right now.</span>
            </div>
          ) : (
            <div className="space-y-3">
              {allFindings.map((f, idx) => (
                <div
                  key={`${f.source}-${idx}`}
                  className={`rounded-2xl border p-4 text-sm ${
                    f.severity === "high"
                      ? "border-[#F3C2C2] bg-[#FDECEC]/60"
                      : "border-[#F2D29B] bg-[#FEF5E6]/60"
                  }`}
                >
                  <p className="font-bold text-[#132A26]">
                    {lang === "en" ? f.titleEn : f.titleHi || f.titleEn}
                  </p>
                  <p className="mt-1 text-[#435E58]">
                    {lang === "en" ? f.detailEn : f.detailHi || f.detailEn}
                  </p>
                </div>
              ))}
            </div>
          )}

          <p className="flex items-start gap-2 text-xs text-[#5F7973]">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            MedEasy only flags items for professional review — never change medication without asking your doctor or pharmacist.
          </p>
        </section>
      )}

      {showUpload && (
        <form
          onSubmit={handleSaveReport}
          className="space-y-4 rounded-3xl border border-[#D8E5E1] bg-white p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#132A26]">Add Diagnostic Report</h2>
            <button
              type="button"
              onClick={handleLoadSampleReport}
              className="min-h-[40px] rounded-xl bg-[#E8F3FA] px-3 text-xs font-semibold text-[#175C85]"
            >
              Load Sample Report
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-semibold text-[#132A26]">Report title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="e.g. Blood Sugar Test"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#D8E5E1] px-4 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#132A26]">Lab name</label>
              <input
                type="text"
                value={labName}
                onChange={(e) => setLabName(e.target.value)}
                placeholder="e.g. City Lab"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#D8E5E1] px-4 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#132A26]">Report date</label>
              <input
                type="date"
                value={reportDate}
                onChange={(e) => setReportDate(e.target.value)}
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#D8E5E1] px-4 text-sm"
              />
            </div>
          </div>

          <input
            type="text"
            value={summaryValues}
            onChange={(e) => setSummaryValues(e.target.value)}
            placeholder="Key values (optional) e.g. Fasting Glucose: 108 mg/dL"
            className="min-h-[46px] w-full rounded-xl border border-[#D8E5E1] px-4 text-sm"
          />

          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => void handleFile(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D8E5E1] bg-[#F6FAF9] px-4 text-sm font-semibold text-[#132A26]"
            >
              <Upload className="h-4 w-4" />
              {imageUrl ? "Change image" : "Attach report image"}
            </button>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              className="min-h-[48px] rounded-xl bg-[#157A5C] px-6 text-sm font-semibold text-white"
            >
              {copy.common.save}
            </button>
            <button
              type="button"
              onClick={() => setShowUpload(false)}
              className="min-h-[48px] rounded-xl border border-[#D8E5E1] px-5 text-sm font-semibold text-[#435E58]"
            >
              {copy.common.cancel}
            </button>
          </div>
        </form>
      )}

      {/* Prescriptions */}
      {(tab === "all" || tab === "prescriptions") && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-[#132A26]">
            Saved Prescriptions ({memberRx.length})
          </h2>
          {memberRx.length === 0 ? (
            <div className="rounded-2xl border border-[#D8E5E1] bg-white p-6 text-sm text-[#5F7973]">
              No prescriptions saved yet.
            </div>
          ) : (
            memberRx.map((rx) => (
              <article
                key={rx.id}
                className="space-y-4 rounded-3xl border border-[#D8E5E1] bg-white p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-[#132A26]">{rx.title}</h3>
                    <p className="mt-0.5 text-sm text-[#5F7973]">
                      {rx.prescriptionDate} · {rx.doctorName}
                      {rx.isSample ? ` · ${copy.common.sampleBadge}` : ""}
                    </p>
                  </div>

                  {confirmDeleteId === rx.id ? (
                    <div className="flex items-center gap-2 no-print">
                      <button
                        type="button"
                        onClick={() => {
                          onDeletePrescription(rx.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[40px] rounded-xl bg-[#9E2121] px-3 text-xs font-semibold text-white"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[40px] rounded-xl border border-[#D8E5E1] px-3 text-xs font-semibold text-[#435E58]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(rx.id)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#D8E5E1] px-3 text-xs font-semibold text-[#5F7973] hover:bg-[#FDECEC] hover:text-[#9E2121] no-print"
                    >
                      <Trash2 className="h-4 w-4" />
                      {copy.common.delete}
                    </button>
                  )}
                </div>

                <div className="overflow-x-auto rounded-2xl border border-[#E6EFEC]">
                  <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                    <thead className="bg-[#EFF6F4] text-xs font-semibold text-[#435E58]">
                      <tr>
                        <th className="px-4 py-2.5">Medicine</th>
                        <th className="px-4 py-2.5">Dosage</th>
                        <th className="px-4 py-2.5">Frequency</th>
                        <th className="px-4 py-2.5">Duration</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6EFEC]">
                      {rx.medicines.map((m) => (
                        <tr key={m.id} className={m.needsVerification ? "bg-[#FEF5E6]/50" : ""}>
                          <td className="px-4 py-2.5 font-medium text-[#132A26]">{m.medicine}</td>
                          <td className="px-4 py-2.5 font-mono text-xs tabular-nums">{m.dosage}</td>
                          <td className="px-4 py-2.5">{m.frequency}</td>
                          <td className="px-4 py-2.5 font-mono text-xs tabular-nums">{m.duration}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="text-sm leading-relaxed text-[#435E58]">
                  {lang === "en" ? rx.summaryEn : rx.summaryHi || rx.summaryEn}
                </p>

                <div className="no-print">
                  <VoiceControls
                    compact
                    textEn={rx.spokenScriptEn || rx.summaryEn}
                    textLocal={rx.spokenScriptHi || rx.summaryHi}
                    defaultLanguage={lang}
                    preferOnlineVoice={preferOnlineVoice}
                    voiceRate={voiceRate}
                    isOnline={isOnline}
                  />
                </div>
              </article>
            ))
          )}
        </section>
      )}

      {/* Diagnostic Reports */}
      {(tab === "all" || tab === "reports") && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-[#132A26]">
            Diagnostic Reports ({memberReports.length})
          </h2>
          {memberReports.length === 0 ? (
            <div className="rounded-2xl border border-[#D8E5E1] bg-white p-6 text-sm text-[#5F7973]">
              No diagnostic reports saved yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {memberReports.map((rep) => (
                <article
                  key={rep.id}
                  className="flex flex-col gap-4 rounded-3xl border border-[#D8E5E1] bg-white p-5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F3FA] text-[#175C85]">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-[#132A26]">{rep.title}</h3>
                        <p className="text-xs text-[#5F7973]">
                          {rep.reportDate} · {rep.labName}
                          {rep.isSample ? ` · ${copy.common.sampleBadge}` : ""}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteReport(rep.id)}
                      aria-label="Delete report"
                      className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#5F7973] hover:bg-[#FDECEC] hover:text-[#9E2121] no-print"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {rep.summaryValues && (
                    <p className="font-mono text-xs text-[#132A26] tabular-nums">
                      {rep.summaryValues}
                    </p>
                  )}

                  {rep.imageDataUrl && (
                    <img
                      src={rep.imageDataUrl}
                      alt={rep.title}
                      referrerPolicy="no-referrer"
                      className="h-48 w-full rounded-2xl border border-[#E6EFEC] object-cover object-top"
                    />
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
