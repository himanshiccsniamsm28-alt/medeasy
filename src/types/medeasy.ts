export type Language = "en" | "hi" | "bn" | "ta" | "te" | "mr" | "gu" | "pa";
export type TextSize = "normal" | "large" | "xlarge";

export type ViewId =
  | "home"
  | "scanner"
  | "listen"
  | "reminders"
  | "family"
  | "records"
  | "expiry"
  | "settings"
  | "demo";

export interface ExtractedMedicine {
  id: string;
  medicine: string;
  dosage: string;
  frequency: string;
  duration: string;
  timingNote: string;
  activeIngredientHint: string;
  needsVerification: boolean;
  unclearReason: string;
  plainExplanationEn: string;
  plainExplanationHi: string;
  verifiedByUser?: boolean;
}

export interface PrescriptionRecord {
  id: string;
  memberId: string;
  title: string;
  clinicName: string;
  doctorName: string;
  patientName: string;
  prescriptionDate: string;
  savedAt: string;
  imageDataUrl?: string;
  rawText: string;
  summaryEn: string;
  summaryHi: string;
  spokenScriptEn: string;
  spokenScriptHi: string;
  warnings: string[];
  medicines: ExtractedMedicine[];
  userConfirmed: boolean;
  isSample?: boolean;
  synced: boolean;
}

export interface DiagnosticReport {
  id: string;
  memberId: string;
  title: string;
  labName: string;
  reportDate: string;
  savedAt: string;
  notes: string;
  summaryValues: string;
  imageDataUrl?: string;
  isSample?: boolean;
  synced: boolean;
}

export type TimeSlot = "morning" | "afternoon" | "evening" | "night";

export interface MedicineReminder {
  id: string;
  memberId: string;
  medicine: string;
  dosage: string;
  slots: TimeSlot[];
  exactTime: string;
  foodRelation: "before_food" | "after_food" | "anytime" | "unspecified";
  durationDays: number;
  startDate: string;
  verified: boolean;
  notes?: string;
  active: boolean;
  isSample?: boolean;
}

export interface DoseLog {
  id: string;
  reminderId: string;
  memberId: string;
  date: string; // YYYY-MM-DD
  slot: TimeSlot;
  status: "taken" | "missed";
  loggedAt: string;
}

export interface FamilyMember {
  id: string;
  name: string;
  relation: string;
  age: string;
  allergies: string;
  caregiverAuthorized: boolean;
  caregiverName: string;
  isSample?: boolean;
  createdAt: string;
}

export interface InventoryItem {
  id: string;
  memberId: string;
  name: string;
  quantity: number;
  unit: "tablets" | "capsules" | "ml" | "sachets" | "bottle";
  expiryDate: string; // YYYY-MM-DD
  storageNote: string;
  photoUrl?: string;
  isSample?: boolean;
  updatedAt: string;
}

export interface SafetyFinding {
  severity: "high" | "medium" | "info";
  category:
    | "unclear_name"
    | "missing_dosage"
    | "duplicate_ingredient"
    | "conflicting_instruction";
  titleEn: string;
  titleHi: string;
  detailEn: string;
  detailHi: string;
  affectedMedicines: string[];
  source: "local" | "ai";
}

export interface AppSettings {
  language: Language;
  textSize: TextSize;
  voiceRate: number;
  preferOnlineVoice: boolean;
  voiceAutoReadNav: boolean;
  notificationsEnabled: boolean;
  profileName: string;
  privacyHideOnLock: boolean;
}

export interface MedEasyState {
  activeMemberId: string;
  members: FamilyMember[];
  prescriptions: PrescriptionRecord[];
  reports: DiagnosticReport[];
  reminders: MedicineReminder[];
  doseLogs: DoseLog[];
  inventory: InventoryItem[];
  settings: AppSettings;
  lastSyncedAt: string | null;
}

export interface ScanApiResponse {
  clinicName: string;
  doctorName: string;
  patientName: string;
  prescriptionDate: string;
  rawText: string;
  isSampleDocument: boolean;
  summaryEn: string;
  summaryHi: string;
  spokenScriptEn: string;
  spokenScriptHi: string;
  warnings: string[];
  medicines: Omit<ExtractedMedicine, "id">[];
}

export interface ExpiryScanApiResponse {
  name: string;
  rawExpiryText: string;
  expiryDate: string;
  mfgDate: string;
  batchNumber: string;
  unit: "tablets" | "capsules" | "ml" | "sachets" | "bottle";
  estimatedQuantity: number;
  needsVerification: boolean;
  noteEn: string;
  noteLocal: string;
}

export interface SimplifyApiResponse {
  simpleEnglish: string;
  simpleHindi: string;
  spokenScriptEn: string;
  spokenScriptHi: string;
  needsDoctorConfirmation: boolean;
  confirmationNoteEn: string;
  confirmationNoteHi: string;
  terms: {
    term: string;
    meaningEn: string;
    meaningHi: string;
  }[];
}
