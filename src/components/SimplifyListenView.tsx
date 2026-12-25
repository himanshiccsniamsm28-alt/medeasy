import { useState } from "react";
import { AlertTriangle, BookOpen, Loader2, Sparkles } from "lucide-react";
import type {
  FamilyMember,
  Language,
  MedicineReminder,
  PrescriptionRecord,
  SimplifyApiResponse,
} from "../types/medeasy";
import { getCopy, getLanguageOption } from "../lib/i18n";
import { MEDICAL_GLOSSARY } from "../lib/safety";
import { VoiceControls } from "./VoiceControls";

interface SimplifyListenViewProps {
  lang: Language;
  activeMember: FamilyMember;
  prescriptions: PrescriptionRecord[];
  reminders: MedicineReminder[];
  isOnline: boolean;
  preferOnlineVoice: boolean;
  voiceRate: number;
}

export function SimplifyListenView({
  lang,
  activeMember,
  prescriptions,
  reminders,
  isOnline,
  preferOnlineVoice,
  voiceRate,
}: SimplifyListenViewProps) {
  const copy = getCopy(lang);
  const langOpt = getLanguageOption(lang);
  const memberRx = prescriptions.filter((p) => p.memberId === activeMember.id);
  const memberRem = reminders.filter((r) => r.memberId === activeMember.id && r.active);

  const [source, setSource] = useState<string>("schedule");
  const [customText, setCustomText] = useState(
    "Tab. Pantoprazole 40 mg OD AC x 7 days. Tab. Paracetamol 500 mg BD PC x 5 days."
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [aiResult, setAiResult] = useState<SimplifyApiResponse | null>(null);

  const scheduleEn =
    memberRem.length === 0
      ? "There are no active medicines scheduled for today."
      : `Today's medicine schedule for ${activeMember.name}. ` +
        memberRem
          .map(
            (r, i) =>
              `Medicine ${i + 1}: ${r.medicine}, ${r.dosage}, ${r.slots.join(" and ")}, ${copy.food[r.foodRelation].toLowerCase()}.`
          )
          .join(" ") +
        " Never take an extra dose after a missed dose without asking your doctor.";

  const scheduleLocal =
    memberRem.length === 0
      ? copy.home.noUpcoming
      : `${activeMember.name}: ` +
        memberRem
          .map(
            (r, i) =>
              `${i + 1}. ${r.medicine} (${r.dosage}) — ${r.slots.map((s) => copy.slots[s]).join(", ")}, ${copy.food[r.foodRelation]}.`
          )
          .join(" ");

  const selectedRx = memberRx.find((r) => r.id === source);
  const activeEn =
    source === "custom"
      ? aiResult?.spokenScriptEn || aiResult?.simpleEnglish || customText
      : selectedRx
        ? selectedRx.spokenScriptEn || selectedRx.summaryEn
        : scheduleEn;
  const activeLocal =
    source === "custom"
      ? aiResult?.spokenScriptHi || aiResult?.simpleHindi || customText
      : selectedRx
        ? selectedRx.spokenScriptHi || selectedRx.summaryHi
        : scheduleLocal;

  const handleSimplify = async () => {
    const textToExplain =
      source === "custom"
        ? customText.trim()
        : selectedRx
          ? selectedRx.rawText || selectedRx.summaryEn
          : scheduleEn;

    if (!textToExplain) return;
    if (!isOnline) {
      setError("Internet is needed for AI translation. Offline glossary terms are below.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/simplify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: textToExplain,
          language: lang === "en" ? "hi" : lang,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not simplify text.");
      setAiResult(data as SimplifyApiResponse);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not simplify instructions.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#132A26] sm:text-3xl">
          {copy.quickTools.listen}
        </h1>
        <p className="mt-1 text-sm text-[#435E58]">
          Pick a schedule or prescription, translate into {langOpt.nativeName} ({langOpt.englishName}), and listen aloud.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Source Picker */}
        <section className="space-y-3 rounded-3xl border border-[#D8E5E1] bg-white p-5 lg:col-span-5">
          <p className="text-sm font-bold text-[#132A26]">1. Choose what to understand</p>
          <button
            type="button"
            onClick={() => {
              setSource("schedule");
              setAiResult(null);
            }}
            className={`flex min-h-[48px] w-full flex-col items-start rounded-xl border px-4 py-2.5 text-left ${
              source === "schedule"
                ? "border-[#157A5C] bg-[#E8F5EF] text-[#132A26]"
                : "border-[#D8E5E1] bg-white text-[#435E58]"
            }`}
          >
            <span className="text-sm font-semibold">{copy.home.upcomingTitle}</span>
            <span className="text-xs text-[#5F7973]">{memberRem.length} active</span>
          </button>

          {memberRx.map((rx) => (
            <button
              key={rx.id}
              type="button"
              onClick={() => {
                setSource(rx.id);
                setAiResult(null);
              }}
              className={`flex min-h-[48px] w-full flex-col items-start rounded-xl border px-4 py-2.5 text-left ${
                source === rx.id
                  ? "border-[#157A5C] bg-[#E8F5EF] text-[#132A26]"
                  : "border-[#D8E5E1] bg-white text-[#435E58]"
              }`}
            >
              <span className="text-sm font-semibold">{rx.title}</span>
              <span className="text-xs text-[#5F7973]">
                {rx.prescriptionDate} · {rx.medicines.length} medicines
              </span>
            </button>
          ))}

          <button
            type="button"
            onClick={() => {
              setSource("custom");
              setAiResult(null);
            }}
            className={`flex min-h-[48px] w-full flex-col items-start rounded-xl border px-4 py-2.5 text-left ${
              source === "custom"
                ? "border-[#157A5C] bg-[#E8F5EF] text-[#132A26]"
                : "border-[#D8E5E1] bg-white text-[#435E58]"
            }`}
          >
            <span className="text-sm font-semibold">Paste Medical Text</span>
            <span className="text-xs text-[#5F7973]">Translate any note into {langOpt.nativeName}</span>
          </button>

          {source === "custom" && (
            <textarea
              rows={3}
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="e.g. Tab. Amoxicillin 250 mg TID PC x 5 days"
              className="w-full rounded-xl border border-[#D8E5E1] bg-[#F6FAF9] p-3 text-sm"
            />
          )}

          <button
            type="button"
            onClick={handleSimplify}
            disabled={loading}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#132A26] px-4 text-sm font-semibold text-white hover:bg-[#1E3F39] disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Explain in {langOpt.nativeName} & English
          </button>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-[#F3C2C2] bg-[#FDECEC] p-3 text-xs text-[#9E2121]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </section>

        {/* Playback & Explanation */}
        <section className="space-y-5 lg:col-span-7">
          <VoiceControls
            textEn={activeEn}
            textLocal={activeLocal}
            defaultLanguage={lang}
            preferOnlineVoice={preferOnlineVoice}
            voiceRate={voiceRate}
            isOnline={isOnline}
            label={`2. Listen in ${langOpt.nativeName} or English`}
          />

          <div className="space-y-4 rounded-3xl border border-[#D8E5E1] bg-white p-6">
            <div>
              <p className="text-xs font-semibold text-[#175C85]">
                {lang === "en" ? "हिंदी (Hindi)" : `${langOpt.nativeName} (${langOpt.englishName})`}
              </p>
              <p className="mt-2 text-lg leading-relaxed text-[#132A26]">
                {aiResult?.simpleHindi || activeLocal}
              </p>
            </div>
            <hr className="border-[#E6EFEC]" />
            <div>
              <p className="text-xs font-semibold text-[#5F7973]">Simple English</p>
              <p className="mt-2 text-base leading-relaxed text-[#435E58]">
                {aiResult?.simpleEnglish || activeEn}
              </p>
            </div>

            {aiResult?.terms && aiResult.terms.length > 0 && (
              <div className="divide-y divide-[#E6EFEC] rounded-2xl border border-[#E6EFEC] px-4">
                {aiResult.terms.map((t, i) => (
                  <div key={i} className="py-2.5 text-sm">
                    <span className="font-mono font-semibold text-[#157A5C]">{t.term}</span>
                    <span className="text-[#435E58]"> — {lang === "en" ? t.meaningEn : t.meaningHi}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Compact Offline Glossary */}
      <details className="rounded-3xl border border-[#D8E5E1] bg-white p-5">
        <summary className="flex cursor-pointer list-none items-center gap-3 text-base font-bold text-[#132A26]">
          <BookOpen className="h-5 w-5 text-[#175C85]" />
          Common Prescription Words ({copy.common.worksOffline})
        </summary>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {MEDICAL_GLOSSARY.map((item) => (
            <div key={item.code} className="rounded-2xl border border-[#E6EFEC] bg-[#F6FAF9] p-3.5">
              <p className="text-sm font-bold text-[#132A26]">
                {lang === "hi" ? item.titleHi : item.titleEn}
              </p>
              <p className="mt-1 text-xs text-[#435E58]">
                {lang === "hi" ? item.meaningHi : item.meaningEn}
              </p>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}
