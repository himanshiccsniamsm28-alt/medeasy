import { useEffect, useState } from "react";
import {
  Camera,
  Clock,
  FileText,
  Home,
  Menu,
  PackageCheck,
  PlayCircle,
  Settings,
  Users,
  Volume2,
  X,
} from "lucide-react";
import type {
  AppSettings,
  DiagnosticReport,
  FamilyMember,
  InventoryItem,
  Language,
  MedEasyState,
  MedicineReminder,
  PrescriptionRecord,
  TimeSlot,
  ViewId,
} from "./types/medeasy";
import { getCopy, LANGUAGE_OPTIONS } from "./lib/i18n";
import { getExpiryStatus, runLocalSafetyCheck } from "./lib/safety";
import {
  clearAllLocalData,
  createSampleState,
  loadState,
  saveState,
  todayISO,
} from "./lib/storage";
import { HomeDashboard } from "./components/HomeDashboard";
import { PrescriptionScanner } from "./components/PrescriptionScanner";
import { SimplifyListenView } from "./components/SimplifyListenView";
import { RemindersView } from "./components/RemindersView";
import { FamilyCareView } from "./components/FamilyCareView";
import { RecordsView } from "./components/RecordsView";
import { ExpiryTrackerView } from "./components/ExpiryTrackerView";
import { DemoJourney } from "./components/DemoJourney";
import { SettingsView } from "./components/SettingsView";

export default function App() {
  const [state, setState] = useState<MedEasyState>(() => loadState());
  const [view, setView] = useState<ViewId>("home");
  const [moreOpen, setMoreOpen] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [toast, setToast] = useState<string>("");

  const lang = state.settings.language;
  const copy = getCopy(lang);

  useEffect(() => {
    document.documentElement.dataset.textSize = state.settings.textSize;
  }, [state.settings.textSize]);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      setToast("Back online — AI features ready.");
    };
    const onOffline = () => {
      setIsOnline(false);
      setToast("Offline mode — saved records remain available.");
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(""), 3000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const navigate = (next: ViewId) => {
    setView(next);
    setMoreOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const activeMember =
    state.members.find((m) => m.id === state.activeMemberId) ?? state.members[0];

  const memberPrescriptions = state.prescriptions.filter(
    (p) => p.memberId === activeMember.id
  );
  const memberInventory = state.inventory.filter((i) => i.memberId === activeMember.id);

  const needsVerificationCount = runLocalSafetyCheck(
    memberPrescriptions,
    memberInventory
  ).filter((f) => f.category === "unclear_name" || f.category === "missing_dosage").length;

  const expiryAlertCount = memberInventory.filter((i) => {
    const s = getExpiryStatus(i.expiryDate).status;
    return s === "expired" || s === "expiring";
  }).length;

  const hasSampleData =
    state.prescriptions.some((p) => p.isSample) ||
    state.reports.some((r) => r.isSample) ||
    state.members.some((m) => m.isSample);

  const handleLogDose = (reminderId: string, slot: TimeSlot, status: "taken" | "missed") => {
    const today = todayISO();
    setState((prev) => {
      const existing = prev.doseLogs.findIndex(
        (l) => l.reminderId === reminderId && l.date === today && l.slot === slot
      );
      const nextLogs = [...prev.doseLogs];
      const entry = {
        id: `log-${Date.now()}`,
        reminderId,
        memberId: activeMember.id,
        date: today,
        slot,
        status,
        loggedAt: new Date().toISOString(),
      };
      if (existing >= 0) nextLogs[existing] = entry;
      else nextLogs.push(entry);
      return { ...prev, doseLogs: nextLogs };
    });
    setToast(
      status === "taken"
        ? "Marked as Taken."
        : "Marked as Missed. Never take an extra dose without asking your doctor."
    );
  };

  const handleSavePrescription = (rx: PrescriptionRecord) => {
    setState((prev) => ({ ...prev, prescriptions: [rx, ...prev.prescriptions] }));
    setToast("Prescription saved.");
  };

  const handleAddReminders = (reminders: MedicineReminder[]) => {
    setState((prev) => ({ ...prev, reminders: [...reminders, ...prev.reminders] }));
    setToast(`Added ${reminders.length} reminder(s).`);
  };

  const handleDeleteReminder = (id: string) => {
    setState((prev) => ({ ...prev, reminders: prev.reminders.filter((r) => r.id !== id) }));
    setToast("Reminder removed.");
  };

  const handleAddMember = (member: FamilyMember) => {
    setState((prev) => ({
      ...prev,
      members: [...prev.members, member],
      activeMemberId: member.id,
    }));
    setToast(`${member.name} added.`);
  };

  const handleToggleConsent = (memberId: string) => {
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === memberId ? { ...m, caregiverAuthorized: !m.caregiverAuthorized } : m
      ),
    }));
  };

  const handleDeleteMember = (memberId: string) => {
    setState((prev) => {
      if (prev.members.length <= 1) return prev;
      const nextMembers = prev.members.filter((m) => m.id !== memberId);
      return {
        ...prev,
        members: nextMembers,
        activeMemberId:
          prev.activeMemberId === memberId ? nextMembers[0].id : prev.activeMemberId,
        prescriptions: prev.prescriptions.filter((p) => p.memberId !== memberId),
        reports: prev.reports.filter((r) => r.memberId !== memberId),
        reminders: prev.reminders.filter((r) => r.memberId !== memberId),
        inventory: prev.inventory.filter((i) => i.memberId !== memberId),
      };
    });
    setToast("Family profile removed.");
  };

  const handleAddReport = (report: DiagnosticReport) => {
    setState((prev) => ({ ...prev, reports: [report, ...prev.reports] }));
    setToast("Report saved.");
  };

  const handleDeletePrescription = (id: string) => {
    setState((prev) => ({
      ...prev,
      prescriptions: prev.prescriptions.filter((p) => p.id !== id),
    }));
    setToast("Prescription deleted.");
  };

  const handleDeleteReport = (id: string) => {
    setState((prev) => ({ ...prev, reports: prev.reports.filter((r) => r.id !== id) }));
    setToast("Report deleted.");
  };

  const handleAddInventory = (item: InventoryItem) => {
    setState((prev) => ({ ...prev, inventory: [item, ...prev.inventory] }));
    setToast("Added to Medicine Expiry Tracker.");
  };

  const handleUpdateQty = (id: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      inventory: prev.inventory.map((i) =>
        i.id === id
          ? { ...i, quantity: Math.max(0, i.quantity + delta), updatedAt: todayISO() }
          : i
      ),
    }));
  };

  const handleDeleteInventory = (id: string) => {
    setState((prev) => ({ ...prev, inventory: prev.inventory.filter((i) => i.id !== id) }));
    setToast("Item removed.");
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  };

  const handleSyncNow = () => {
    if (!isOnline) {
      setToast("Offline — records stay saved locally until online.");
      return;
    }
    setState((prev) => ({
      ...prev,
      prescriptions: prev.prescriptions.map((p) => ({ ...p, synced: true })),
      reports: prev.reports.map((r) => ({ ...r, synced: true })),
      lastSyncedAt: new Date().toISOString(),
    }));
    setToast("Records synced.");
  };

  // Clean 5-link desktop top navigation (zero duplication)
  const desktopNav: { id: ViewId; label: string }[] = [
    { id: "home", label: copy.nav.home },
    { id: "scanner", label: copy.nav.scanner },
    { id: "reminders", label: copy.nav.reminders },
    { id: "expiry", label: copy.nav.expiry },
    { id: "records", label: copy.nav.records },
  ];

  return (
    <div className="min-h-screen bg-[#F6FAF9] text-[#132A26]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#D8E5E1] bg-white/95 backdrop-blur-md no-print">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:h-16 lg:px-8">
          <button
            type="button"
            onClick={() => navigate("home")}
            className="font-display text-xl font-bold tracking-tight text-[#157A5C] whitespace-nowrap shrink-0"
          >
            {copy.brand}
          </button>

          <nav className="hidden items-center gap-6 lg:flex">
            {desktopNav.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`min-h-[44px] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  view === item.id
                    ? "border-b-2 border-[#157A5C] text-[#157A5C]"
                    : "text-[#435E58] hover:text-[#132A26]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => navigate("demo")}
              className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-[#157A5C] px-4 text-sm font-semibold text-white hover:bg-[#0F6048] whitespace-nowrap shrink-0"
            >
              {copy.nav.demo}
            </button>
          </div>
        </div>
      </header>

      {/* Quiet Slim Utility Line: Profile + Regional Language + Settings */}
      <div className="border-b border-[#E6EFEC] bg-[#EFF6F4]/70 no-print">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
          <select
            aria-label={copy.common.activeProfile}
            value={activeMember.id}
            onChange={(e) => setState((prev) => ({ ...prev, activeMemberId: e.target.value }))}
            className="min-h-[38px] max-w-[200px] truncate rounded-lg border border-[#D8E5E1] bg-white px-2.5 text-xs font-semibold text-[#132A26]"
          >
            {state.members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <select
              aria-label="Choose language"
              value={lang}
              onChange={(e) => handleUpdateSettings({ language: e.target.value as Language })}
              className="min-h-[38px] rounded-lg border border-[#D8E5E1] bg-white px-2.5 text-xs font-semibold text-[#132A26]"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeName} · {opt.englishName}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => navigate("settings")}
              aria-label={copy.nav.settings}
              className={`hidden min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold sm:inline-flex ${
                view === "settings"
                  ? "border-[#157A5C] bg-[#E8F5EF] text-[#157A5C]"
                  : "border-[#D8E5E1] bg-white text-[#435E58]"
              }`}
            >
              <Settings className="h-3.5 w-3.5" />
              {copy.nav.settings}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-12">
        {view === "home" && (
          <HomeDashboard
            lang={lang}
            activeMember={activeMember}
            prescriptionsCount={memberPrescriptions.length}
            needsVerificationCount={needsVerificationCount}
            expiryAlertCount={expiryAlertCount}
            reminders={state.reminders}
            doseLogs={state.doseLogs}
            hasSampleData={hasSampleData}
            isOnline={isOnline}
            onNavigate={navigate}
            onLogDose={handleLogDose}
          />
        )}

        {view === "scanner" && (
          <PrescriptionScanner
            lang={lang}
            activeMember={activeMember}
            isOnline={isOnline}
            preferOnlineVoice={state.settings.preferOnlineVoice}
            voiceRate={state.settings.voiceRate}
            onSavePrescription={handleSavePrescription}
            onCreateReminders={handleAddReminders}
          />
        )}

        {view === "listen" && (
          <SimplifyListenView
            lang={lang}
            activeMember={activeMember}
            prescriptions={state.prescriptions}
            reminders={state.reminders}
            isOnline={isOnline}
            preferOnlineVoice={state.settings.preferOnlineVoice}
            voiceRate={state.settings.voiceRate}
          />
        )}

        {view === "reminders" && (
          <RemindersView
            lang={lang}
            activeMember={activeMember}
            reminders={state.reminders}
            doseLogs={state.doseLogs}
            notificationsEnabled={state.settings.notificationsEnabled}
            onAddReminder={(rem) => handleAddReminders([rem])}
            onDeleteReminder={handleDeleteReminder}
            onLogDose={handleLogDose}
            onToggleNotifications={(enabled) =>
              handleUpdateSettings({ notificationsEnabled: enabled })
            }
          />
        )}

        {view === "family" && (
          <FamilyCareView
            lang={lang}
            members={state.members}
            activeMemberId={activeMember.id}
            prescriptions={state.prescriptions}
            reminders={state.reminders}
            doseLogs={state.doseLogs}
            onSelectMember={(id) => {
              setState((prev) => ({ ...prev, activeMemberId: id }));
              setToast("Switched active family profile.");
            }}
            onAddMember={handleAddMember}
            onToggleConsent={handleToggleConsent}
            onDeleteMember={handleDeleteMember}
          />
        )}

        {view === "records" && (
          <RecordsView
            lang={lang}
            activeMember={activeMember}
            prescriptions={state.prescriptions}
            reports={state.reports}
            inventory={state.inventory}
            isOnline={isOnline}
            preferOnlineVoice={state.settings.preferOnlineVoice}
            voiceRate={state.settings.voiceRate}
            onAddReport={handleAddReport}
            onDeletePrescription={handleDeletePrescription}
            onDeleteReport={handleDeleteReport}
          />
        )}

        {view === "expiry" && (
          <ExpiryTrackerView
            lang={lang}
            activeMember={activeMember}
            inventory={state.inventory}
            isOnline={isOnline}
            onAddItem={handleAddInventory}
            onUpdateQuantity={handleUpdateQty}
            onDeleteItem={handleDeleteInventory}
          />
        )}

        {view === "demo" && (
          <DemoJourney
            lang={lang}
            activeMember={activeMember}
            isOnline={isOnline}
            preferOnlineVoice={state.settings.preferOnlineVoice}
            voiceRate={state.settings.voiceRate}
            onSaveDemoPrescription={handleSavePrescription}
            onAddDemoReminder={(rem) => handleAddReminders([rem])}
            onFinish={() => navigate("home")}
          />
        )}

        {view === "settings" && (
          <SettingsView
            state={state}
            isOnline={isOnline}
            onUpdateSettings={handleUpdateSettings}
            onToggleConsent={handleToggleConsent}
            onSyncNow={handleSyncNow}
            onLoadSampleData={() => {
              setState(createSampleState());
              setToast("Sample data restored.");
            }}
            onDeleteAllData={() => {
              setState(clearAllLocalData());
              setToast("All local records deleted.");
            }}
          />
        )}
      </main>

      <footer className="border-t border-[#D8E5E1] bg-white pb-20 lg:pb-6 no-print">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <p className="text-sm font-medium text-[#132A26]">{copy.mission}</p>
          <p className="mt-1 text-xs text-[#5F7973]">{copy.common.confirmSafetyWarning}</p>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#D8E5E1] bg-white/95 backdrop-blur-md pb-safe lg:hidden no-print"
      >
        <div className="grid h-16 grid-cols-5 items-center">
          {(
            [
              { id: "home", label: copy.nav.home, icon: Home },
              { id: "scanner", label: copy.nav.scanner, icon: Camera },
              { id: "reminders", label: copy.nav.reminders, icon: Clock },
              { id: "expiry", label: copy.nav.expiry, icon: PackageCheck },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigate(tab.id)}
                className={`flex min-h-[48px] flex-col items-center justify-center ${
                  view === tab.id ? "text-[#157A5C]" : "text-[#5F7973]"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="mt-0.5 text-[11px] font-semibold">{tab.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className="flex min-h-[48px] flex-col items-center justify-center text-[#5F7973]"
          >
            <Menu className="h-5 w-5" />
            <span className="mt-0.5 text-[11px] font-semibold">{copy.nav.more}</span>
          </button>
        </div>
      </nav>

      {/* Mobile More Drawer (non-duplicate secondary destinations) */}
      {moreOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/40 backdrop-blur-xs lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="flex-1 self-stretch"
            onClick={() => setMoreOpen(false)}
          />
          <div className="w-full rounded-t-3xl bg-white p-5 pb-8 shadow-xl">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#D8E5E1]" />
            <div className="mb-4 flex items-center justify-between">
              <p className="text-base font-bold text-[#132A26]">{copy.brand}</p>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close menu"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { id: "records" as ViewId, label: copy.quickTools.records, icon: FileText },
                { id: "listen" as ViewId, label: copy.quickTools.listen, icon: Volume2 },
                { id: "family" as ViewId, label: copy.quickTools.family, icon: Users },
                { id: "demo" as ViewId, label: copy.nav.demo, icon: PlayCircle },
                { id: "settings" as ViewId, label: copy.nav.settings, icon: Settings },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className="flex min-h-[54px] items-center gap-3 rounded-2xl border border-[#D8E5E1] bg-[#F6FAF9] px-3 text-left text-sm font-semibold text-[#132A26]"
                  >
                    <Icon className="h-5 w-5 shrink-0 text-[#157A5C]" />
                    <span className="line-clamp-2">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 z-50 w-[90%] max-w-md -translate-x-1/2 rounded-2xl bg-[#132A26] px-4 py-3 text-center text-sm font-medium text-white shadow-lg lg:bottom-6"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
