import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Droplets,
  Plus,
  Wind,
  Sun,
  Camera,
  Trash2,
  X,
  ChevronDown,
  ChevronUp,
  History,
  ShieldAlert,
} from 'lucide-react';
import type {
  AppSettings,
  ClimateProfile,
  LocationZone,
  MyPlantRecord,
  PlantSpecies,
  PlantStatus,
} from '../types';
import {
  LOCATION_LABELS,
  STATUS_META,
  WATERING_METHOD_LABELS,
  calculateNextWatering,
  getDaysUntilDue,
  getOptimalTimingRecommendation,
} from '../engines/wateringEngine';
import { PLANTS_CATALOG } from '../data/plantsCatalog';
import { formatDateArabic, formatEveryDays, formatNum, formatRelativeDays, formatSizeKB } from '../utils/numerals';
import { compressPlantImage } from '../utils/imageCompressor';
import { PlantVisual } from '../components/PlantVisual';
import { StatusBadge } from '../components/StatusBadge';

type GardenFilter = 'all' | 'due_today' | 'stable' | 'treating';

interface MyGardenViewProps {
  settings: AppSettings;
  climate: ClimateProfile;
  plants: MyPlantRecord[];
  onWaterPlant: (plantId: string) => void;
  onSnoozePlant: (plantId: string) => void;
  onSoilCheck: (plantId: string, isDry: boolean) => void;
  onChangeStatus: (plantId: string, status: PlantStatus) => void;
  onAddTimelinePhoto: (plantId: string, photo: { imageDataUrl: string; thumbnailDataUrl: string; sizeKB: number; noteAr: string }) => void;
  onAddPlantFromCatalog: (species: PlantSpecies, options: { nicknameAr: string; locationZone: LocationZone; hasAC: boolean; hasDirectSun: boolean }) => void;
  onDeletePlant: (plantId: string) => void;
}

export function MyGardenView({
  settings,
  climate,
  plants,
  onWaterPlant,
  onSnoozePlant,
  onSoilCheck,
  onChangeStatus,
  onAddTimelinePhoto,
  onAddPlantFromCatalog,
  onDeletePlant,
}: MyGardenViewProps) {
  const [filter, setFilter] = useState<GardenFilter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedSpeciesId, setSelectedSpeciesId] = useState(PLANTS_CATALOG[0].id);
  const [newNickname, setNewNickname] = useState('');
  const [newLocation, setNewLocation] = useState<LocationZone>('indoor_ac');
  const [newHasAC, setNewHasAC] = useState(true);
  const [newHasSun, setNewHasSun] = useState(false);
  const [photoBusyId, setPhotoBusyId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetIdRef = useRef<string | null>(null);

  const useEastern = settings.useEasternNumerals;
  const effectiveTemp =
    typeof settings.customTempC === 'number' && !Number.isNaN(settings.customTempC)
      ? settings.customTempC
      : climate.avgTempC;

  const counts = useMemo(() => {
    const dueToday = plants.filter((p) => getDaysUntilDue(p) <= 0).length;
    const treating = plants.filter((p) => p.status === 'treating').length;
    const stable = plants.filter((p) => p.status !== 'treating' && getDaysUntilDue(p) > 0).length;
    return { all: plants.length, dueToday, stable, treating };
  }, [plants]);

  const filteredPlants = useMemo(() => {
    return plants.filter((p) => {
      const diff = getDaysUntilDue(p);
      if (filter === 'due_today') return diff <= 0;
      if (filter === 'treating') return p.status === 'treating';
      if (filter === 'stable') return p.status !== 'treating' && diff > 0;
      return true;
    });
  }, [plants, filter]);

  const handleTriggerPhotoUpload = (plantId: string) => {
    uploadTargetIdRef.current = plantId;
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetId = uploadTargetIdRef.current;
    e.target.value = '';
    if (!file || !targetId) return;

    setPhotoBusyId(targetId);
    try {
      const compressed = await compressPlantImage(file);
      onAddTimelinePhoto(targetId, {
        imageDataUrl: compressed.dataUrl,
        thumbnailDataUrl: compressed.thumbnailDataUrl,
        sizeKB: compressed.sizeKB,
        noteAr: `صورة متابعة مضغوطة تلقائيًا (${formatSizeKB(compressed.sizeKB, useEastern)}).`,
      });
      setFeedbackMsg(`تم حفظ الصورة في السجل الزمني بحجم ${formatSizeKB(compressed.sizeKB, useEastern)}.`);
      window.setTimeout(() => setFeedbackMsg(''), 3500);
    } catch (err: any) {
      setFeedbackMsg(err?.message || 'تعذر حفظ الصورة.');
    } finally {
      setPhotoBusyId(null);
    }
  };

  const handleCreatePlant = (e: React.FormEvent) => {
    e.preventDefault();
    const species = PLANTS_CATALOG.find((s) => s.id === selectedSpeciesId) ?? PLANTS_CATALOG[0];
    onAddPlantFromCatalog(species, {
      nicknameAr: newNickname.trim() || species.nameAr,
      locationZone: newLocation,
      hasAC: newHasAC,
      hasDirectSun: newHasSun,
    });
    setNewNickname('');
    setShowAddModal(false);
    setFeedbackMsg(`تمت إضافة «${newNickname.trim() || species.nameAr}» إلى نباتاتك.`);
    window.setTimeout(() => setFeedbackMsg(''), 3000);
  };

  return (
    <div className="space-y-5 pb-8 animate-rise">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#163024] dark:text-[#EDF5F0]">نباتاتي</h1>
          <p className="text-sm text-[#4B6559] dark:text-[#A3BFB1] mt-0.5">
            ركنك الخاص لمتابعة الري، الصور الزمنية، وطريقة العناية لكل نبتة
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="min-h-[46px] px-5 rounded-xl bg-[#259460] hover:bg-[#1D7A4F] text-white text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap shadow-xs transition-colors"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          إضافة نبتة
        </button>
      </div>

      {feedbackMsg && (
        <div role="status" className="rounded-xl bg-[#E5F7EC] dark:bg-[#1B3A2C] text-[#1D7A4F] dark:text-[#7CEAB7] px-4 py-3 text-sm font-semibold">
          {feedbackMsg}
        </div>
      )}

      {/* Quick Filter Tabs */}
      <div
        role="tablist"
        aria-label="تصنيف نباتاتي"
        className="flex items-center gap-1.5 p-1.5 bg-[#F1EFE7] dark:bg-[#13211B] border border-transparent dark:border-[#243B30] rounded-2xl overflow-x-auto no-scrollbar"
      >
        {(
          [
            { id: 'all', label: 'الكل', count: counts.all },
            { id: 'due_today', label: 'تحتاج عناية اليوم', count: counts.dueToday },
            { id: 'stable', label: 'مستقرة', count: counts.stable },
            { id: 'treating', label: 'قيد العلاج', count: counts.treating },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.id)}
              className={`min-h-[42px] px-4 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors tabular-nums ${
                active
                  ? 'bg-white dark:bg-[#233B30] text-[#163024] dark:text-[#EDF5F0] shadow-xs'
                  : 'text-[#4B6559] dark:text-[#9BB5A8] hover:text-[#163024] dark:hover:text-[#EDF5F0]'
              }`}
            >
              {tab.label} ({formatNum(tab.count, useEastern)})
            </button>
          );
        })}
      </div>

      {/* Plants Grid */}
      {filteredPlants.length === 0 ? (
        <div className="bg-white dark:bg-[#172720] rounded-3xl border border-[#DCE5DC] dark:border-[#263D32] p-10 text-center space-y-2">
          <p className="font-display font-bold text-lg text-[#163024] dark:text-[#EDF5F0]">لا توجد نباتات في هذا القسم حاليًا</p>
          <p className="text-sm text-[#4B6559] dark:text-[#A3BFB1]">
            جرّب تبديل التبويب أو أضف نبتة جديدة لبدء جدول الري الذكي.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
          {filteredPlants.map((plant) => {
            const diffDays = getDaysUntilDue(plant);
            const isExpanded = expandedId === plant.id;
            const calc = calculateNextWatering({
              baseDays: plant.baseWaterDays,
              status: plant.status,
              climate,
              effectiveTempC: effectiveTemp,
              locationZone: plant.locationZone,
              hasAC: plant.hasAC,
              hasDirectSun: plant.hasDirectSun,
              lastWateredAt: plant.lastWateredAt,
              isSoilDry: plant.lastSoilDryCheck,
            });
            const methodMeta = WATERING_METHOD_LABELS[plant.preferredMethod];
            const timingMeta = getOptimalTimingRecommendation(plant.preferredTiming, effectiveTemp);
            const toxicWarning =
              (settings.hasPets && (plant.toxicity.cats === 'toxic' || plant.toxicity.dogs === 'toxic')) ||
              (settings.hasKids && plant.toxicity.humans === 'toxic');

            return (
              <article
                key={plant.id}
                className="bg-white dark:bg-[#172720] rounded-3xl border border-[#DCE5DC] dark:border-[#263D32] overflow-hidden flex flex-col shadow-xs transition-colors"
              >
                {/* Top Card Section */}
                <div className="p-5 flex flex-col sm:flex-row gap-4">
                  <div className="w-full sm:w-32 h-40 sm:h-32 rounded-2xl overflow-hidden shrink-0 border border-[#E5ECE5] dark:border-[#2B4639]">
                    <PlantVisual
                      imageUrl={plant.imageUrl}
                      illustrationKey={plant.illustrationKey}
                      accentHex={plant.accentHex}
                      alt={plant.nicknameAr}
                    />
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-2.5">
                    <div>
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <div className="min-w-0">
                          <h2 className="font-display font-extrabold text-xl text-[#163024] dark:text-[#EDF5F0] truncate">
                            {plant.nicknameAr}
                          </h2>
                          <p className="text-xs text-[#4B6559] dark:text-[#A3BFB1] truncate">
                            {plant.nameAr} · <span dir="ltr">{plant.scientificName}</span>
                          </p>
                        </div>
                        <StatusBadge status={plant.status} />
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4B6559] dark:text-[#A3BFB1] mt-2">
                        <span>{plant.locationLabelAr}</span>
                        {plant.hasAC && (
                          <span className="inline-flex items-center gap-1 text-[#196B78] dark:text-[#7DD3E0]">
                            <Wind className="w-3.5 h-3.5" aria-hidden="true" />
                            مكيّف
                          </span>
                        )}
                        {plant.hasDirectSun && (
                          <span className="inline-flex items-center gap-1 text-[#926000] dark:text-[#FCD34D]">
                            <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                            شمس مباشرة
                          </span>
                        )}
                      </div>
                    </div>

                    {toxicWarning && (
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#B93C31] dark:text-[#FCA59D] bg-[#FDEAE6] dark:bg-[#3A1B18] px-3 py-1.5 rounded-lg w-fit">
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        انتبه: أبقها بعيدًا عن الأطفال أو الحيوانات الأليفة
                      </div>
                    )}

                    {/* Countdown Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EDF1EC] dark:border-[#243B30]">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-[#259460] dark:text-[#6EE7B0] shrink-0" aria-hidden="true" />
                        <span
                          className={`text-sm font-bold tabular-nums ${
                            diffDays <= 0 ? 'text-[#B93C31] dark:text-[#FCA59D]' : 'text-[#163024] dark:text-[#EDF5F0]'
                          }`}
                        >
                          الري القادم: {formatRelativeDays(diffDays, useEastern)}
                        </span>
                      </div>
                      <span className="text-xs text-[#4B6559] dark:text-[#A3BFB1] tabular-nums">
                        {formatEveryDays(calc.intervalDays || plant.baseWaterDays, useEastern)} تقريبًا
                      </span>
                    </div>
                  </div>
                </div>

                {/* Primary Quick Actions */}
                <div className="px-5 pb-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onWaterPlant(plant.id)}
                    className="flex-1 min-w-[140px] min-h-[46px] px-4 rounded-xl bg-[#259460] hover:bg-[#1D7A4F] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <Check className="w-4 h-4" aria-hidden="true" />
                    تم الري اليوم
                  </button>
                  <button
                    type="button"
                    onClick={() => onSnoozePlant(plant.id)}
                    className="min-h-[46px] px-4 rounded-xl bg-[#F4F1EA] hover:bg-[#EAE5DA] dark:bg-[#21362C] dark:hover:bg-[#2A4437] text-[#163024] dark:text-[#EDF5F0] text-sm font-semibold whitespace-nowrap transition-colors"
                  >
                    تأجيل {formatNum(24, useEastern)} ساعة
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : plant.id)}
                    aria-expanded={isExpanded}
                    aria-label={isExpanded ? `طي تفاصيل ${plant.nicknameAr}` : `عرض تفاصيل ${plant.nicknameAr}`}
                    className="min-h-[46px] min-w-[46px] px-3 rounded-xl border border-[#DCE5DC] dark:border-[#2B4639] text-[#4B6559] dark:text-[#A3BFB1] hover:text-[#163024] dark:hover:text-[#EDF5F0] flex items-center justify-center gap-1 text-xs font-semibold transition-colors"
                  >
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    التفاصيل
                  </button>
                </div>

                {/* Soil Dryness Quick Check */}
                <div className="px-5 py-3 bg-[#FBF9F4] dark:bg-[#13211B] border-t border-[#EDF1EC] dark:border-[#243B30] flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#163024] dark:text-[#EDF5F0]">فحص التربة الفعلي: هل التربة جافة؟</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSoilCheck(plant.id, true)}
                      className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors ${
                        plant.lastSoilDryCheck === true
                          ? 'bg-[#B93C31] text-white'
                          : 'bg-white dark:bg-[#1D3127] border border-[#DCE5DC] dark:border-[#2B4639] text-[#163024] dark:text-[#EDF5F0]'
                      }`}
                    >
                      نعم، جافة
                    </button>
                    <button
                      type="button"
                      onClick={() => onSoilCheck(plant.id, false)}
                      className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors ${
                        plant.lastSoilDryCheck === false
                          ? 'bg-[#196B78] text-white'
                          : 'bg-white dark:bg-[#1D3127] border border-[#DCE5DC] dark:border-[#2B4639] text-[#163024] dark:text-[#EDF5F0]'
                      }`}
                    >
                      لا، لا تزال رطبة
                    </button>
                  </div>
                </div>

                {/* Expanded Care Details & Timeline */}
                {isExpanded && (
                  <div className="p-5 border-t border-[#EDF1EC] dark:border-[#243B30] space-y-5 bg-white dark:bg-[#172720]">
                    {/* Best Watering Methods */}
                    <div className="rounded-2xl bg-[#E5F7EC]/75 dark:bg-[#1B3A2C]/65 p-4 space-y-2">
                      <h3 className="font-display font-bold text-sm text-[#163024] dark:text-[#EDF5F0] flex items-center gap-2">
                        <Droplets className="w-4 h-4 text-[#259460] dark:text-[#6EE7B0]" aria-hidden="true" />
                        أفضل طرق الري لهذه النبتة
                      </h3>
                      <p className="text-sm font-semibold text-[#1D7A4F] dark:text-[#7CEAB7]">
                        {methodMeta.titleAr} · {timingMeta.labelAr}
                      </p>
                      <p className="text-xs text-[#355A4A] dark:text-[#B4D1C2] leading-relaxed">{plant.wateringGuideAr}</p>
                      <p className="text-xs text-[#4B6559] dark:text-[#A3BFB1]">
                        أفضل نافذة: {timingMeta.windowAr} · سبب التعديل: {calc.reasonSummaryAr}
                      </p>
                    </div>

                    {/* Treatment steps if treating */}
                    {plant.treatmentStepsAr && plant.treatmentStepsAr.length > 0 && (
                      <div className="rounded-2xl bg-[#EFEAFA] dark:bg-[#262040] p-4 space-y-2">
                        <h3 className="font-display font-bold text-sm text-[#4A3C78] dark:text-[#D0C2FA]">خطوات العلاج والمتابعة</h3>
                        <ol className="text-xs text-[#4A3C78] dark:text-[#D8CEFC] space-y-1.5 list-decimal pr-5 leading-relaxed">
                          {plant.treatmentStepsAr.map((step, i) => (
                            <li key={i}>{step}</li>
                          ))}
                        </ol>
                      </div>
                    )}

                    {/* Status Selector */}
                    <div>
                      <label htmlFor={`status-${plant.id}`} className="block text-xs font-semibold text-[#163024] dark:text-[#EDF5F0] mb-1.5">
                        تحديث حالة النبتة (يُعيد حساب موعد الري تلقائيًا)
                      </label>
                      <select
                        id={`status-${plant.id}`}
                        value={plant.status}
                        onChange={(e) => onChangeStatus(plant.id, e.target.value as PlantStatus)}
                        className="w-full min-h-[44px] px-3 rounded-xl bg-[#FBF9F4] dark:bg-[#101D17] border border-[#DCE5DC] dark:border-[#2B4639] text-sm text-[#163024] dark:text-[#EDF5F0]"
                      >
                        {(Object.keys(STATUS_META) as PlantStatus[]).map((st) => (
                          <option key={st} value={st}>
                            {STATUS_META[st].labelAr} — {STATUS_META[st].shortDescAr}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Photo Timeline */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display font-bold text-sm text-[#163024] dark:text-[#EDF5F0] flex items-center gap-1.5">
                          <History className="w-4 h-4 text-[#259460] dark:text-[#6EE7B0]" aria-hidden="true" />
                          سجل الصور الزمني ({formatNum(plant.timeline.length, useEastern)})
                        </h3>
                        <button
                          type="button"
                          onClick={() => handleTriggerPhotoUpload(plant.id)}
                          disabled={photoBusyId === plant.id}
                          className="min-h-[38px] px-3 rounded-xl bg-[#E5F7EC] hover:bg-[#D2EBDC] dark:bg-[#1B3A2C] dark:hover:bg-[#234A38] text-[#1D7A4F] dark:text-[#7CEAB7] text-xs font-bold inline-flex items-center gap-1.5"
                        >
                          <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                          {photoBusyId === plant.id ? 'جارٍ الضغط...' : 'إضافة صورة متابعة'}
                        </button>
                      </div>

                      <div className="flex gap-3 overflow-x-auto pb-1 no-scrollbar">
                        {plant.timeline.map((photo) => (
                          <figure
                            key={photo.id}
                            className="w-36 shrink-0 rounded-2xl border border-[#E5ECE5] dark:border-[#2B4639] overflow-hidden bg-[#FBF9F4] dark:bg-[#101D17]"
                          >
                            <img
                              src={photo.thumbnailDataUrl || photo.imageDataUrl}
                              alt={photo.noteAr}
                              referrerPolicy="no-referrer"
                              className="w-full h-24 object-cover"
                            />
                            <figcaption className="p-2 text-[11px] text-[#4B6559] dark:text-[#A3BFB1] space-y-0.5">
                              <div className="font-semibold text-[#163024] dark:text-[#EDF5F0] tabular-nums">
                                {formatDateArabic(photo.takenAt, useEastern)}
                              </div>
                              <div className="line-clamp-2 leading-snug">{photo.noteAr}</div>
                            </figcaption>
                          </figure>
                        ))}
                      </div>
                    </div>

                    {/* Footer Delete */}
                    <div className="pt-3 border-t border-[#EDF1EC] dark:border-[#243B30] flex items-center justify-between text-xs text-[#4B6559] dark:text-[#A3BFB1]">
                      <span>آخر ري: {formatDateArabic(plant.lastWateredAt, useEastern)}</span>
                      <button
                        type="button"
                        onClick={() => onDeletePlant(plant.id)}
                        className="min-h-[38px] px-3 rounded-lg text-[#B93C31] dark:text-[#FCA59D] hover:bg-[#FDEAE6] dark:hover:bg-[#3A1B18] inline-flex items-center gap-1 font-semibold"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        حذف النبتة
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Add Plant Modal */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="إضافة نبتة جديدة إلى نباتاتي"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={handleCreatePlant}
            className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#172720] border border-[#DCE5DC] dark:border-[#263D32] p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-extrabold text-xl text-[#163024] dark:text-[#EDF5F0]">إضافة نبتة جديدة</h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="إغلاق نافذة الإضافة"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#163024] dark:text-[#EDF5F0] hover:bg-[#F4F1EA] dark:hover:bg-[#233B30]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label htmlFor="add-species" className="block text-sm font-semibold text-[#163024] dark:text-[#EDF5F0] mb-1">
                اختر نوع النبتة
              </label>
              <select
                id="add-species"
                value={selectedSpeciesId}
                onChange={(e) => setSelectedSpeciesId(e.target.value)}
                className="w-full min-h-[46px] px-3 rounded-xl bg-[#FBF9F4] dark:bg-[#101D17] border border-[#DCE5DC] dark:border-[#2B4639] text-sm text-[#163024] dark:text-[#EDF5F0]"
              >
                {PLANTS_CATALOG.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.nameAr} — {WATERING_METHOD_LABELS[sp.preferredMethod].titleAr}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="add-nickname" className="block text-sm font-semibold text-[#163024] dark:text-[#EDF5F0] mb-1">
                اسم مميز لنبتتك (اختياري)
              </label>
              <input
                id="add-nickname"
                type="text"
                value={newNickname}
                onChange={(e) => setNewNickname(e.target.value)}
                placeholder="مثال: ريحان الشرفة الشرقية"
                className="w-full min-h-[46px] px-3 rounded-xl bg-[#FBF9F4] dark:bg-[#101D17] border border-[#DCE5DC] dark:border-[#2B4639] text-sm text-[#163024] dark:text-[#EDF5F0] placeholder:text-[#6B8579] dark:placeholder:text-[#6D8B7D]"
              />
            </div>

            <div>
              <label htmlFor="add-location" className="block text-sm font-semibold text-[#163024] dark:text-[#EDF5F0] mb-1">
                المكان داخل البيت أو الشرفة
              </label>
              <select
                id="add-location"
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value as LocationZone)}
                className="w-full min-h-[46px] px-3 rounded-xl bg-[#FBF9F4] dark:bg-[#101D17] border border-[#DCE5DC] dark:border-[#2B4639] text-sm text-[#163024] dark:text-[#EDF5F0]"
              >
                {(Object.keys(LOCATION_LABELS) as LocationZone[]).map((loc) => (
                  <option key={loc} value={loc}>
                    {LOCATION_LABELS[loc]}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                aria-pressed={newHasAC}
                onClick={() => setNewHasAC((v) => !v)}
                className={`min-h-[44px] rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 ${
                  newHasAC
                    ? 'bg-[#DDF3F6] dark:bg-[#143038] border-[#196B78] dark:border-[#4AA8B8] text-[#196B78] dark:text-[#7DD3E0]'
                    : 'bg-[#FBF9F4] dark:bg-[#101D17] border-[#DCE5DC] dark:border-[#2B4639] text-[#4B6559] dark:text-[#A3BFB1]'
                }`}
              >
                <Wind className="w-4 h-4" />
                قرب تكييف
              </button>
              <button
                type="button"
                aria-pressed={newHasSun}
                onClick={() => setNewHasSun((v) => !v)}
                className={`min-h-[44px] rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 ${
                  newHasSun
                    ? 'bg-[#FFF3C4] dark:bg-[#3A2E11] border-[#C99100] dark:border-[#B6891B] text-[#926000] dark:text-[#FCD34D]'
                    : 'bg-[#FBF9F4] dark:bg-[#101D17] border-[#DCE5DC] dark:border-[#2B4639] text-[#4B6559] dark:text-[#A3BFB1]'
                }`}
              >
                <Sun className="w-4 h-4" />
                شمس مباشرة
              </button>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#259460] hover:bg-[#1D7A4F] text-white font-bold text-sm transition-colors"
            >
              حفظ في نباتاتي
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
