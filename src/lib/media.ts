export const HERO_BANNER_URL = "/src/assets/images/hero_care_banner_1798172392185.jpg";
export const SAMPLE_RX_URL = "/src/assets/images/sample_prescription_1798172393504.jpg";
export const SAMPLE_REPORT_URL = "/src/assets/images/sample_report_1798172394701.jpg";
export const VOICE_GUIDE_URL = "/src/assets/images/voice_guide_card_1798172395005.jpg";
export const SAMPLE_PACK_URL = "/src/assets/images/sample_medicine_pack_1798173564337.jpg";

export async function fileToCompressedBase64(
  file: File,
  maxDimension = 1600,
  quality = 0.85
): Promise<{ base64: string; mimeType: string; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the selected image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("The selected file could not be loaded as an image."));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Could not prepare image for reading."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const mimeType = "image/jpeg";
        const dataUrl = canvas.toDataURL(mimeType, quality);
        const base64 = dataUrl.split(",")[1] || "";
        resolve({ base64, mimeType, dataUrl });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function urlToBase64(
  url: string
): Promise<{ base64: string; mimeType: string; dataUrl: string }> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Could not load the sample image.");
  }
  const blob = await response.blob();
  const file = new File([blob], "sample_prescription.jpg", {
    type: blob.type || "image/jpeg",
  });
  return fileToCompressedBase64(file);
}
