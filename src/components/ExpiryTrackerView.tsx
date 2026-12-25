import { useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Loader2,
  Minus,
  PackageCheck,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import type {
  ExpiryScanApiResponse,
  FamilyMember,
  InventoryItem,
  Language,
} from "../types/medeasy";
import { getCopy } from "../lib/i18n";
import { fileToCompressedBase64, SAMPLE_PACK_URL, urlToBase64 } from "../lib/media";
import { getExpiryStatus } from "../lib/safety";
import { todayISO } from "../lib/storage";

interface ExpiryTrackerViewProps {
  lang: Language;
  activeMember: FamilyMember;
  inventory: InventoryItem[];
  isOnline: boolean;
  onAddItem: (item: InventoryItem) => void;
  onUpdateQuantity: (id: string, delta: number) => void;
  onDeleteItem: (id: string) => void;
}

export function ExpiryTrackerView({
  lang,
  activeMember,
  inventory,
  isOnline,
  onAddItem,
  onUpdateQuantity,
  onDeleteItem,
}: ExpiryTrackerViewProps) {
  const copy = getCopy(lang);
  const cameraRef = useRef<HTMLInputElement | null>(null);
  const uploadRef = useRef<HTMLInputElement | null>(null);

  const [mode, setMode] = useState<"closed" | "scan" | "manual">("closed");
  const [name, setName] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [quantity, setQuantity] = useState(10);
  const [unit, setUnit] = useState<InventoryItem["unit"]>("tablets");
  const [storageNote, setStorageNote] = useState("");

  // Photo scanner state
  const [photoUrl, setPhotoUrl] = useState("");
  const [photoBase64, setPhotoBase64] = useState("");
  const [photoMime, setPhotoMime] = useState("image/jpeg");
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ExpiryScanApiResponse | null>(null);
  const [scanError, setScanError] = useState("");

  const memberItems = inventory
    .filter((i) => i.memberId === activeMember.id)
    .sort((a, b) => (a.expiryDate < b.expiryDate ? -1 : 1));

  const expiredCount = memberItems.filter((i) => getExpiryStatus(i.expiryDate).status === "expired").length;
  const expiringCount = memberItems.filter((i) => getExpiryStatus(i.expiryDate).status === "expiring").length;

  const resetForm = () => {
    setName("");
    setExpiryDate("");
    setQuantity(10);
    setUnit("tablets");
    setStorageNote("");
    setPhotoUrl("");
    setPhotoBase64("");
    setScanResult(null);
    setScanError("");
    setMode("closed");
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setScanError("");
    setScanResult(null);
    setMode("scan");
    try {
      const processed = await fileToCompressedBase64(file);
      setPhotoUrl(processed.dataUrl);
      setPhotoBase64(processed.base64);
      setPhotoMime(processed.mimeType);
    } catch {
      setScanError("Could not read this image file. Please try another photo.");
    }
  };

  const handleLoadSamplePack = async () => {
    setScanError("");
    setScanResult(null);
    setMode("scan");
    try {
      const processed = await urlToBase64(SAMPLE_PACK_URL);
      setPhotoUrl(SAMPLE_PACK_URL);
      setPhotoBase64(processed.base64);
      setPhotoMime(processed.mimeType);
    } catch {
      setScanError("Could not load the sample medicine pack image.");
    }
  };

  const handleReadExpiry = async () => {
    if (!photoBase64) return;
    if (!isOnline) {
      setScanError("Internet is needed to read expiry dates from photos. You can enter it manually below.");
      return;
    }
    setScanning(true);
    setScanError("");
    try {
      const res = await fetch("/api/scan-expiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: photoBase64,
          mimeType: photoMime,
          language: lang === "en" ? "hi" : lang,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not read expiry date.");
      const parsed = data as ExpiryScanApiResponse;
      setScanResult(parsed);
      if (parsed.name && !parsed.name.toLowerCase().includes("needs verification")) {
        setName(parsed.name);
      }
      if (parsed.expiryDate) {
        setExpiryDate(parsed.expiryDate);
      }
      if (parsed.unit) {
        setUnit(parsed.unit);
      }
      if (parsed.estimatedQuantity > 0) {
        setQuantity(parsed.estimatedQuantity);
      }
      const notesParts = [
        parsed.mfgDate ? `MFG: ${parsed.mfgDate}` : "",
        parsed.batchNumber ? `Batch: ${parsed.batchNumber}` : "",
      ].filter(Boolean);
      setStorageNote(notesParts.join(" · "));
    } catch (e) {
      setScanError(e instanceof Error ? e.message : "Could not read expiry date from this photo.");
    } finally {
      setScanning(false);
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !expiryDate) {
      setScanError("Please enter both the medicine name and expiry date before saving.");
      return;
    }
    onAddItem({
      id: `inv-${Date.now()}`,
      memberId: activeMember.id,
      name: name.trim(),
      quantity: Math.max(0, Number(quantity) || 0),
      unit,
      expiryDate,
      storageNote: storageNote.trim(),
      photoUrl: photoUrl || undefined,
      isSample: photoUrl === SAMPLE_PACK_URL,
      updatedAt: todayISO(),
    });
    resetForm();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#132A26] sm:text-3xl">
            {copy.quickTools.expiry}
          </h1>
          <p className="mt-1 text-sm text-[#435E58]">
            Upload a medicine strip or box photo to read its printed expiry date and track it safely.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMode(mode === "scan" ? "closed" : "scan")}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#157A5C] px-5 text-sm font-semibold text-white hover:bg-[#0F6048]"
          >
            <Camera className="h-4 w-4" />
            Scan Pack Photo
          </button>
          <button
            type="button"
            onClick={() => setMode(mode === "manual" ? "closed" : "manual")}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[#D8E5E1] bg-white px-4 text-sm font-semibold text-[#132A26] hover:bg-[#EFF6F4]"
          >
            <Plus className="h-4 w-4" />
            Add Manually
          </button>
        </div>
      </div>

      {/* Safety reminder */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#F3C2C2] bg-[#FDECEC] p-4">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#9E2121]" />
        <p className="text-sm text-[#7A1818]">{copy.common.expiredWarning}</p>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-2xl border border-[#D8E5E1] bg-white p-4">
          <p className="text-xs text-[#5F7973]">Tracked</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#132A26] tabular-nums">
            {memberItems.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#F2D29B] bg-[#FEF5E6] p-4">
          <p className="text-xs text-[#8C4E00]">Expiring ≤30d</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#8C4E00] tabular-nums">
            {expiringCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[#F3C2C2] bg-[#FDECEC] p-4">
          <p className="text-xs text-[#9E2121]">Expired</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#9E2121] tabular-nums">
            {expiredCount}
          </p>
        </div>
      </div>

      {/* Photo Expiry Scanner Panel */}
      {mode === "scan" && (
        <section className="space-y-5 rounded-3xl border border-[#D8E5E1] bg-white p-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-6">
              <div>
                <h2 className="text-lg font-bold text-[#132A26]">
                  Photo a Medicine Strip, Box, or Bottle
                </h2>
                <p className="mt-1 text-sm text-[#435E58]">
                  Hold the printed EXP / Use By stamp clearly under bright light.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  ref={cameraRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="sr-only"
                  onChange={(e) => void handleFile(e.target.files?.[0])}
                />
                <button
                  type="button"
                  onClick={() => cameraRef.current?.click()}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#157A5C] px-4 text-sm font-semibold text-white"
                >
                  <Camera className="h-4 w-4" />
                  Take Photo
                </button>

                <input
                  ref={uploadRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => void handleFile(e.target.files?.[0])}
                />
                <button
                  type="button"
                  onClick={() => uploadRef.current?.click()}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#D8E5E1] bg-[#F6FAF9] px-4 text-sm font-semibold text-[#132A26]"
                >
                  <Upload className="h-4 w-4" />
                  Upload Image
                </button>
              </div>

              <button
                type="button"
                onClick={() => void handleLoadSamplePack()}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#BDD9EA] bg-[#E8F3FA] px-4 text-sm font-semibold text-[#175C85]"
              >
                Load Sample Medicine Box (Demo)
              </button>

              <button
                type="button"
                onClick={() => void handleReadExpiry()}
                disabled={!photoBase64 || scanning}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#132A26] px-5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {scanning ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Reading Expiry Date...
                  </>
                ) : (
                  "Read Name & Expiry with AI"
                )}
              </button>
            </div>

            <div className="flex min-h-[210px] items-center justify-center overflow-hidden rounded-2xl border border-[#D8E5E1] bg-[#EFF6F4] lg:col-span-6">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt="Medicine pack preview for expiry reading"
                  referrerPolicy="no-referrer"
                  className="max-h-[280px] w-full object-contain"
                />
              ) : (
                <p className="p-6 text-center text-sm text-[#5F7973]">
                  Medicine strip or box photo appears here
                </p>
              )}
            </div>
          </div>

          {scanError && (
            <p className="rounded-xl border border-[#F3C2C2] bg-[#FDECEC] p-3 text-sm text-[#9E2121]">
              {scanError}
            </p>
          )}

          {scanResult && (
            <div
              className={`rounded-2xl border p-4 text-sm ${
                scanResult.needsVerification
                  ? "border-[#F2D29B] bg-[#FEF5E6] text-[#5C3400]"
                  : "border-[#BCE2D2] bg-[#E8F5EF] text-[#105741]"
              }`}
            >
              <div className="flex items-start gap-2.5">
                {scanResult.needsVerification ? (
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#8C4E00]" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#157A5C]" />
                )}
                <div className="space-y-1">
                  <p className="font-semibold">
                    {scanResult.needsVerification
                      ? `${copy.common.needsVerification} · Printed EXP: ${scanResult.rawExpiryText || "Unclear"}`
                      : `Printed EXP read: ${scanResult.rawExpiryText}`}
                  </p>
                  <p>{lang === "en" ? scanResult.noteEn : scanResult.noteLocal || scanResult.noteEn}</p>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Shared Confirm & Save Form (shown for manual add OR after scanning a pack photo) */}
      {(mode === "manual" || scanResult) && (
        <form
          onSubmit={handleAdd}
          className="space-y-4 rounded-3xl border border-[#D8E5E1] bg-white p-6"
        >
          <h2 className="text-lg font-bold text-[#132A26]">
            {scanResult ? "Confirm Details & Track Expiry" : "Add Medicine Manually"}
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="lg:col-span-2">
              <label className="block text-sm font-semibold text-[#132A26]">Medicine name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Paracetamol 500 mg"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#D8E5E1] px-4 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#132A26]">Expiry date</label>
              <input
                type="date"
                required
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#D8E5E1] px-4 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-sm font-semibold text-[#132A26]">Qty</label>
                <input
                  type="number"
                  min={0}
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#D8E5E1] px-3 font-mono text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#132A26]">Unit</label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as InventoryItem["unit"])}
                  className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#D8E5E1] bg-white px-2 text-sm"
                >
                  <option value="tablets">tablets</option>
                  <option value="capsules">capsules</option>
                  <option value="ml">ml</option>
                  <option value="bottle">bottle</option>
                  <option value="sachets">sachets</option>
                </select>
              </div>
            </div>
          </div>

          <input
            type="text"
            value={storageNote}
            onChange={(e) => setStorageNote(e.target.value)}
            placeholder="Batch / MFG / storage note (optional)"
            className="min-h-[46px] w-full rounded-xl border border-[#D8E5E1] px-4 text-sm"
          />

          <div className="flex gap-3">
            <button
              type="submit"
              className="min-h-[48px] rounded-xl bg-[#157A5C] px-6 text-sm font-semibold text-white hover:bg-[#0F6048]"
            >
              {copy.common.save}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="min-h-[48px] rounded-xl border border-[#D8E5E1] px-5 text-sm font-semibold text-[#435E58]"
            >
              {copy.common.cancel}
            </button>
          </div>
        </form>
      )}

      {/* Inventory List */}
      <div className="space-y-3">
        {memberItems.length === 0 ? (
          <div className="rounded-3xl border border-[#D8E5E1] bg-white p-8 text-center text-[#5F7973]">
            <PackageCheck className="mx-auto h-10 w-10 text-[#7A948E]" />
            <p className="mt-2 text-sm">No medicines tracked yet. Scan a pack photo or add one manually.</p>
          </div>
        ) : (
          memberItems.map((item) => {
            const { status, daysLeft } = getExpiryStatus(item.expiryDate);
            const rowStyle =
              status === "expired"
                ? "border-[#F3C2C2] bg-[#FDECEC]/60"
                : status === "expiring"
                  ? "border-[#F2D29B] bg-[#FEF5E6]/60"
                  : "border-[#D8E5E1] bg-white";

            return (
              <div
                key={item.id}
                className={`flex flex-col gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${rowStyle}`}
              >
                <div className="flex items-center gap-3">
                  {item.photoUrl && (
                    <img
                      src={item.photoUrl}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="h-14 w-14 shrink-0 rounded-xl border border-[#D8E5E1] object-cover"
                    />
                  )}
                  <div>
                    <h3 className="text-base font-bold text-[#132A26]">{item.name}</h3>
                    <p className="mt-0.5 font-mono text-xs text-[#435E58] tabular-nums">
                      EXP: {item.expiryDate} ·{" "}
                      {status === "expired"
                        ? "EXPIRED — Do NOT consume"
                        : status === "expiring"
                          ? `Expiring in ${daysLeft} days`
                          : `${daysLeft} days left`}
                    </p>
                    {item.storageNote && (
                      <p className="mt-0.5 text-xs text-[#5F7973]">{item.storageNote}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="inline-flex items-center rounded-xl border border-[#D8E5E1] bg-white">
                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(item.id, -1)}
                      aria-label="Decrease quantity"
                      className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center hover:bg-[#EFF6F4]"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="min-w-[84px] px-2 text-center font-mono text-sm font-semibold text-[#132A26] tabular-nums">
                      {item.quantity} {item.unit}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(item.id, 1)}
                      aria-label="Increase quantity"
                      className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center hover:bg-[#EFF6F4]"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    aria-label="Delete item"
                    className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-[#D8E5E1] bg-white text-[#5F7973] hover:bg-[#FDECEC] hover:text-[#9E2121]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
