import { useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  Camera,
  Check,
  ChevronRight,
  Clock,
  FileText,
  PackageCheck,
  Pill,
  Users,
  Volume2,
  X,
} from "lucide-react";
import type {
  DoseLog,
  FamilyMember,
  Language,
  MedicineReminder,
  TimeSlot,
  ViewId,
} from "../types/medeasy";
import { getCopy } from "../lib/i18n";
import { HERO_BANNER_URL } from "../lib/media";
import { todayISO } from "../lib/storage";

interface HomeDashboardProps {
  lang: Language;
  activeMember: FamilyMember;
  prescriptionsCount: number;
  needsVerificationCount: number;
  expiryAlertCount: number;
  reminders: MedicineReminder[];
  doseLogs: DoseLog[];
  hasSampleData: boolean;
  isOnline: boolean;
  onNavigate: (view: ViewId) => void;
  onLogDose: (reminderId: string, slot: TimeSlot, status: "taken" | "missed") => void;
}

const SLOT_ORDER: TimeSlot[] = ["morning", "afternoon", "evening", "night"];

export function HomeDashboard({
  lang,
  activeMember,
  prescriptionsCount,
  needsVerificationCount,
  expiryAlertCount,
  reminders,
  doseLogs,
  hasSampleData,
  isOnline,
  onNavigate,
  onLogDose,
}: HomeDashboardProps) {
  const copy = getCopy(lang);
  const [heroError, setHeroError] = useState(false);
  const today = todayISO();

  const todayDoses = reminders
    .filter((r) => r.active && r.memberId === activeMember.id)
    .flatMap((rem) =>
      rem.slots.map((slot) => {
        const log = doseLogs.find(
          (l) => l.reminderId === rem.id && l.date === today && l.slot === slot
        );
        return {
          key: `${rem.id}-${slot}`,
          reminder: rem,
          slot,
          status: log?.status ?? "pending",
        };
      })
    )
    .sort((a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot));

  const pendingCount = todayDoses.filter((d) => d.status === "pending").length;

  // 6 distinct, zero-overlap actions
  const hubItems: {
    id: ViewId;
    title: string;
    desc: string;
    icon: typeof Camera;
    tint: string;
    meta?: string;
  }[] = [
    {
      id: "scanner",
      title: copy.quickTools.scan,
      desc: copy.quickTools.scanDesc,
      icon: Camera,
      tint: "bg-[#E8F5EF] text-[#157A5C]",
      meta: copy.common.offlineNote,
    },
    {
      id: "reminders",
      title: copy.quickTools.reminders,
      desc: copy.quickTools.remindersDesc,
      icon: Clock,
      tint: "bg-[#E8F3FA] text-[#175C85]",
      meta: `${pendingCount} pending`,
    },
    {
      id: "expiry",
      title: copy.quickTools.expiry,
      desc: copy.quickTools.expiryDesc,
      icon: PackageCheck,
      tint: expiryAlertCount > 0 ? "bg-[#FEF5E6] text-[#8C4E00]" : "bg-[#E8F5EF] text-[#157A5C]",
      meta: expiryAlertCount > 0 ? `${expiryAlertCount} alert(s)` : "Photo scan + alerts",
    },
    {
      id: "listen",
      title: copy.quickTools.listen,
      desc: copy.quickTools.listenDesc,
      icon: Volume2,
      tint: "bg-[#E8F3FA] text-[#175C85]",
      meta: "8 Indian languages",
    },
    {
      id: "records",
      title: copy.quickTools.records,
      desc: copy.quickTools.recordsDesc,
      icon: FileText,
      tint: needsVerificationCount > 0 ? "bg-[#FEF5E6] text-[#8C4E00]" : "bg-[#E8F5EF] text-[#157A5C]",
      meta:
        needsVerificationCount > 0
          ? `${prescriptionsCount} saved · ${needsVerificationCount} need check`
          : `${prescriptionsCount} saved`,
    },
    {
      id: "family",
      title: copy.quickTools.family,
      desc: copy.quickTools.familyDesc,
      icon: Users,
      tint: "bg-[#E8F3FA] text-[#175C85]",
      meta: activeMember.name.split(" ")[0],
    },
  ];

  return (
    <div className="space-y-8">
      {/* Compact Hero Split */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-3xl border border-[#D8E5E1] bg-white p-6 sm:p-8 lg:col-span-7">
          <div>
            <p className="text-sm font-medium text-[#5F7973]">
              {copy.home.welcomePrefix} {activeMember.name} ·{" "}
              {isOnline ? copy.home.onlineLabel : copy.home.offlineLabel}
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#132A26] sm:text-4xl">
              {copy.tagline}
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#435E58]">
              {copy.mission}
            </p>
            {hasSampleData && (
              <p className="mt-4 text-xs font-medium text-[#8C4E00]">{copy.home.sampleNotice}</p>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate("scanner")}
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#157A5C] px-6 text-base font-semibold text-white hover:bg-[#0F6048] whitespace-nowrap"
            >
              <Camera className="h-5 w-5" />
              {copy.home.scanCta}
            </button>
            <button
              type="button"
              onClick={() => onNavigate("demo")}
              className="inline-flex min-h-[52px] items-center justify-center gap-1.5 rounded-xl border border-[#D8E5E1] bg-[#F6FAF9] px-5 text-base font-semibold text-[#132A26] hover:bg-[#EFF6F4] whitespace-nowrap"
            >
              {copy.home.demoCta}
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-3xl border border-[#D8E5E1] bg-[#EFF6F4] lg:col-span-5">
          {!heroError ? (
            <img
              src={HERO_BANNER_URL}
              alt="Family member helping an elderly grandfather review his medicine schedule"
              referrerPolicy="no-referrer"
              onError={() => setHeroError(true)}
              className="h-52 w-full object-cover object-center lg:h-full"
            />
          ) : (
            <div className="flex h-52 w-full flex-col items-center justify-center bg-gradient-to-br from-[#E8F5EF] to-[#E8F3FA] p-6 text-center lg:h-full">
              <Pill className="h-12 w-12 text-[#157A5C]" />
              <p className="mt-3 font-semibold text-[#132A26]">{copy.brand}</p>
            </div>
          )}
        </div>
      </section>

      {/* 6 Distinct Actions (no duplicate cards) */}
      <section>
        <h2 className="mb-4 text-xl font-bold text-[#132A26]">{copy.home.hubTitle}</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {hubItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="group flex min-h-[112px] items-start gap-4 rounded-2xl border border-[#D8E5E1] bg-white p-5 text-left hover:border-[#157A5C]/40 hover:bg-[#FCFEFD] transition-colors"
              >
                <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${item.tint}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-[#132A26] group-hover:text-[#157A5C]">
                      {item.title}
                    </h3>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#5F7973]" />
                  </div>
                  <p className="mt-1 text-sm text-[#435E58]">{item.desc}</p>
                  {item.meta && (
                    <p className="mt-2 text-xs font-medium text-[#5F7973]">{item.meta}</p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Today's Medicines */}
      <section className="rounded-3xl border border-[#D8E5E1] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D8E5E1] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5EF] text-[#157A5C]">
              <CalendarClock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#132A26]">{copy.home.upcomingTitle}</h2>
              <p className="text-xs text-[#5F7973]">
                {activeMember.name} · {pendingCount} pending · {today}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("reminders")}
            className="inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-[#157A5C] hover:underline whitespace-nowrap"
          >
            {copy.home.viewAll}
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {!activeMember.caregiverAuthorized ? (
          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-[#F2D29B] bg-[#FEF5E6] p-4">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#8C4E00]" />
            <p className="text-sm text-[#5C3400]">
              Enable caregiver consent in Family Care to view this member's schedule.
            </p>
          </div>
        ) : todayDoses.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-base text-[#435E58]">{copy.home.noUpcoming}</p>
            <button
              type="button"
              onClick={() => onNavigate("reminders")}
              className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-[#157A5C] px-5 text-sm font-semibold text-white"
            >
              {copy.home.addFirstReminder}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#E6EFEC]">
            {todayDoses.slice(0, 4).map(({ key, reminder, slot, status }) => (
              <div
                key={key}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-base font-semibold text-[#132A26]">
                    {reminder.medicine}
                    {reminder.isSample && (
                      <span className="ml-2 text-xs font-normal text-[#8C4E00]">
                        · {copy.common.sampleBadge}
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 text-sm text-[#435E58]">
                    {reminder.dosage} · {copy.slots[slot]} · {copy.food[reminder.foodRelation]}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onLogDose(reminder.id, slot, "taken")}
                    className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-sm font-semibold whitespace-nowrap ${
                      status === "taken"
                        ? "bg-[#157A5C] text-white"
                        : "border border-[#D8E5E1] bg-[#F6FAF9] text-[#132A26] hover:bg-[#E8F5EF]"
                    }`}
                  >
                    <Check className="h-4 w-4" />
                    {copy.home.markTaken}
                  </button>
                  <button
                    type="button"
                    onClick={() => onLogDose(reminder.id, slot, "missed")}
                    className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-sm font-semibold whitespace-nowrap ${
                      status === "missed"
                        ? "bg-[#9E2121] text-white"
                        : "border border-[#D8E5E1] bg-white text-[#435E58] hover:bg-[#FDECEC] hover:text-[#9E2121]"
                    }`}
                  >
                    <X className="h-4 w-4" />
                    {copy.home.markMissed}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
