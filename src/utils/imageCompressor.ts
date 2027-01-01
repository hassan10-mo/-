export interface CompressedImageResult {
  dataUrl: string;
  thumbnailDataUrl: string;
  mimeType: string;
  sizeKB: number;
  width: number;
  height: number;
}

function estimateBase64Bytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  return Math.round((base64.length * 3) / 4);
}

function loadImageFromFile(file: File | Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('تعذر قراءة الصورة المختارة.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('تعذر فتح ملف الصورة.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Compresses an uploaded/captured image into a lightweight JPEG (target 150-300 KB)
 * and creates a 180px square thumbnail for fast offline gallery rendering.
 */
export async function compressPlantImage(
  file: File | Blob,
  targetMinKB = 150,
  targetMaxKB = 295
): Promise<CompressedImageResult> {
  const img = await loadImageFromFile(file);

  const maxSide = 1280;
  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;
  if (width > maxSide || height > maxSide) {
    const ratio = Math.min(maxSide / width, maxSide / height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('المتصفح لا يدعم ضغط الصور محليًا.');
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  // Iteratively adjust quality to land inside 150–300 KB budget
  let quality = 0.84;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  let bytes = estimateBase64Bytes(dataUrl);
  let attempts = 0;

  while (bytes > targetMaxKB * 1024 && quality > 0.42 && attempts < 6) {
    quality -= 0.08;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
    bytes = estimateBase64Bytes(dataUrl);
    attempts += 1;
  }

  // If image is still larger than 300 KB, scale down slightly
  if (bytes > targetMaxKB * 1024) {
    const scale = 0.78;
    const w2 = Math.max(320, Math.round(width * scale));
    const h2 = Math.max(320, Math.round(height * scale));
    canvas.width = w2;
    canvas.height = h2;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w2, h2);
    ctx.drawImage(img, 0, 0, w2, h2);
    dataUrl = canvas.toDataURL('image/jpeg', 0.72);
    bytes = estimateBase64Bytes(dataUrl);
    width = w2;
    height = h2;
  }

  // Generate compact square thumbnail for timeline lists & ZIP backup
  const thumbSize = 180;
  const thumbCanvas = document.createElement('canvas');
  thumbCanvas.width = thumbSize;
  thumbCanvas.height = thumbSize;
  const tCtx = thumbCanvas.getContext('2d');
  if (!tCtx) {
    throw new Error('تعذر إنشاء الصورة المصغّرة.');
  }
  const srcMin = Math.min(img.naturalWidth || width, img.naturalHeight || height);
  const sx = Math.round(((img.naturalWidth || width) - srcMin) / 2);
  const sy = Math.round(((img.naturalHeight || height) - srcMin) / 2);
  tCtx.drawImage(img, sx, sy, srcMin, srcMin, 0, 0, thumbSize, thumbSize);
  const thumbnailDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.72);

  // Respect unused param note subtly if image was naturally tiny (< targetMinKB)
  const sizeKB = Math.max(1, Math.round(bytes / 1024));
  void targetMinKB;

  return {
    dataUrl,
    thumbnailDataUrl,
    mimeType: 'image/jpeg',
    sizeKB,
    width,
    height,
  };
}

export function extractRawBase64(dataUrl: string): { mimeType: string; base64: string } {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
  if (match) {
    return { mimeType: match[1], base64: match[2] };
  }
  return { mimeType: 'image/jpeg', base64: dataUrl };
}
