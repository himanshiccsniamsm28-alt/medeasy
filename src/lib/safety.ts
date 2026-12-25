import type { ExtractedMedicine, InventoryItem, PrescriptionRecord, SafetyFinding } from "../types/medeasy";

export interface GlossaryEntry {
  code: string;
  aliases: string[];
  titleEn: string;
  titleHi: string;
  meaningEn: string;
  meaningHi: string;
}

export const MEDICAL_GLOSSARY: GlossaryEntry[] = [
  {
    code: "OD",
    aliases: ["od", "qd", "once daily", "1-0-0", "0-0-1"],
    titleEn: "OD (Once a day)",
    titleHi: "OD (दिन में एक बार)",
    meaningEn: "Take one time in every 24 hours, at the same time each day.",
    meaningHi: "हर दिन एक ही समय पर, चौबीस घंटे में केवल एक बार लें।",
  },
  {
    code: "BD",
    aliases: ["bd", "bid", "twice daily", "1-0-1"],
    titleEn: "BD / BID (Twice a day)",
    titleHi: "BD / BID (दिन में दो बार)",
    meaningEn: "Take two times a day — usually morning and evening, about 12 hours apart.",
    meaningHi: "दिन में दो बार — आमतौर पर सुबह और शाम, लगभग 12 घंटे के अंतर पर।",
  },
  {
    code: "TID",
    aliases: ["tid", "tds", "thrice daily", "1-1-1"],
    titleEn: "TID / TDS (Three times a day)",
    titleHi: "TID / TDS (दिन में तीन बार)",
    meaningEn: "Take three times a day — morning, afternoon, and night.",
    meaningHi: "दिन में तीन बार — सुबह, दोपहर और रात।",
  },
  {
    code: "QID",
    aliases: ["qid", "four times daily", "1-1-1-1"],
    titleEn: "QID (Four times a day)",
    titleHi: "QID (दिन में चार बार)",
    meaningEn: "Take four times spread evenly through the day as instructed by your doctor.",
    meaningHi: "डॉक्टर के बताए अनुसार दिन में चार बार बराबर समय के अंतर पर लें।",
  },
  {
    code: "HS",
    aliases: ["hs", "at bedtime", "bedtime"],
    titleEn: "HS (At bedtime)",
    titleHi: "HS (रात को सोने से पहले)",
    meaningEn: "Take right before going to sleep at night.",
    meaningHi: "रात को सोने से ठीक पहले लें।",
  },
  {
    code: "AC",
    aliases: ["ac", "before food", "before meals", "before breakfast", "empty stomach"],
    titleEn: "AC / Before Food",
    titleHi: "AC / खाना खाने से पहले",
    meaningEn: "Take about 30 minutes before eating a meal, unless your doctor says otherwise.",
    meaningHi: "भोजन करने से लगभग 30 मिनट पहले लें, जब तक डॉक्टर कुछ और न कहें।",
  },
  {
    code: "PC",
    aliases: ["pc", "after food", "after meals"],
    titleEn: "PC / After Food",
    titleHi: "PC / खाना खाने के बाद",
    meaningEn: "Take shortly after eating food to reduce stomach discomfort.",
    meaningHi: "खाना खाने के बाद लें ताकि पेट में जलन या दिक्कत न हो।",
  },
  {
    code: "PRN",
    aliases: ["prn", "sos", "if needed", "when needed"],
    titleEn: "SOS / PRN (Only when needed)",
    titleHi: "SOS / PRN (केवल ज़रूरत पड़ने पर)",
    meaningEn: "Do not take on a fixed schedule — take only when the symptom occurs, and never exceed the doctor's daily limit.",
    meaningHi: "रोज़ तय समय पर नहीं — केवल तकलीफ होने पर ही लें और डॉक्टर की बताई सीमा से ज़्यादा न लें।",
  },
  {
    code: "Dosage",
    aliases: ["dosage", "dose", "mg", "ml"],
    titleEn: "Dosage (How much to take)",
    titleHi: "खुराक (कितनी दवा लेनी है)",
    meaningEn: "The exact strength or amount written for one time (for example, 500 mg tablet or 5 ml syrup).",
    meaningHi: "एक बार में ली जाने वाली दवा की सही मात्रा (जैसे 500 mg गोली या 5 ml सिरप)।",
  },
  {
    code: "Frequency",
    aliases: ["frequency"],
    titleEn: "Frequency (How often)",
    titleHi: "आवृत्ति (कितनी बार)",
    meaningEn: "How many times in a single day you should take the medicine.",
    meaningHi: "एक दिन में यह दवा कितनी बार लेनी है।",
  },
  {
    code: "Duration",
    aliases: ["duration", "days"],
    titleEn: "Duration (For how many days)",
    titleHi: "अवधि (कितने दिनों तक)",
    meaningEn: "The total number of days you should continue taking this medicine.",
    meaningHi: "यह दवा कुल कितने दिनों तक जारी रखनी है।",
  },
  {
    code: "Tab / Cap / Syp",
    aliases: ["tab", "cap", "syp", "syrup", "tablet", "capsule"],
    titleEn: "Tab / Cap / Syrup",
    titleHi: "टैबलेट / कैप्सूल / सिरप",
    meaningEn: "Tab means tablet (solid pill), Cap means capsule, and Syp means liquid syrup.",
    meaningHi: "Tab यानी गोली, Cap यानी कैप्सूल और Syp यानी पीने वाली तरल दवा।",
  },
];

const INGREDIENT_SYNONYMS: Record<string, string[]> = {
  paracetamol: ["paracetamol", "acetaminophen", "crocin", "dolo", "calpol", "pacimol", "pcm"],
  ibuprofen: ["ibuprofen", "brufen", "combiflam"],
  pantoprazole: ["pantoprazole", "pan ", "pan-", "pan40", "pantocid", "pantodac"],
  omeprazole: ["omeprazole", "omez", "omizac"],
  amoxicillin: ["amoxicillin", "amoxycillin", "mox", "augmentin"],
  metformin: ["metformin", "glycomet", "glucophage"],
  cetirizine: ["cetirizine", "cetzine", "alerid", "zyrtec"],
  aspirin: ["aspirin", "ecosprin", "disprin"],
  amlodipine: ["amlodipine", "amlopres", "stamlo"],
};

function guessIngredient(med: ExtractedMedicine): string {
  const hint = med.activeIngredientHint?.trim().toLowerCase() || "";
  const name = med.medicine?.trim().toLowerCase() || "";
  const combined = `${hint} ${name}`;
  for (const [ingredient, aliases] of Object.entries(INGREDIENT_SYNONYMS)) {
    if (aliases.some((alias) => combined.includes(alias))) {
      return ingredient;
    }
  }
  return "";
}

export function isUnclearValue(value: string | undefined): boolean {
  if (!value) return true;
  const v = value.trim().toLowerCase();
  return (
    v === "" ||
    v === "needs verification" ||
    v.includes("needs verification") ||
    v.includes("unclear") ||
    v.includes("illegible") ||
    v === "unknown" ||
    v === "n/a" ||
    v === "?"
  );
}

export function runLocalSafetyCheck(
  prescriptions: PrescriptionRecord[],
  inventory: InventoryItem[]
): SafetyFinding[] {
  const findings: SafetyFinding[] = [];
  const byIngredient = new Map<string, { label: string; med: ExtractedMedicine }[]>();
  const byName = new Map<string, { label: string; med: ExtractedMedicine }[]>();

  for (const rx of prescriptions) {
    const label = `${rx.title} (${rx.prescriptionDate || "undated"})`;
    for (const med of rx.medicines) {
      if (med.needsVerification || isUnclearValue(med.medicine)) {
        findings.push({
          severity: "high",
          category: "unclear_name",
          titleEn: `Unclear item needs pharmacist verification: ${med.medicine}`,
          titleHi: `अस्पष्ट दवा की पुष्टि ज़रूरी है: ${med.medicine}`,
          detailEn:
            med.unclearReason ||
            "Part of this handwritten prescription could not be read reliably. Please confirm the exact medicine name and strength with your doctor or pharmacist.",
          detailHi:
            "इस पर्चे का कुछ हिस्सा साफ नहीं पढ़ा जा सका। कृपया डॉक्टर या फार्मासिस्ट से दवा का सही नाम और मात्रा ज़रूर पूछें।",
          affectedMedicines: [med.medicine],
          source: "local",
        });
      }

      const missingDosage = isUnclearValue(med.dosage);
      const missingFreq = isUnclearValue(med.frequency);
      const missingDur = isUnclearValue(med.duration);
      if (missingDosage || missingFreq || missingDur) {
        const missingList = [
          missingDosage ? "dosage" : "",
          missingFreq ? "frequency" : "",
          missingDur ? "duration" : "",
        ].filter(Boolean);
        findings.push({
          severity: "high",
          category: "missing_dosage",
          titleEn: `Missing or unclear details for ${med.medicine}`,
          titleHi: `${med.medicine} की पूरी जानकारी उपलब्ध नहीं है`,
          detailEn: `The ${missingList.join(", ")} is missing or unclear on ${label}. Never guess — ask your doctor or pharmacist before taking.`,
          detailHi: `${label} में ${missingList.join(", ")} साफ नहीं है। अंदाज़े से दवा न लें — पहले डॉक्टर या फार्मासिस्ट से पूछें।`,
          affectedMedicines: [med.medicine],
          source: "local",
        });
      }

      const ingredient = guessIngredient(med);
      if (ingredient) {
        const list = byIngredient.get(ingredient) ?? [];
        list.push({ label, med });
        byIngredient.set(ingredient, list);
      }

      const cleanName = med.medicine.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
      if (cleanName && cleanName !== "needsverification") {
        const list = byName.get(cleanName) ?? [];
        list.push({ label, med });
        byName.set(cleanName, list);
      }
    }
  }

  for (const [ingredient, entries] of byIngredient.entries()) {
    const uniquePrescriptions = new Set(entries.map((e) => e.label));
    if (entries.length > 1 && uniquePrescriptions.size > 1) {
      findings.push({
        severity: "medium",
        category: "duplicate_ingredient",
        titleEn: `Possible repeated ingredient: ${ingredient[0].toUpperCase()}${ingredient.slice(1)}`,
        titleHi: `एक ही तत्व की संभवतः दो दवाएँ: ${ingredient[0].toUpperCase()}${ingredient.slice(1)}`,
        detailEn:
          "More than one saved prescription appears to include the same active ingredient. Confirm with your doctor or pharmacist before taking them together.",
        detailHi:
          "आपकी एक से अधिक पर्चियों में एक ही मुख्य तत्व हो सकता है। दोनों को साथ लेने से पहले डॉक्टर या फार्मासिस्ट से सलाह लें।",
        affectedMedicines: Array.from(new Set(entries.map((e) => e.med.medicine))),
        source: "local",
      });
    }
  }

  for (const [, entries] of byName.entries()) {
    if (entries.length > 1) {
      const dosages = new Set(entries.map((e) => e.med.dosage.trim().toLowerCase()));
      const freqs = new Set(entries.map((e) => e.med.frequency.trim().toLowerCase()));
      if (dosages.size > 1 || freqs.size > 1) {
        findings.push({
          severity: "high",
          category: "conflicting_instruction",
          titleEn: `Different instructions found for ${entries[0].med.medicine}`,
          titleHi: `${entries[0].med.medicine} के लिए अलग-अलग निर्देश मिले`,
          detailEn:
            "Saved prescriptions list different dosages or timings for this medicine. Check with your doctor to know which instruction is currently active.",
          detailHi:
            "सहेजी गई पर्चियों में इस दवा की अलग मात्रा या समय लिखा है। डॉक्टर से पूछें कि अभी कौन सा निर्देश लागू है।",
          affectedMedicines: Array.from(new Set(entries.map((e) => `${e.med.medicine} (${e.med.dosage}, ${e.med.frequency})`))),
          source: "local",
        });
      }
    }
  }

  // Check expired stock
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (const item of inventory) {
    if (!item.expiryDate) continue;
    const exp = new Date(`${item.expiryDate}T00:00:00`);
    const diffDays = Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) {
      findings.push({
        severity: "high",
        category: "conflicting_instruction",
        titleEn: `Expired medicine in stock: ${item.name}`,
        titleHi: `खत्म हुई (एक्सपायर) दवा: ${item.name}`,
        detailEn: `Expiry date ${item.expiryDate} has passed. Never consume expired medicines. Ask a pharmacist how to dispose of it safely.`,
        detailHi: `एक्सपायरी तारीख ${item.expiryDate} निकल चुकी है। एक्सपायर दवा कभी न खाएँ। सुरक्षित निपटान के लिए फार्मासिस्ट से पूछें।`,
        affectedMedicines: [item.name],
        source: "local",
      });
    }
  }

  return findings;
}

export function getExpiryStatus(expiryDate: string): {
  status: "expired" | "expiring" | "ok" | "unknown";
  daysLeft: number;
} {
  if (!expiryDate) return { status: "unknown", daysLeft: 9999 };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(`${expiryDate}T00:00:00`);
  if (Number.isNaN(exp.getTime())) return { status: "unknown", daysLeft: 9999 };
  const daysLeft = Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (daysLeft < 0) return { status: "expired", daysLeft };
  if (daysLeft <= 30) return { status: "expiring", daysLeft };
  return { status: "ok", daysLeft };
}
