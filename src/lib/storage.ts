import type { MedEasyState } from "../types/medeasy";
import { SAMPLE_REPORT_URL, SAMPLE_RX_URL } from "./media";

const STORAGE_KEY = "medeasy_state_v1";

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function offsetDateISO(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function createSampleState(): MedEasyState {
  const today = todayISO();
  return {
    activeMemberId: "sample-member-1",
    members: [
      {
        id: "sample-member-1",
        name: "Ramesh Kumar (Sample)",
        relation: "Grandfather",
        age: "62",
        allergies: "None recorded (Demo)",
        caregiverAuthorized: true,
        caregiverName: "Anjali (Daughter)",
        isSample: true,
        createdAt: "2026-12-01T08:00:00.000Z",
      },
      {
        id: "sample-member-2",
        name: "Sunita Devi (Sample)",
        relation: "Grandmother",
        age: "59",
        allergies: "None recorded (Demo)",
        caregiverAuthorized: false,
        caregiverName: "Anjali (Daughter)",
        isSample: true,
        createdAt: "2026-12-05T08:00:00.000Z",
      },
    ],
    prescriptions: [
      {
        id: "sample-rx-1",
        memberId: "sample-member-1",
        title: "Sample Clinic Prescription (Demo)",
        clinicName: "Sample Clinic (Demo Only)",
        doctorName: "Dr. A. Verma, MBBS",
        patientName: "Sample Patient, Age 62",
        prescriptionDate: "2026-12-18",
        savedAt: "2026-12-18T10:30:00.000Z",
        imageDataUrl: SAMPLE_RX_URL,
        rawText:
          "SAMPLE CLINIC (DEMO ONLY) - Dr. A. Verma, MBBS\n1. Tab. Paracetamol 500 mg - BD x 5 days (after food)\n2. Tab. Pantoprazole 40 mg - OD x 7 days (before breakfast)\n3. Tab. Metf[unclear] / [smudged dosage] - OD x 30 days\n4. Syrup Ambroxol - 5 ml TID x 5 days",
        summaryEn:
          "This clearly labelled fictional demonstration prescription lists 4 medicines. Three items are legible, while line 3 has smudged handwriting and is marked NEEDS VERIFICATION for pharmacist confirmation.",
        summaryHi:
          "यह केवल अभ्यास के लिए एक नमूना पर्चा है जिसमें 4 दवाएँ लिखी हैं। तीन दवाएँ साफ हैं, लेकिन तीसरी दवा की लिखावट धुंधली है इसलिए उसे जाँच के लिए चिह्नित किया गया है।",
        spokenScriptEn:
          "This is a sample demonstration prescription. First, Paracetamol 500 milligram tablet, twice a day after food for 5 days. Second, Pantoprazole 40 milligram tablet, once a day before breakfast for 7 days. Third, one medicine line is smudged and unclear, please ask your doctor or pharmacist to verify the name and dose before taking. Fourth, Ambroxol syrup, 5 ml three times a day for 5 days.",
        spokenScriptHi:
          "यह केवल जानकारी के लिए एक नमूना पर्चा है। पहली दवा, पैरासिटामोल 500 मिलीग्राम गोली, खाना खाने के बाद दिन में दो बार, 5 दिनों तक। दूसरी दवा, पैंटोप्राज़ोल 40 मिलीग्राम गोली, नाश्ते से पहले दिन में एक बार, 7 दिनों तक। तीसरी दवा की लिखावट साफ नहीं है, कृपया इसे लेने से पहले डॉक्टर या फार्मासिस्ट से नाम और मात्रा की पुष्टि करें। चौथी दवा, एम्ब्रॉक्सोल सिरप, 5 मिलीलीटर दिन में तीन बार, 5 दिनों तक।",
        warnings: [
          "DEMONSTRATION DATA: Fictional sample prescription shown for testing and learning.",
          "Line 3 handwriting is smudged. Do NOT guess the medicine name or dose — confirm with a doctor or pharmacist.",
        ],
        userConfirmed: true,
        isSample: true,
        synced: true,
        medicines: [
          {
            id: "sm-1",
            medicine: "Tab. Paracetamol",
            dosage: "500 mg",
            frequency: "BD (Twice daily)",
            duration: "5 days",
            timingNote: "After food",
            activeIngredientHint: "Paracetamol",
            needsVerification: false,
            unclearReason: "",
            plainExplanationEn: "Take 1 tablet twice a day after meals for 5 days.",
            plainExplanationHi: "खाना खाने के बाद दिन में दो बार 1 गोली लें, 5 दिनों तक।",
            verifiedByUser: true,
          },
          {
            id: "sm-2",
            medicine: "Tab. Pantoprazole",
            dosage: "40 mg",
            frequency: "OD (Once daily)",
            duration: "7 days",
            timingNote: "Before breakfast",
            activeIngredientHint: "Pantoprazole",
            needsVerification: false,
            unclearReason: "",
            plainExplanationEn: "Take 1 tablet once each morning before breakfast for 7 days.",
            plainExplanationHi: "हर सुबह नाश्ते से पहले दिन में एक बार 1 गोली लें, 7 दिनों तक।",
            verifiedByUser: true,
          },
          {
            id: "sm-3",
            medicine: "NEEDS VERIFICATION",
            dosage: "NEEDS VERIFICATION",
            frequency: "OD (Once daily)",
            duration: "30 days",
            timingNote: "Not written — ask pharmacist",
            activeIngredientHint: "",
            needsVerification: true,
            unclearReason: "Medicine name starts with 'Metf...' and dosage is smudged and illegible.",
            plainExplanationEn:
              "This handwritten line is unclear. Confirm the exact medicine name and dosage with your doctor or pharmacist before taking.",
            plainExplanationHi:
              "यह हाथ से लिखी दवा और मात्रा साफ नहीं पढ़ी जा सकी। लेने से पहले डॉक्टर या फार्मासिस्ट से पुष्टि करें।",
            verifiedByUser: false,
          },
          {
            id: "sm-4",
            medicine: "Syrup Ambroxol",
            dosage: "5 ml",
            frequency: "TID (Three times daily)",
            duration: "5 days",
            timingNote: "Not written — ask pharmacist",
            activeIngredientHint: "Ambroxol",
            needsVerification: false,
            unclearReason: "",
            plainExplanationEn: "Take 5 ml syrup three times a day for 5 days using a measuring spoon.",
            plainExplanationHi: "मापने वाले चम्मच से 5 मिलीलीटर सिरप दिन में तीन बार 5 दिनों तक लें।",
            verifiedByUser: true,
          },
        ],
      },
    ],
    reports: [
      {
        id: "sample-rep-1",
        memberId: "sample-member-1",
        title: "Sample Blood Test Report (Demo)",
        labName: "Sample Diagnostic Lab (Demo Only)",
        reportDate: "2026-12-10",
        savedAt: "2026-12-10T09:00:00.000Z",
        notes: "Fictional demonstration lab report. Share with your doctor during follow-up.",
        summaryValues: "Fasting Blood Sugar: 108 mg/dL · Hemoglobin: 12.8 g/dL · BP: 126/80 mmHg",
        imageDataUrl: SAMPLE_REPORT_URL,
        isSample: true,
        synced: true,
      },
    ],
    reminders: [
      {
        id: "sample-rem-1",
        memberId: "sample-member-1",
        medicine: "Tab. Pantoprazole",
        dosage: "40 mg",
        slots: ["morning"],
        exactTime: "07:30",
        foodRelation: "before_food",
        durationDays: 7,
        startDate: today,
        verified: true,
        notes: "Sample schedule — take before breakfast",
        active: true,
        isSample: true,
      },
      {
        id: "sample-rem-2",
        memberId: "sample-member-1",
        medicine: "Tab. Paracetamol",
        dosage: "500 mg",
        slots: ["morning", "night"],
        exactTime: "09:00",
        foodRelation: "after_food",
        durationDays: 5,
        startDate: today,
        verified: true,
        notes: "Sample schedule — take after meals",
        active: true,
        isSample: true,
      },
      {
        id: "sample-rem-3",
        memberId: "sample-member-1",
        medicine: "Syrup Ambroxol",
        dosage: "5 ml",
        slots: ["morning", "afternoon", "night"],
        exactTime: "13:30",
        foodRelation: "unspecified",
        durationDays: 5,
        startDate: today,
        verified: true,
        notes: "Sample schedule — use measuring cup",
        active: true,
        isSample: true,
      },
    ],
    doseLogs: [
      {
        id: "sample-log-1",
        reminderId: "sample-rem-1",
        memberId: "sample-member-1",
        date: today,
        slot: "morning",
        status: "taken",
        loggedAt: new Date().toISOString(),
      },
      {
        id: "sample-log-2",
        reminderId: "sample-rem-2",
        memberId: "sample-member-1",
        date: offsetDateISO(-1),
        slot: "night",
        status: "missed",
        loggedAt: new Date().toISOString(),
      },
    ],
    inventory: [
      {
        id: "sample-inv-1",
        memberId: "sample-member-1",
        name: "Paracetamol 500 mg (Sample)",
        quantity: 12,
        unit: "tablets",
        expiryDate: offsetDateISO(180),
        storageNote: "Cool dry box away from sunlight",
        isSample: true,
        updatedAt: today,
      },
      {
        id: "sample-inv-2",
        memberId: "sample-member-1",
        name: "Ambroxol Syrup (Sample)",
        quantity: 1,
        unit: "bottle",
        expiryDate: offsetDateISO(18),
        storageNote: "Expiring soon — check seal",
        isSample: true,
        updatedAt: today,
      },
      {
        id: "sample-inv-3",
        memberId: "sample-member-1",
        name: "Old Cough Drops (Sample)",
        quantity: 4,
        unit: "tablets",
        expiryDate: offsetDateISO(-12),
        storageNote: "Do not consume — dispose safely",
        isSample: true,
        updatedAt: today,
      },
    ],
    settings: {
      language: "en",
      textSize: "normal",
      voiceRate: 0.9,
      preferOnlineVoice: true,
      voiceAutoReadNav: false,
      notificationsEnabled: false,
      profileName: "Anjali (Caregiver)",
      privacyHideOnLock: false,
    },
    lastSyncedAt: null,
  };
}

export function loadState(): MedEasyState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSampleState();
    const parsed = JSON.parse(raw) as Partial<MedEasyState>;
    const fallback = createSampleState();
    if (!Array.isArray(parsed.members) || parsed.members.length === 0) {
      return fallback;
    }
    return {
      activeMemberId: parsed.activeMemberId || parsed.members[0].id,
      members: parsed.members,
      prescriptions: Array.isArray(parsed.prescriptions) ? parsed.prescriptions : [],
      reports: Array.isArray(parsed.reports) ? parsed.reports : [],
      reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
      doseLogs: Array.isArray(parsed.doseLogs) ? parsed.doseLogs : [],
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory : [],
      settings: {
        ...fallback.settings,
        ...(parsed.settings ?? {}),
      },
      lastSyncedAt: typeof parsed.lastSyncedAt === "string" ? parsed.lastSyncedAt : null,
    };
  } catch {
    return createSampleState();
  }
}

export function saveState(state: MedEasyState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    // Handle storage quota issues by trimming large inline images if needed
    try {
      const compact: MedEasyState = {
        ...state,
        prescriptions: state.prescriptions.map((p, idx) =>
          idx > 2 && p.imageDataUrl?.startsWith("data:") ? { ...p, imageDataUrl: undefined } : p
        ),
        reports: state.reports.map((r, idx) =>
          idx > 2 && r.imageDataUrl?.startsWith("data:") ? { ...r, imageDataUrl: undefined } : r
        ),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
      return true;
    } catch {
      return false;
    }
  }
}

export function clearAllLocalData(): MedEasyState {
  localStorage.removeItem(STORAGE_KEY);
  return {
    activeMemberId: "primary-user",
    members: [
      {
        id: "primary-user",
        name: "My Profile",
        relation: "Self",
        age: "",
        allergies: "",
        caregiverAuthorized: true,
        caregiverName: "",
        createdAt: new Date().toISOString(),
      },
    ],
    prescriptions: [],
    reports: [],
    reminders: [],
    doseLogs: [],
    inventory: [],
    settings: createSampleState().settings,
    lastSyncedAt: null,
  };
}
