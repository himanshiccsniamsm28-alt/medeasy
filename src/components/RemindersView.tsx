import { useState } from "react";
import {
  AlertTriangle,
  Bell,
  Check,
  Clock,
  Lock,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type {
  DoseLog,
  FamilyMember,
  Language,
  MedicineReminder,
  TimeSlot,
} from "../types/medeasy";
import { getCopy } from "../lib/i18n";
import { todayISO } from "../lib/storage";

interface RemindersViewProps {
  lang: Language;
  activeMember: FamilyMember;
  reminders: MedicineReminder[];
  doseLogs: DoseLog[];
  notificationsEnabled: boolean;
  onAddReminder: (rem: MedicineReminder) => void;
  onDeleteReminder: (id: string) => void;
  onLogDose: (reminderId: string, slot: TimeSlot, status: "taken" | "missed") => void;
  onToggleNotifications: (enabled: boolean) => void;
}

const ALL_SLOTS: TimeSlot[] = ["morning", "afternoon", "evening", "night"];

export function RemindersView({
  lang,
  activeMember,
  reminders,
  doseLogs,
  notificationsEnabled,
  onAddReminder,
  onDeleteReminder,
  onLogDose,
  onToggleNotifications,
}: RemindersViewProps) {
  const copy = getCopy(lang);
  const today = todayISO();

  const [showForm, setShowForm] = useState(false);
  const [medicine, setMedicine] = useState("");
  const [dosage, setDosage] = useState("");
  const [slots, setSlots] = useState<TimeSlot[]>(["morning"]);
  const [exactTime, setExactTime] = useState("08:30");
  const [foodRelation, setFoodRelation] =
    useState<MedicineReminder["foodRelation"]>("after_food");
  const [durationDays, setDurationDays] = useState(5);
  const [verified, setVerified] = useState(false);
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState("");
  const [notifMsg, setNotifMsg] = useState("");

  const memberReminders = reminders.filter((r) => r.memberId === activeMember.id);
  const memberMissedLogs = doseLogs
    .filter((l) => l.memberId === activeMember.id && l.status === "missed")
    .sort((a, b) => (a.date < b.date ? 1 : -1));

  const toggleSlot = (slot: TimeSlot) => {
    setSlots((prev) =>
      prev.includes(slot) ? (prev.length > 1 ? prev.filter((s) => s !== slot) : prev) : [...prev, slot]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!medicine.trim()) {
      setFormError(
        lang === "hi" ? "कृपया दवा का नाम लिखें।" : "Please enter the medicine name."
      );
      return;
    }
    if (!dosage.trim()) {
      setFormError(
        lang === "hi"
          ? "कृपया डॉक्टर द्वारा बताई गई मात्रा लिखें।"
          : "Please enter the verified dosage."
      );
      return;
    }
    if (!verified) {
      setFormError(
        lang === "hi"
          ? "कृपया पुष्टि करें कि यह खुराक पर्चे से जाँच ली गई है।"
          : "Please confirm that you verified this dosage against the prescription."
      );
      return;
    }
    setFormError("");
    onAddReminder({
      id: `rem-${Date.now()}`,
      memberId: activeMember.id,
      medicine: medicine.trim(),
      dosage: dosage.trim(),
      slots,
      exactTime,
      foodRelation,
      durationDays: Math.max(1, Math.min(365, Number(durationDays) || 5)),
      startDate: today,
      verified: true,
      notes: notes.trim() || undefined,
      active: true,
    });
    setMedicine("");
    setDosage("");
    setSlots(["morning"]);
    setNotes("");
    setVerified(false);
    setShowForm(false);
  };

  const handleEnableBrowserAlerts = async () => {
    setNotifMsg("");
    if (typeof window === "undefined" || !("Notification" in window)) {
      setNotifMsg(
        lang === "hi"
          ? "यह ब्राउज़र लोकल नोटिफिकेशन सपोर्ट नहीं करता। आप इस ऐप में अपनी दवा सूची देख सकते हैं।"
          : "Browser notifications are not supported on this device. You can still manage reminders inside MedEasy."
      );
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      if (perm === "granted") {
        onToggleNotifications(true);
        new Notification("MedEasy Reminder", {
          body:
            lang === "hi"
              ? "स्थानीय दवा रिमाइंडर चालू हो गए हैं।"
              : "Local medicine reminders are enabled for this browser.",
        });
        setNotifMsg(
          lang === "hi" ? "नोटिफिकेशन चालू हो गए हैं।" : "Browser reminders enabled."
        );
      } else {
        onToggleNotifications(false);
        setNotifMsg(
          lang === "hi"
            ? "नोटिफिकेशन अनुमति नहीं मिली। आप ऐप में सूची देख सकते हैं।"
            : "Notification permission was declined. Reminders stay visible inside MedEasy."
        );
      }
    } catch {
      setNotifMsg(
        lang === "hi"
          ? "नोटिफिकेशन शुरू नहीं हो सके।"
          : "Could not enable browser notifications in this window."
      );
    }
  };

  if (!activeMember.caregiverAuthorized) {
    return (
      <div className="rounded-3xl border border-[#F2D29B] bg-[#FEF5E6] p-8 text-center">
        <Lock className="mx-auto h-10 w-10 text-[#8C4E00]" />
        <h1 className="mt-3 text-xl font-bold text-[#132A26]">
          {lang === "hi" ? "देखभालकर्ता अनुमति आवश्यक" : "Caregiver permission required"}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#5C3400]">
          {lang === "hi"
            ? `${activeMember.name} की दवा सूची सुरक्षित रखी गई है। इसे देखने के लिए परिवार देखभाल डैशबोर्ड में अनुमति दें।`
            : `${activeMember.name}'s medicine schedule is protected. Enable caregiver access in Family Care Dashboard to view it.`}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#132A26] sm:text-3xl">
            {copy.quickTools.reminders}
          </h1>
          <p className="mt-1 text-sm text-[#435E58]">
            {activeMember.name} · {copy.common.worksOffline}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleEnableBrowserAlerts}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D8E5E1] bg-white px-4 text-sm font-semibold text-[#132A26] hover:bg-[#EFF6F4]"
          >
            <Bell className="h-4 w-4 text-[#175C85]" />
            {notificationsEnabled
              ? lang === "hi"
                ? "अलर्ट चालू हैं"
                : "Alerts On"
              : lang === "hi"
                ? "अलर्ट चालू करें"
                : "Enable Alerts"}
          </button>
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#157A5C] px-4 text-sm font-semibold text-white hover:bg-[#0F6048]"
          >
            <Plus className="h-4 w-4" />
            {lang === "hi" ? "दवा जोड़ें" : "Add Medicine"}
          </button>
        </div>
      </div>

      {notifMsg && (
        <p className="rounded-xl bg-[#E8F3FA] px-4 py-3 text-sm text-[#175C85]">{notifMsg}</p>
      )}

      {/* Safety reminder on missed doses */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#F2D29B] bg-[#FEF5E6] p-4">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#8C4E00]" />
        <p className="text-sm text-[#5C3400]">{copy.common.missedDoseWarning}</p>
      </div>

      {/* Add Medicine Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-3xl border border-[#D8E5E1] bg-white p-6"
        >
          <h2 className="text-lg font-bold text-[#132A26]">
            {lang === "hi" ? "नया दवा रिमाइंडर जोड़ें" : "Add Medicine Reminder"}
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold text-[#132A26]">
                {lang === "hi" ? "दवा का नाम" : "Medicine name"}
              </label>
              <input
                type="text"
                value={medicine}
                onChange={(e) => setMedicine(e.target.value)}
                placeholder="e.g. Tab. Paracetamol"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#D8E5E1] px-4 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#132A26]">
                {lang === "hi" ? "पुष्टि की गई खुराक" : "Verified dosage"}
              </label>
              <input
                type="text"
                value={dosage}
                onChange={(e) => setDosage(e.target.value)}
                placeholder="e.g. 500 mg (1 tablet)"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#D8E5E1] px-4 text-sm"
              />
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-[#132A26]">
              {lang === "hi" ? "लेने का समय चुनें" : "Prescribed timings"}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {ALL_SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => toggleSlot(slot)}
                  className={`min-h-[44px] rounded-xl border px-4 text-sm font-semibold transition-colors ${
                    slots.includes(slot)
                      ? "border-[#157A5C] bg-[#E8F5EF] text-[#157A5C]"
                      : "border-[#D8E5E1] bg-white text-[#435E58]"
                  }`}
                >
                  {copy.slots[slot]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-semibold text-[#132A26]">
                {lang === "hi" ? "सटीक समय" : "First alert time"}
              </label>
              <input
                type="time"
                value={exactTime}
                onChange={(e) => setExactTime(e.target.value)}
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#D8E5E1] px-4 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#132A26]">
                {lang === "hi" ? "खाने के साथ" : "Meal timing"}
              </label>
              <select
                value={foodRelation}
                onChange={(e) =>
                  setFoodRelation(e.target.value as MedicineReminder["foodRelation"])
                }
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#D8E5E1] bg-white px-4 text-sm"
              >
                <option value="after_food">{copy.food.after_food}</option>
                <option value="before_food">{copy.food.before_food}</option>
                <option value="anytime">{copy.food.anytime}</option>
                <option value="unspecified">{copy.food.unspecified}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#132A26]">
                {lang === "hi" ? "दिनों की संख्या" : "Duration (days)"}
              </label>
              <input
                type="number"
                min={1}
                max={365}
                value={durationDays}
                onChange={(e) => setDurationDays(Number(e.target.value))}
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#D8E5E1] px-4 font-mono text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#132A26]">
              {lang === "hi" ? "अतिरिक्त नोट (वैकल्पिक)" : "Notes (optional)"}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={lang === "hi" ? "जैसे: पानी के साथ लें" : "e.g. Take with warm water"}
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#D8E5E1] px-4 text-sm"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-[#F6FAF9] p-3">
            <input
              type="checkbox"
              checked={verified}
              onChange={(e) => setVerified(e.target.checked)}
              className="mt-1 h-5 w-5 accent-[#157A5C]"
            />
            <span className="text-sm text-[#132A26]">
              {lang === "hi"
                ? "मैंने इस दवा का नाम और खुराक डॉक्टर के पर्चे या फार्मासिस्ट से पुष्टि कर ली है।"
                : "I have verified this medicine name and dosage from a prescription or pharmacist."}
            </span>
          </label>

          {formError && <p className="text-sm text-[#9E2121]">{formError}</p>}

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

      {/* Today's Schedule by Slot */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {ALL_SLOTS.map((slot) => {
          const items = memberReminders.filter((r) => r.active && r.slots.includes(slot));
          return (
            <section key={slot} className="rounded-3xl border border-[#D8E5E1] bg-white p-5">
              <div className="flex items-center justify-between border-b border-[#E6EFEC] pb-3">
                <div className="flex items-center gap-2.5">
                  <Clock className="h-5 w-5 text-[#157A5C]" />
                  <h2 className="text-lg font-bold text-[#132A26]">{copy.slots[slot]}</h2>
                </div>
                <span className="font-mono text-xs text-[#5F7973] tabular-nums">
                  {items.length}
                </span>
              </div>

              {items.length === 0 ? (
                <p className="py-5 text-sm text-[#5F7973]">
                  {lang === "hi" ? "इस समय कोई दवा नहीं है।" : "No medicines in this slot."}
                </p>
              ) : (
                <div className="divide-y divide-[#E6EFEC]">
                  {items.map((rem) => {
                    const log = doseLogs.find(
                      (l) => l.reminderId === rem.id && l.date === today && l.slot === slot
                    );
                    return (
                      <div key={`${slot}-${rem.id}`} className="py-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-base font-semibold text-[#132A26]">
                              {rem.medicine}
                            </p>
                            <p className="mt-0.5 text-sm text-[#435E58]">
                              {rem.dosage} · {copy.food[rem.foodRelation]} · {rem.durationDays}{" "}
                              {lang === "hi" ? "दिन" : "days"}
                            </p>
                            {rem.notes && (
                              <p className="mt-0.5 text-xs text-[#5F7973]">{rem.notes}</p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => onDeleteReminder(rem.id)}
                            aria-label="Delete reminder"
                            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#5F7973] hover:bg-[#FDECEC] hover:text-[#9E2121]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onLogDose(rem.id, slot, "taken")}
                            className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition-colors ${
                              log?.status === "taken"
                                ? "bg-[#157A5C] text-white"
                                : "border border-[#D8E5E1] bg-[#F6FAF9] text-[#132A26] hover:bg-[#E8F5EF]"
                            }`}
                          >
                            <Check className="h-4 w-4" />
                            {copy.home.taken}
                          </button>
                          <button
                            type="button"
                            onClick={() => onLogDose(rem.id, slot, "missed")}
                            className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition-colors ${
                              log?.status === "missed"
                                ? "bg-[#9E2121] text-white"
                                : "border border-[#D8E5E1] bg-white text-[#435E58] hover:bg-[#FDECEC] hover:text-[#9E2121]"
                            }`}
                          >
                            <X className="h-4 w-4" />
                            {copy.home.missed}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Missed Dose History */}
      <section className="rounded-3xl border border-[#D8E5E1] bg-white p-6">
        <h2 className="text-lg font-bold text-[#132A26]">
          {lang === "hi" ? "छूटी हुई खुराक का रिकॉर्ड" : "Missed Dose Log"}
        </h2>
        {memberMissedLogs.length === 0 ? (
          <p className="mt-2 text-sm text-[#5F7973]">
            {lang === "hi" ? "कोई छूटी हुई खुराक दर्ज नहीं है।" : "No missed doses recorded."}
          </p>
        ) : (
          <div className="mt-3 divide-y divide-[#E6EFEC]">
            {memberMissedLogs.slice(0, 10).map((log) => {
              const rem = reminders.find((r) => r.id === log.reminderId);
              return (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                >
                  <span className="font-semibold text-[#132A26]">
                    {rem?.medicine || "Medicine"} ({rem?.dosage || ""})
                  </span>
                  <span className="font-mono text-xs text-[#9E2121] tabular-nums">
                    {log.date} · {copy.slots[log.slot]} · {copy.home.missed}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
