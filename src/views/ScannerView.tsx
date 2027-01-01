import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Stethoscope,
  Upload,
  Plus,
  Loader2,
  WifiOff,
  Clock,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Baby,
  PawPrint,
  Utensils,
} from 'lucide-react';
import type {
  AppSettings,
  ClimateProfile,
  PendingAnalysisItem,
  PlantAnalysisResult,
  ToxicityLevel,
} from '../types';
import { compressPlantImage } from '../utils/imageCompressor';
import { WATERING_METHOD_LABELS } from '../engines/wateringEngine';
import { formatDateArabic, formatNum, formatPercent, formatSizeKB } from '../utils/numerals';
import { SafetyDisclaimer } from '../components/SafetyDisclaimer';

type PhotoSlot = 'main' | 'leaf' | 'flower' | 'stem';

interface UploadedPhoto {
  slot: PhotoSlot;
  mimeType: string;
  dataUrl: string;
  thumbnailDataUrl: string;
  sizeKB: number;
}

const SLOT_LABELS: Record<PhotoSlot, string> = {
  main: 'صورة رئيسية للنبتة',
  leaf: 'صورة قريبة للورقة',
  flower: 'صورة للزهرة',
  stem: 'صورة للساق / الجذر',
};

const TOXICITY_LABEL: Record<ToxicityLevel, { text: string; cls: string }> = {
  safe: { text: 'آمنة', cls: 'bg-[#E5F7EC] dark:bg-[#1B3A2C] text-[#1D7A4F] dark:text-[#7CEAB7]' },
  mild: { text: 'مهيّجة خفيفة', cls: 'bg-[#FFF3C4] dark:bg-[#3A2E11] text-[#926000] dark:text-[#FCD34D]' },
  toxic: { text: 'سامة — احذر', cls: 'bg-[#FDEAE6] dark:bg-[#3A1B18] text-[#B93C31] dark:text-[#FCA59D]' },
};

interface ScannerViewProps {
  initialMode: 'identify' | 'diagnose';
  settings: AppSettings;
  climate: ClimateProfile;
  isOnline: boolean;
  pendingQueue: PendingAnalysisItem[];
  onQueueAdd: (item: PendingAnalysisItem) => void;
  onQueueRemove: (id: string) => void;
  onQueueUpdate: (id: string, patch: Partial<PendingAnalysisItem>) => void;
  onAddResultToGarden: (result: PlantAnalysisResult) => void;
}

export function ScannerView({
  initialMode,
  settings,
  climate,
  isOnline,
  pendingQueue,
  onQueueAdd,
  onQueueRemove,
  onQueueUpdate,
  onAddResultToGarden,
}: ScannerViewProps) {
  const [mode, setMode] = useState<'identify' | 'diagnose'>(initialMode);
  const [photos, setPhotos] = useState<UploadedPhoto[]>([]);
  const [noteAr, setNoteAr] = useState('');
  const [compressing, setCompressing] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [queueMsg, setQueueMsg] = useState('');
  const [result, setResult] = useState<PlantAnalysisResult | null>(null);
  const [selectedCandidateIdx, setSelectedCandidateIdx] = useState(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const targetSlotRef = useRef<PhotoSlot>('main');
  const useEastern = settings.useEasternNumerals;

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const effectiveTemp =
    typeof settings.customTempC === 'number' && !Number.isNaN(settings.customTempC)
      ? settings.customTempC
      : climate.avgTempC;

  const triggerPick = (slot: PhotoSlot) => {
    targetSlotRef.current = slot;
    fileInputRef.current?.click();
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg('');
    setCompressing(true);
    try {
      const compressed = await compressPlantImage(file);
      const next: UploadedPhoto = {
        slot: targetSlotRef.current,
        mimeType: compressed.mimeType,
        dataUrl: compressed.dataUrl,
        thumbnailDataUrl: compressed.thumbnailDataUrl,
        sizeKB: compressed.sizeKB,
      };
      setPhotos((prev) => {
        const filtered = prev.filter((p) => p.slot !== next.slot);
        return [...filtered, next];
      });
    } catch (err: any) {
      setErrorMsg(err?.message || 'تعذر تجهيز وضغط الصورة.');
    } finally {
      setCompressing(false);
    }
  };

  const callAnalyzeApi = async (
    payloadMode: 'identify' | 'diagnose',
    payloadImages: Array<{ mimeType: string; dataUrl: string; thumbnailDataUrl: string }>,
    payloadNote: string
  ): Promise<PlantAnalysisResult> => {
    const response = await fetch('/api/analyze-plant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: payloadMode,
        images: payloadImages.map((img) => ({ mimeType: img.mimeType, data: img.dataUrl })),
        country: climate.countryAr,
        city: climate.cityAr,
        tempC: effectiveTemp,
        hasKids: settings.hasKids,
        hasPets: settings.hasPets,
        note: payloadNote,
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.error || 'تعذر إتمام التحليل حاليًا.');
    }
    return {
      ...data,
      id: `scan-${Date.now()}`,
      mode: payloadMode,
      createdAt: new Date().toISOString(),
      previewThumbnail: payloadImages[0]?.thumbnailDataUrl,
    } as PlantAnalysisResult;
  };

  const handleSaveToQueue = () => {
    if (photos.length === 0) {
      setErrorMsg('أضف صورة واحدة على الأقل قبل الحفظ في قائمة الانتظار.');
      return;
    }
    const item: PendingAnalysisItem = {
      id: `queue-${Date.now()}`,
      mode,
      createdAt: new Date().toISOString(),
      images: photos,
      noteAr: noteAr.trim(),
      status: 'pending',
    };
    onQueueAdd(item);
    setPhotos([]);
    setNoteAr('');
    setErrorMsg('');
    setQueueMsg('تم حفظ الصورة المضغوطة في قائمة الانتظار، وسيتم تحليلها تلقائيًا عند توفر الاتصال.');
    window.setTimeout(() => setQueueMsg(''), 4000);
  };

  const handleAnalyze = async () => {
    if (photos.length === 0) {
      setErrorMsg('يرجى التقاط أو اختيار صورة للنبتة أولًا.');
      return;
    }
    setErrorMsg('');
    setQueueMsg('');

    if (!isOnline) {
      handleSaveToQueue();
      return;
    }

    setAnalyzing(true);
    try {
      const analysis = await callAnalyzeApi(mode, photos, noteAr.trim());
      setResult(analysis);
      setSelectedCandidateIdx(0);
    } catch (err: any) {
      setErrorMsg(err?.message || 'حدث خطأ أثناء التحليل. يمكنك حفظ الصورة في قائمة الانتظار.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleProcessQueueItem = async (item: PendingAnalysisItem) => {
    onQueueUpdate(item.id, { status: 'processing', errorMessageAr: undefined });
    try {
      const analysis = await callAnalyzeApi(item.mode, item.images, item.noteAr);
      setResult(analysis);
      setSelectedCandidateIdx(0);
      onQueueRemove(item.id);
      setQueueMsg('تم تحليل العنصر المعلّق بنجاح وعرض النتيجة.');
    } catch (err: any) {
      onQueueUpdate(item.id, {
        status: 'failed',
        errorMessageAr: err?.message || 'تعذر التحليل الآن.',
        lastAttemptAt: new Date().toISOString(),
      });
    }
  };

  const activeCandidate =
    result && result.candidates && result.candidates[selectedCandidateIdx]
      ? result.candidates[selectedCandidateIdx]
      : null;

  return (
    <div className="space-y-6 pb-8 animate-rise">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileSelected}
      />

      {/* Header */}
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#163024] dark:text-[#EDF5F0]">
          التصوير الفوري وتشخيص النبات
        </h1>
        <p className="text-sm text-[#4B6559] dark:text-[#A3BFB1] mt-0.5">
          تُضغط الصور تلقائيًا محليًا لتبقى خفيفة ({formatNum(150, useEastern)}–{formatNum(300, useEastern)} ك.ب) وتُحفظ عند انقطاع الإنترنت.
        </p>
      </div>

      {/* Permanent Mandatory Safety Disclaimer */}
      <SafetyDisclaimer />

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-2 p-1.5 bg-[#F1EFE7] dark:bg-[#13211B] border border-transparent dark:border-[#243B30] rounded-2xl max-w-lg">
        <button
          type="button"
          onClick={() => setMode('identify')}
          className={`min-h-[48px] px-4 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors ${
            mode === 'identify' ? 'bg-white dark:bg-[#233B30] text-[#1D7A4F] dark:text-[#7CEAB7] shadow-xs' : 'text-[#4B6559] dark:text-[#9BB5A8]'
          }`}
        >
          <Camera className="w-4 h-4" aria-hidden="true" />
          تعرّف على نبتة
        </button>
        <button
          type="button"
          onClick={() => setMode('diagnose')}
          className={`min-h-[48px] px-4 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors ${
            mode === 'diagnose' ? 'bg-white dark:bg-[#3A2E11] text-[#926000] dark:text-[#FCD34D] shadow-xs' : 'text-[#4B6559] dark:text-[#9BB5A8]'
          }`}
        >
          <Stethoscope className="w-4 h-4" aria-hidden="true" />
          افحص مشكلة النبتة
        </button>
      </div>

      {/* Main Capture Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 bg-white dark:bg-[#172720] rounded-3xl border border-[#DCE5DC] dark:border-[#263D32] p-6 space-y-5 shadow-xs transition-colors">
          {/* Primary Photo Slot */}
          {(() => {
            const mainPhoto = photos.find((p) => p.slot === 'main');
            return mainPhoto ? (
              <div className="relative rounded-2xl overflow-hidden border border-[#DCE5DC] dark:border-[#2B4639]">
                <img
                  src={mainPhoto.dataUrl}
                  alt="صورة النبتة الرئيسية"
                  className="w-full h-64 object-cover"
                />
                <div className="absolute bottom-3 right-3 left-3 flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-lg bg-black/65 text-white text-xs font-medium tabular-nums">
                    مضغوطة: {formatSizeKB(mainPhoto.sizeKB, useEastern)}
                  </span>
                  <button
                    type="button"
                    onClick={() => triggerPick('main')}
                    className="px-3 py-1.5 rounded-lg bg-white text-[#163024] text-xs font-bold shadow-xs"
                  >
                    استبدال الصورة
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => triggerPick('main')}
                className="w-full min-h-[210px] rounded-2xl border-2 border-dashed border-[#B7D8C2] dark:border-[#2F5743] bg-gradient-to-br from-[#F3FBF6] to-[#FFFBEF] dark:from-[#152820] dark:to-[#1B2A20] hover:from-[#EAF7EF] hover:to-[#FFF5DC] dark:hover:from-[#1B3328] dark:hover:to-[#223326] flex flex-col items-center justify-center gap-3 p-6 text-center transition-colors"
              >
                <div className="w-14 h-14 rounded-2xl bg-[#259460] text-white flex items-center justify-center shadow-xs">
                  {compressing ? <Loader2 className="w-7 h-7 animate-spin" /> : <Upload className="w-7 h-7" />}
                </div>
                <div>
                  <p className="font-display font-bold text-lg text-[#163024] dark:text-[#EDF5F0]">
                    {mode === 'identify' ? 'التقط أو اختر صورة النبتة' : 'صوّر مكان المشكلة بوضوح'}
                  </p>
                  <p className="text-xs text-[#4B6559] dark:text-[#A3BFB1] mt-1">
                    إضاءة طبيعية واضحة تعطي دقة أعلى · تُضغط الصورة تلقائيًا داخل جهازك
                  </p>
                </div>
              </button>
            );
          })()}

          {/* Extra Photo Slots (Leaf / Flower / Stem) */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#163024] dark:text-[#EDF5F0]">
              صور إضافية اختيارية لرفع الثقة (ورقة / زهرة / ساق)
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {(['leaf', 'flower', 'stem'] as PhotoSlot[]).map((slot) => {
                const existing = photos.find((p) => p.slot === slot);
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => triggerPick(slot)}
                    className={`min-h-[78px] rounded-2xl border flex flex-col items-center justify-center gap-1 p-2 text-center overflow-hidden transition-colors ${
                      existing
                        ? 'border-[#259460] dark:border-[#4FD194] bg-[#E5F7EC] dark:bg-[#1B3A2C]'
                        : 'border-[#DCE5DC] dark:border-[#2B4639] bg-[#FBF9F4] dark:bg-[#101D17] hover:bg-[#F1EFE7] dark:hover:bg-[#1A2D24]'
                    }`}
                  >
                    {existing ? (
                      <>
                        <img
                          src={existing.thumbnailDataUrl}
                          alt={SLOT_LABELS[slot]}
                          className="w-10 h-10 rounded-lg object-cover"
                        />
                        <span className="text-[11px] font-semibold text-[#1D7A4F] dark:text-[#7CEAB7] truncate w-full">
                          {slot === 'leaf' ? 'الورقة' : slot === 'flower' ? 'الزهرة' : 'الساق'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4 text-[#259460] dark:text-[#6EE7B0]" aria-hidden="true" />
                        <span className="text-[11px] font-semibold text-[#4B6559] dark:text-[#A3BFB1]">
                          {slot === 'leaf' ? 'ورقة' : slot === 'flower' ? 'زهرة' : 'ساق'}
                        </span>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Note */}
          <div>
            <label htmlFor="scan-note" className="block text-xs font-semibold text-[#163024] dark:text-[#EDF5F0] mb-1.5">
              ملاحظة سريعة (اختياري)
            </label>
            <input
              id="scan-note"
              type="text"
              value={noteAr}
              onChange={(e) => setNoteAr(e.target.value)}
              placeholder="مثال: اصفرار في الأطراف منذ ٣ أيام بعد تشغيل المكيف"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FBF9F4] dark:bg-[#101D17] border border-[#DCE5DC] dark:border-[#2B4639] text-sm text-[#163024] dark:text-[#EDF5F0] placeholder:text-[#6B8579] dark:placeholder:text-[#6D8B7D]"
            />
          </div>

          {errorMsg && (
            <div role="alert" className="rounded-xl bg-[#FDEAE6] dark:bg-[#3A1B18] text-[#B93C31] dark:text-[#FCA59D] px-4 py-3 text-sm font-medium">
              {errorMsg}
            </div>
          )}
          {queueMsg && (
            <div role="status" className="rounded-xl bg-[#E5F7EC] dark:bg-[#1B3A2C] text-[#1D7A4F] dark:text-[#7CEAB7] px-4 py-3 text-sm font-medium">
              {queueMsg}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={analyzing || compressing}
              className="flex-1 min-h-[50px] px-5 rounded-xl bg-[#259460] hover:bg-[#1D7A4F] disabled:opacity-60 text-white font-display font-bold text-base flex items-center justify-center gap-2 transition-colors shadow-xs"
            >
              {analyzing ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  جارٍ التحليل...
                </>
              ) : isOnline ? (
                mode === 'identify' ? 'تعرّف على النبتة الآن' : 'ابدأ التشخيص الآن'
              ) : (
                <>
                  <WifiOff className="w-4 h-4" />
                  حفظ في قائمة الانتظار
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleSaveToQueue}
              disabled={photos.length === 0 || analyzing}
              className="min-h-[50px] px-4 rounded-xl bg-[#F4F1EA] hover:bg-[#EAE5DA] dark:bg-[#21362C] dark:hover:bg-[#2A4437] disabled:opacity-50 text-[#163024] dark:text-[#EDF5F0] text-sm font-semibold whitespace-nowrap transition-colors"
            >
              تحليل لاحقًا
            </button>
          </div>
        </div>

        {/* Result & Queue Panel */}
        <div className="lg:col-span-6 space-y-5">
          {result ? (
            <div className="bg-white dark:bg-[#172720] rounded-3xl border border-[#DCE5DC] dark:border-[#263D32] p-6 space-y-5 shadow-xs">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <p className="text-xs font-semibold text-[#259460] dark:text-[#6EE7B0]">
                    {result.mode === 'diagnose' ? 'نتيجة التشخيص الموحدة' : 'بطاقة التعرّف الموحدة'}
                  </p>
                  <h2 className="font-display text-2xl font-extrabold text-[#163024] dark:text-[#EDF5F0] mt-0.5">
                    {activeCandidate?.nameAr || result.nameAr}
                  </h2>
                  <p className="text-xs text-[#4B6559] dark:text-[#A3BFB1]" dir="ltr">
                    {activeCandidate?.scientificName || result.scientificName}
                  </p>
                </div>
                <div className="text-center rounded-2xl bg-[#E5F7EC] dark:bg-[#1B3A2C] px-3.5 py-2">
                  <p className="text-[11px] text-[#355A4A] dark:text-[#B4D1C2]">نسبة الثقة</p>
                  <p className="font-display font-extrabold text-lg text-[#1D7A4F] dark:text-[#7CEAB7] tabular-nums">
                    {formatPercent(activeCandidate?.confidence ?? result.confidence, useEastern)}
                  </p>
                </div>
              </div>

              {result.needsExtraPhoto && (
                <div className="rounded-2xl bg-[#FFF3C4] dark:bg-[#3A2E11] p-3.5 flex items-center justify-between gap-3 flex-wrap">
                  <p className="text-xs font-medium text-[#6B4700] dark:text-[#FDE68A] flex-1">
                    {result.extraPhotoMessageAr || 'الثقة متوسطة — صورة إضافية ستحسّن دقة النتيجة.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerPick(result.extraPhotoHint || 'leaf')}
                    className="min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#233B30] text-[#6B4700] dark:text-[#FCD34D] text-xs font-bold whitespace-nowrap"
                  >
                    التقط صورة {result.extraPhotoHint === 'flower' ? 'زهرة' : result.extraPhotoHint === 'stem' ? 'ساق' : 'ورقة'}
                  </button>
                </div>
              )}

              {/* Top 3 Candidates */}
              {result.candidates && result.candidates.length > 1 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#163024] dark:text-[#EDF5F0]">أفضل {formatNum(result.candidates.length, useEastern)} احتمالات</p>
                  <div className="grid grid-cols-1 gap-2">
                    {result.candidates.map((cand, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedCandidateIdx(idx)}
                        className={`text-right p-3 rounded-xl border transition-colors flex items-center justify-between gap-3 ${
                          selectedCandidateIdx === idx
                            ? 'bg-[#E5F7EC] dark:bg-[#1B3A2C] border-[#259460] dark:border-[#4FD194]'
                            : 'bg-[#FBF9F4] dark:bg-[#101D17] border-[#DCE5DC] dark:border-[#2B4639]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#163024] dark:text-[#EDF5F0]">{cand.nameAr}</div>
                          <div className="text-xs text-[#4B6559] dark:text-[#A3BFB1] truncate">{cand.reasonAr}</div>
                        </div>
                        <span className="text-xs font-bold text-[#1D7A4F] dark:text-[#7CEAB7] tabular-nums shrink-0">
                          {formatPercent(cand.confidence, useEastern)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Toxicity + Edibility */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                <div className={`rounded-xl p-2.5 ${TOXICITY_LABEL[result.toxicity.humans].cls}`}>
                  <Baby className="w-4 h-4 mx-auto mb-1" aria-hidden="true" />
                  <p className="text-[11px] font-medium">البشر</p>
                  <p className="text-xs font-bold">{TOXICITY_LABEL[result.toxicity.humans].text}</p>
                </div>
                <div className={`rounded-xl p-2.5 ${TOXICITY_LABEL[result.toxicity.cats].cls}`}>
                  <PawPrint className="w-4 h-4 mx-auto mb-1" aria-hidden="true" />
                  <p className="text-[11px] font-medium">القطط</p>
                  <p className="text-xs font-bold">{TOXICITY_LABEL[result.toxicity.cats].text}</p>
                </div>
                <div className={`rounded-xl p-2.5 ${TOXICITY_LABEL[result.toxicity.dogs].cls}`}>
                  <PawPrint className="w-4 h-4 mx-auto mb-1" aria-hidden="true" />
                  <p className="text-[11px] font-medium">الكلاب</p>
                  <p className="text-xs font-bold">{TOXICITY_LABEL[result.toxicity.dogs].text}</p>
                </div>
                <div className="rounded-xl p-2.5 bg-[#F4F1EA] dark:bg-[#21362C] text-[#163024] dark:text-[#EDF5F0]">
                  <Utensils className="w-4 h-4 mx-auto mb-1" aria-hidden="true" />
                  <p className="text-[11px] font-medium">الأكل</p>
                  <p className="text-xs font-bold">
                    {result.edibility === 'edible'
                      ? 'صالحة للأكل'
                      : result.edibility === 'not_edible'
                      ? 'غير صالحة'
                      : 'غير مؤكدة'}
                  </p>
                </div>
              </div>

              {/* Suitability & Watering */}
              <div className="rounded-2xl bg-[#FBF9F4] dark:bg-[#101D17] p-4 space-y-1.5 text-sm">
                <p className="font-bold text-[#163024] dark:text-[#EDF5F0]">
                  الملاءمة لمناخ {climate.countryAr}:{' '}
                  <span className="text-[#259460] dark:text-[#6EE7B0]">
                    {result.countrySuitability.level === 'high'
                      ? 'مناسبة جدًا'
                      : result.countrySuitability.level === 'medium'
                      ? 'مناسبة بعناية'
                      : 'تحتاج بيئة مكيّفة أو محمية'}
                  </span>
                </p>
                <p className="text-xs text-[#4B6559] dark:text-[#A3BFB1] leading-relaxed">{result.countrySuitability.summaryAr}</p>
                <p className="text-xs text-[#163024] dark:text-[#EDF5F0] pt-1 font-semibold">
                  أفضل ري: {WATERING_METHOD_LABELS[result.watering.method].titleAr} · كل{' '}
                  {formatNum(result.watering.baseDays, useEastern)} أيام تقريبًا
                </p>
              </div>

              {/* Diagnosis & Numbered Treatment Steps (1-2-3) */}
              {result.diagnosis && (
                <div className="rounded-2xl bg-[#EFEAFA] dark:bg-[#262040] p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#5A4891] dark:text-[#C4B5FD]" aria-hidden="true" />
                    <h3 className="font-display font-bold text-sm text-[#4A3C78] dark:text-[#D0C2FA]">
                      التشخيص: {result.diagnosis.issueTitleAr}
                    </h3>
                  </div>
                  <p className="text-xs text-[#4A3C78]/90 dark:text-[#D8CEFC]">{result.diagnosis.summaryAr}</p>
                  <ol className="text-xs text-[#3D3166] dark:text-[#E6E0FE] space-y-1.5 list-decimal pr-5 font-medium leading-relaxed">
                    {result.diagnosis.steps.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ol>
                </div>
              )}

              <SafetyDisclaimer compact />

              <button
                type="button"
                onClick={() => {
                  onAddResultToGarden({
                    ...result,
                    nameAr: activeCandidate?.nameAr || result.nameAr,
                    scientificName: activeCandidate?.scientificName || result.scientificName,
                  });
                  setQueueMsg('تمت إضافة النبتة إلى ركن نباتاتي مع جدول الري الذكي.');
                }}
                className="w-full min-h-[48px] rounded-xl bg-[#259460] hover:bg-[#1D7A4F] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                إضافة النتيجة إلى «نباتاتي»
              </button>
            </div>
          ) : (
            <div className="bg-white dark:bg-[#172720] rounded-3xl border border-[#DCE5DC] dark:border-[#263D32] p-6 space-y-3 shadow-xs transition-colors">
              <h2 className="font-display font-bold text-lg text-[#163024] dark:text-[#EDF5F0]">ماذا ستحصل عليه بعد التحليل؟</h2>
              <ul className="space-y-2.5 text-sm text-[#4B6559] dark:text-[#A3BFB1]">
                <li className="flex items-start gap-2.5">
                  <span className="font-display font-bold text-[#259460] dark:text-[#6EE7B0]">{formatNum(1, useEastern)}.</span>
                  <span>الاسم العربي المحلي والعلمي مع نسبة الثقة وأفضل {formatNum(3, useEastern)} احتمالات عند عدم الجزم.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-display font-bold text-[#259460] dark:text-[#6EE7B0]">{formatNum(2, useEastern)}.</span>
                  <span>شارة السمّية للبشر والقطط والكلاب، وصلاحية الأكل، ومدى ملاءمة النبتة لـ {climate.countryAr}.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-display font-bold text-[#259460] dark:text-[#6EE7B0]">{formatNum(3, useEastern)}.</span>
                  <span>تشخيص المشكلة مع خطوات علاج مرقّمة عملية وإضافة سريعة إلى جدول الري الذكي.</span>
                </li>
              </ul>
            </div>
          )}

          {/* Offline Pending Queue */}
          <div className="bg-white dark:bg-[#172720] rounded-3xl border border-[#DCE5DC] dark:border-[#263D32] p-6 space-y-3 shadow-xs transition-colors">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display font-bold text-lg text-[#163024] dark:text-[#EDF5F0] flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#259460] dark:text-[#6EE7B0]" aria-hidden="true" />
                قائمة انتظار التحليل المعلّق ({formatNum(pendingQueue.length, useEastern)})
              </h2>
              <span className="text-xs text-[#4B6559] dark:text-[#A3BFB1]">
                {isOnline ? 'متصل — جاهز للمعالجة' : 'غير متصل'}
              </span>
            </div>

            {pendingQueue.length === 0 ? (
              <p className="text-xs text-[#4B6559] dark:text-[#A3BFB1] bg-[#FBF9F4] dark:bg-[#101D17] rounded-xl p-4">
                لا توجد صور معلّقة حاليًا. عند انقطاع الإنترنت يمكنك حفظ صورك هنا لتحليلها فور عودة الاتصال.
              </p>
            ) : (
              <div className="space-y-3">
                {pendingQueue.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-[#E5ECE5] dark:border-[#2B4639] p-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={item.images[0]?.thumbnailDataUrl || item.images[0]?.dataUrl}
                        alt="صورة معلّقة للتحليل"
                        className="w-12 h-12 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#163024] dark:text-[#EDF5F0]">
                          {item.mode === 'diagnose' ? 'فحص مشكلة' : 'تعرّف على نبتة'}
                        </p>
                        <p className="text-xs text-[#4B6559] dark:text-[#A3BFB1] truncate">
                          {formatDateArabic(item.createdAt, useEastern)} · {formatNum(item.images.length, useEastern)} صورة
                          {item.errorMessageAr ? ` · ${item.errorMessageAr}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={!isOnline || item.status === 'processing'}
                        onClick={() => handleProcessQueueItem(item)}
                        className="min-h-[40px] px-3 rounded-xl bg-[#E5F7EC] dark:bg-[#1B3A2C] text-[#1D7A4F] dark:text-[#7CEAB7] disabled:opacity-50 text-xs font-bold inline-flex items-center gap-1"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${item.status === 'processing' ? 'animate-spin' : ''}`} />
                        تحليل
                      </button>
                      <button
                        type="button"
                        onClick={() => onQueueRemove(item.id)}
                        aria-label="حذف من قائمة الانتظار"
                        className="min-h-[40px] min-w-[40px] rounded-xl text-[#B93C31] dark:text-[#FCA59D] hover:bg-[#FDEAE6] dark:hover:bg-[#3A1B18] flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
