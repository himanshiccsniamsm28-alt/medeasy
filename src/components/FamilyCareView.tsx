import { useState } from "react";
import { CheckCircle2, Lock, Plus, ShieldCheck, Trash2, Users } from "lucide-react";
import type {
  DoseLog,
  FamilyMember,
  Language,
  MedicineReminder,
  PrescriptionRecord,
} from "../types/medeasy";
import { getCopy } from "../lib/i18n";

interface FamilyCareViewProps {
  lang: Language;
  members: FamilyMember[];
  activeMemberId: string;
  prescriptions: PrescriptionRecord[];
  reminders: MedicineReminder[];
  doseLogs: DoseLog[];
  onSelectMember: (id: string) => void;
  onAddMember: (member: FamilyMember) => void;
  onToggleConsent: (id: string) => void;
  onDeleteMember: (id: string) => void;
}

export function FamilyCareView({
  lang,
  members,
  activeMemberId,
  prescriptions,
  reminders,
  doseLogs,
  onSelectMember,
  onAddMember,
  onToggleConsent,
  onDeleteMember,
}: FamilyCareViewProps) {
  const copy = getCopy(lang);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [relation, setRelation] = useState("Parent");
  const [age, setAge] = useState("");
  const [allergies, setAllergies] = useState("");
  const [caregiverName, setCaregiverName] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(
        lang === "hi" ? "कृपया सदस्य का नाम लिखें।" : "Please enter the family member's name."
      );
      return;
    }
    setError("");
    onAddMember({
      id: `member-${Date.now()}`,
      name: name.trim(),
      relation: relation.trim() || "Family",
      age: age.trim(),
      allergies: allergies.trim(),
      caregiverAuthorized: consent,
      caregiverName: caregiverName.trim() || "Primary Caregiver",
      createdAt: new Date().toISOString(),
    });
    setName("");
    setAge("");
    setAllergies("");
    setCaregiverName("");
    setConsent(false);
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#132A26] sm:text-3xl">
            {copy.quickTools.family}
          </h1>
          <p className="mt-1 text-sm text-[#435E58]">
            {lang === "hi"
              ? "परिवार के हर सदस्य के पर्चे, दवा समय और छूटी खुराक अलग व सुरक्षित रखें।"
              : "Manage separate profiles, prescriptions, schedules, and caregiver permissions safely."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#157A5C] px-5 text-sm font-semibold text-white hover:bg-[#0F6048]"
        >
          <Plus className="h-4 w-4" />
          {lang === "hi" ? "सदस्य जोड़ें" : "Add Family Member"}
        </button>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-[#BDD9EA] bg-[#E8F3FA] p-4 text-sm text-[#175C85]">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />
        <p>
          {lang === "hi"
            ? "गोपनीयता सुरक्षा: जब तक देखभालकर्ता अनुमति चालू न हो, किसी भी सदस्य की मेडिकल जानकारी छिपी रहती है।"
            : "Privacy first: A family member's medical records, schedules, and missed doses remain hidden until caregiver permission is explicitly enabled."}
        </p>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-3xl border border-[#D8E5E1] bg-white p-6"
        >
          <h2 className="text-lg font-bold text-[#132A26]">
            {lang === "hi" ? "नए परिवार सदस्य की प्रोफ़ाइल" : "Create Family Profile"}
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-[#132A26]">
                {lang === "hi" ? "पूरा नाम" : "Full name"}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Meena Devi"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#D8E5E1] px-4 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#132A26]">
                {lang === "hi" ? "रिश्ता" : "Relation"}
              </label>
              <input
                type="text"
                value={relation}
                onChange={(e) => setRelation(e.target.value)}
                placeholder="Mother / Grandfather"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#D8E5E1] px-4 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#132A26]">
                {lang === "hi" ? "उम्र" : "Age"}
              </label>
              <input
                type="text"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="e.g. 68"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#D8E5E1] px-4 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold text-[#132A26]">
                {lang === "hi" ? "ज्ञात एलर्जी (यदि हो)" : "Known allergies (optional)"}
              </label>
              <input
                type="text"
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                placeholder="e.g. Penicillin"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#D8E5E1] px-4 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#132A26]">
                {lang === "hi" ? "अधिकृत देखभालकर्ता" : "Authorised caregiver name"}
              </label>
              <input
                type="text"
                value={caregiverName}
                onChange={(e) => setCaregiverName(e.target.value)}
                placeholder="e.g. Rajesh (Son)"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#D8E5E1] px-4 text-sm"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-[#F6FAF9] p-3">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-1 h-5 w-5 accent-[#157A5C]"
            />
            <span className="text-sm text-[#132A26]">
              {lang === "hi"
                ? "यह सदस्य अधिकृत देखभालकर्ता को अपने पर्चे और दवा सूची देखने की अनुमति देता है।"
                : "This member authorises the caregiver to view their prescriptions, schedules, and missed-dose alerts."}
            </span>
          </label>

          {error && <p className="text-sm text-[#9E2121]">{error}</p>}

          <div className="flex gap-3">
            <button
              type="submit"
              className="min-h-[48px] rounded-xl bg-[#157A5C] px-6 text-sm font-semibold text-white hover:bg-[#0F6048]"
            >
              {copy.common.save}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="min-h-[48px] rounded-xl border border-[#D8E5E1] px-5 text-sm font-semibold text-[#435E58]"
            >
              {copy.common.cancel}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {members.map((member) => {
          const isActive = member.id === activeMemberId;
          const rxCount = prescriptions.filter((p) => p.memberId === member.id).length;
          const remCount = reminders.filter((r) => r.memberId === member.id && r.active).length;
          const missedCount = doseLogs.filter(
            (l) => l.memberId === member.id && l.status === "missed"
          ).length;

          return (
            <article
              key={member.id}
              className={`rounded-3xl border bg-white p-6 ${
                isActive ? "border-[#157A5C]" : "border-[#D8E5E1]"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E8F5EF] text-[#157A5C]">
                    <Users className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[#132A26]">{member.name}</h2>
                    <p className="text-sm text-[#5F7973]">
                      {member.relation}
                      {member.age ? ` · ${member.age} yrs` : ""}
                      {member.isSample ? ` · ${copy.common.sampleBadge}` : ""}
                    </p>
                  </div>
                </div>

                {members.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteMember(member.id)}
                    aria-label="Remove family member"
                    className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#5F7973] hover:bg-[#FDECEC] hover:text-[#9E2121]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              {member.caregiverAuthorized ? (
                <div className="mt-5 grid grid-cols-3 gap-3 border-y border-[#E6EFEC] py-4 text-center">
                  <div>
                    <p className="font-mono text-2xl font-semibold text-[#132A26] tabular-nums">
                      {rxCount}
                    </p>
                    <p className="text-xs text-[#5F7973]">
                      {lang === "hi" ? "पर्चे" : "Prescriptions"}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-2xl font-semibold text-[#175C85] tabular-nums">
                      {remCount}
                    </p>
                    <p className="text-xs text-[#5F7973]">
                      {lang === "hi" ? "दवाएँ" : "Scheduled"}
                    </p>
                  </div>
                  <div>
                    <p
                      className={`font-mono text-2xl font-semibold tabular-nums ${
                        missedCount > 0 ? "text-[#9E2121]" : "text-[#157A5C]"
                      }`}
                    >
                      {missedCount}
                    </p>
                    <p className="text-xs text-[#5F7973]">
                      {lang === "hi" ? "छूटी खुराक" : "Missed"}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="mt-5 flex items-center gap-3 rounded-2xl bg-[#FEF5E6] p-4 text-sm text-[#8C4E00]">
                  <Lock className="h-5 w-5 shrink-0" />
                  <span>
                    {lang === "hi"
                      ? "रिकॉर्ड छिपे हैं। देखभालकर्ता अनुमति चालू करने पर दिखेंगे।"
                      : "Medical records hidden until caregiver consent is enabled."}
                  </span>
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-[#132A26]">
                  <input
                    type="checkbox"
                    checked={member.caregiverAuthorized}
                    onChange={() => onToggleConsent(member.id)}
                    className="h-5 w-5 accent-[#157A5C]"
                  />
                  {lang === "hi" ? "देखभालकर्ता अनुमति" : "Caregiver access allowed"}
                </label>

                <button
                  type="button"
                  onClick={() => onSelectMember(member.id)}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition-colors ${
                    isActive
                      ? "bg-[#E8F5EF] text-[#157A5C]"
                      : "bg-[#157A5C] text-white hover:bg-[#0F6048]"
                  }`}
                >
                  {isActive && <CheckCircle2 className="h-4 w-4" />}
                  {isActive
                    ? lang === "hi"
                      ? "सक्रिय सदस्य"
                      : "Active Profile"
                    : lang === "hi"
                      ? "यह प्रोफ़ाइल चुनें"
                      : "Switch Profile"}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
