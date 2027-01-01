import JSZip from 'jszip';
import type { BackupPayload, MyPlantRecord, PendingAnalysisItem, WateringLogEntry, AppSettings } from '../types';

export const BACKUP_SCHEMA_VERSION = 1;

function dataUrlToBase64(dataUrl: string): string | null {
  const idx = dataUrl.indexOf(',');
  if (idx === -1) return null;
  return dataUrl.slice(idx + 1);
}

export function validateBackupPayload(raw: unknown): raw is BackupPayload {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Partial<BackupPayload>;
  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion < 1) return false;
  if (!obj.settings || typeof obj.settings !== 'object') return false;
  if (!Array.isArray(obj.myPlants)) return false;
  if (!Array.isArray(obj.wateringLogs)) return false;
  return true;
}

export function buildBackupPayload(params: {
  settings: AppSettings;
  myPlants: MyPlantRecord[];
  wateringLogs: WateringLogEntry[];
  pendingQueue: PendingAnalysisItem[];
}): BackupPayload {
  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    appName: 'نبتتي - My Plant Studio',
    settings: params.settings,
    myPlants: params.myPlants,
    wateringLogs: params.wateringLogs,
    pendingQueue: params.pendingQueue,
  };
}

export async function exportBackupZip(payload: BackupPayload): Promise<{ blob: Blob; filename: string; thumbCount: number }> {
  const zip = new JSZip();
  const thumbFolder = zip.folder('thumbnails');
  let thumbCount = 0;

  // Store clean JSON metadata & full watering log
  zip.file('data.json', JSON.stringify(payload, null, 2));
  zip.file('watering-log.json', JSON.stringify(payload.wateringLogs, null, 2));

  // Extract thumbnails into dedicated folder inside ZIP
  for (const plant of payload.myPlants) {
    for (const photo of plant.timeline) {
      const base64 = dataUrlToBase64(photo.thumbnailDataUrl || photo.imageDataUrl);
      if (base64 && thumbFolder) {
        thumbFolder.file(`${plant.id}_${photo.id}.jpg`, base64, { base64: true });
        thumbCount += 1;
      }
    }
  }

  for (const item of payload.pendingQueue) {
    item.images.forEach((img, idx) => {
      const base64 = dataUrlToBase64(img.thumbnailDataUrl || img.dataUrl);
      if (base64 && thumbFolder) {
        thumbFolder.file(`pending_${item.id}_${idx}.jpg`, base64, { base64: true });
        thumbCount += 1;
      }
    });
  }

  const readme = [
    'نبتتي - My Plant Studio',
    `تاريخ النسخ الاحتياطي: ${payload.exportedAt}`,
    `إصدار المخطط: ${payload.schemaVersion}`,
    `عدد النباتات: ${payload.myPlants.length}`,
    `عدد سجلات الري: ${payload.wateringLogs.length}`,
    `عدد الصور المصغّرة: ${thumbCount}`,
    '',
    'المحتويات:',
    '- data.json: الإعدادات الكاملة، نباتاتي، وقائمة انتظار التحليل.',
    '- watering-log.json: سجل الري الكامل.',
    '- thumbnails/: الصور المصغّرة المحفوظة محليًا.',
  ].join('\n');
  zip.file('README.txt', readme);

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  const stamp = new Date().toISOString().slice(0, 10);
  return {
    blob,
    filename: `nabtati-backup-${stamp}.zip`,
    thumbCount,
  };
}

export async function importBackupZip(file: File | Blob): Promise<{ payload: BackupPayload; thumbFilesCount: number }> {
  const zip = await JSZip.loadAsync(file);
  const dataEntry = zip.file('data.json');
  if (!dataEntry) {
    throw new Error('الملف المضغوط لا يحتوي على ملف data.json صالح.');
  }

  const jsonText = await dataEntry.async('text');
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('تعذر قراءة محتوى ملف البيانات داخل النسخة الاحتياطية.');
  }

  if (!validateBackupPayload(parsed)) {
    throw new Error('صيغة النسخة الاحتياطية غير متوافقة مع هذا الإصدار.');
  }

  const thumbFiles = Object.keys(zip.files).filter((name) => name.startsWith('thumbnails/') && !zip.files[name].dir);

  return {
    payload: {
      ...parsed,
      pendingQueue: Array.isArray(parsed.pendingQueue) ? parsed.pendingQueue : [],
    },
    thumbFilesCount: thumbFiles.length,
  };
}

export async function shareOrDownloadBlob(blob: Blob, filename: string): Promise<'shared' | 'downloaded'> {
  const file = new File([blob], filename, { type: 'application/zip' });
  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: 'نسخة احتياطية - نبتتي',
        text: 'ملف النسخة الاحتياطية لبيانات نباتاتي وسجل الري.',
        files: [file],
      });
      return 'shared';
    } catch {
      // User cancelled share or fallback to download
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return 'downloaded';
}
