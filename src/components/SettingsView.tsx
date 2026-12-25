import { useState } from "react";
import {
  CheckCircle2,
  Download,
  RefreshCw,
  Trash2,
  Wifi,
  WifiOff,
} from "lucide-react";
import type {
  AppSettings,
  FamilyMember,
  Language,
  MedEasyState,
  TextSize,
} from "../types/medeasy";
import { getCopy, LANGUAGE_OPTIONS } from "../lib/i18n";

interface SettingsViewProps {
  state: MedEasyState;
  isOnline: boolean;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onToggleConsent: (memberId: string) => void;
  onSyncNow: () => void;
  onLoadSampleData: () => void;
  onDeleteAllData: () => void;
}

export function SettingsView({
  state,
  isOnline,
  onUpdateSettings,
  onToggleConsent,
  onSyncNow,
  onLoadSampleData,
  onDeleteAllData,
}: SettingsViewProps) {
  const { settings, members, prescriptions, reports, lastSyncedAt } = state;
  const lang: Language = settings.language;
  const copy = getCopy(lang);
  const [confirmReset, setConfirmReset] = useState(false);

  const unsyncedCount =
    prescriptions.filter((p) => !p.synced).length + reports.filter((r) => !r.synced).length;

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `medeasy-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#132A26] sm:text-3xl">
          {copy.quickTools.settings}
        </h1>
        <p className="mt-1 text-sm text-[#435E58]">
          {lang === "hi"
            ? "भाषा, अक्षरों का आकार, आवाज़, ऑफ़लाइन स्टोरेज और गोपनीयता नियंत्रण।"
            : "Language, readable text size, voice assistance, offline storage, and caregiver privacy."}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Language & Accessibility */}
        <section className="space-y-5 rounded-3xl border border-[#D8E5E1] bg-white p-6">
          <h2 className="text-lg font-bold text-[#132A26]">
            {lang === "hi" ? "भाषा और पढ़ने की सुविधा" : "Language & Accessibility"}
          </h2>

          <div>
            <p className="text-sm font-semibold text-[#132A26]">
              App Language (8 Indian Languages)
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => onUpdateSettings({ language: opt.code })}
                  className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl border px-2 py-1.5 text-center transition-colors ${
                    lang === opt.code
                      ? "border-[#157A5C] bg-[#E8F5EF] text-[#157A5C]"
                      : "border-[#D8E5E1] bg-white text-[#435E58] hover:bg-[#F6FAF9]"
                  }`}
                >
                  <span className="text-sm font-bold leading-tight">{opt.nativeName}</span>
                  <span className="text-[11px] opacity-80">{opt.englishName}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-[#132A26]">
              {lang === "hi" ? "अक्षरों का आकार" : "Text size"}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(
                [
                  ["normal", lang === "hi" ? "सामान्य" : "Normal"],
                  ["large", lang === "hi" ? "बड़ा" : "Large"],
                  ["xlarge", lang === "hi" ? "बहुत बड़ा" : "Extra Large"],
                ] as [TextSize, string][]
              ).map(([size, label]) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => onUpdateSettings({ textSize: size })}
                  className={`min-h-[44px] rounded-xl border px-4 text-sm font-semibold ${
                    settings.textSize === size
                      ? "border-[#157A5C] bg-[#E8F5EF] text-[#157A5C]"
                      : "border-[#D8E5E1] bg-white text-[#435E58]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#132A26]">
              {lang === "hi" ? "आवाज़ की गति" : "Voice reading speed"}:{" "}
              <span className="font-mono tabular-nums">{settings.voiceRate.toFixed(1)}x</span>
            </label>
            <input
              type="range"
              min={0.7}
              max={1.1}
              step={0.1}
              value={settings.voiceRate}
              onChange={(e) => onUpdateSettings({ voiceRate: Number(e.target.value) })}
              className="mt-2 w-full accent-[#157A5C]"
            />
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-[#F6FAF9] p-4">
            <span className="text-sm font-medium text-[#132A26]">
              {lang === "hi"
                ? "ऑनलाइन रहने पर स्पष्ट AI आवाज़ उपयोग करें"
                : "Prefer clear AI voice when online (falls back offline)"}
            </span>
            <input
              type="checkbox"
              checked={settings.preferOnlineVoice}
              onChange={(e) => onUpdateSettings({ preferOnlineVoice: e.target.checked })}
              className="h-5 w-5 accent-[#157A5C]"
            />
          </label>
        </section>

        {/* Offline & Sync Status */}
        <section className="space-y-5 rounded-3xl border border-[#D8E5E1] bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#132A26]">
              {lang === "hi" ? "ऑफ़लाइन और सिंक सुविधा" : "Offline Access & Sync"}
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                isOnline ? "text-[#157A5C]" : "text-[#8C4E00]"
              }`}
            >
              {isOnline ? <Wifi className="h-4 w-4" /> : <WifiOff className="h-4 w-4" />}
              {isOnline ? "Online" : "Offline"}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-[#E8F5EF] p-4 text-sm">
              <p className="font-semibold text-[#157A5C]">{copy.common.worksOffline}</p>
              <ul className="mt-2 space-y-1 text-xs text-[#132A26]">
                <li>· Saved prescriptions & records</li>
                <li>· Medicine schedules & logs</li>
                <li>· Expiry tracker & stock</li>
                <li>· Common medical glossary</li>
                <li>· Device voice reading</li>
              </ul>
            </div>
            <div className="rounded-2xl bg-[#E8F3FA] p-4 text-sm">
              <p className="font-semibold text-[#175C85]">{copy.common.offlineNote}</p>
              <ul className="mt-2 space-y-1 text-xs text-[#132A26]">
                <li>· AI prescription scanning (OCR)</li>
                <li>· AI Hindi/English simplification</li>
                <li>· Deeper AI safety check</li>
                <li>· Natural AI voice audio</li>
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6EFEC] bg-[#F6FAF9] p-4">
            <div className="text-xs text-[#435E58]">
              <p>
                {lang === "hi" ? "ब्राउज़र में सुरक्षित" : "Stored locally on this device"} ·{" "}
                <span className="font-mono tabular-nums">{unsyncedCount}</span>{" "}
                {lang === "hi" ? "नए रिकॉर्ड सिंक के लिए तैयार" : "pending sync"}
              </p>
              {lastSyncedAt && (
                <p className="mt-0.5 text-[#5F7973]">
                  Last checked: {new Date(lastSyncedAt).toLocaleString()}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onSyncNow}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#157A5C] px-4 text-xs font-semibold text-white hover:bg-[#0F6048]"
            >
              <RefreshCw className="h-4 w-4" />
              {lang === "hi" ? "रिकॉर्ड सिंक करें" : "Mark Synced"}
            </button>
          </div>
        </section>
      </div>

      {/* Caregiver Privacy Permissions */}
      <section className="rounded-3xl border border-[#D8E5E1] bg-white p-6">
        <h2 className="text-lg font-bold text-[#132A26]">
          {lang === "hi" ? "देखभालकर्ता गोपनीयता अनुमतियाँ" : "Caregiver Permissions"}
        </h2>
        <div className="mt-4 divide-y divide-[#E6EFEC]">
          {members.map((m: FamilyMember) => (
            <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="text-sm font-semibold text-[#132A26]">{m.name}</p>
                <p className="text-xs text-[#5F7973]">{m.relation}</p>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-[#132A26]">
                <input
                  type="checkbox"
                  checked={m.caregiverAuthorized}
                  onChange={() => onToggleConsent(m.id)}
                  className="h-5 w-5 accent-[#157A5C]"
                />
                {m.caregiverAuthorized
                  ? lang === "hi"
                    ? "अनुमति प्राप्त"
                    : "Authorised"
                  : lang === "hi"
                    ? "लॉक है"
                    : "Hidden"}
              </label>
            </div>
          ))}
        </div>
      </section>

      {/* Profile & Data Controls */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#D8E5E1] bg-white p-6">
        <div className="w-full max-w-sm">
          <label className="block text-sm font-semibold text-[#132A26]">
            {lang === "hi" ? "मुख्य देखभालकर्ता नाम" : "Primary caregiver profile name"}
          </label>
          <input
            type="text"
            value={settings.profileName}
            onChange={(e) => onUpdateSettings({ profileName: e.target.value })}
            className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#D8E5E1] px-4 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D8E5E1] bg-[#F6FAF9] px-4 text-sm font-semibold text-[#132A26]"
          >
            <Download className="h-4 w-4" />
            {lang === "hi" ? "डेटा बैकअप डाउनलोड" : "Export Backup"}
          </button>

          <button
            type="button"
            onClick={onLoadSampleData}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#E8F3FA] px-4 text-sm font-semibold text-[#175C85]"
          >
            <CheckCircle2 className="h-4 w-4" />
            {lang === "hi" ? "नमूना डेटा रीसेट करें" : "Restore Sample Data"}
          </button>

          {confirmReset ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onDeleteAllData();
                  setConfirmReset(false);
                }}
                className="min-h-[44px] rounded-xl bg-[#9E2121] px-4 text-sm font-semibold text-white"
              >
                {lang === "hi" ? "हाँ, सब हटाएँ" : "Confirm Delete All"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[44px] rounded-xl border border-[#D8E5E1] px-3 text-sm font-semibold"
              >
                {copy.common.cancel}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#F3C2C2] bg-[#FDECEC] px-4 text-sm font-semibold text-[#9E2121]"
            >
              <Trash2 className="h-4 w-4" />
              {lang === "hi" ? "सारा स्थानीय डेटा हटाएँ" : "Delete All Data"}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
