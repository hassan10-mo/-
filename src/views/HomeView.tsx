import {
  Camera,
  Stethoscope,
  Sprout,
  Sun,
  Droplets,
  Clock,
  ChevronLeft,
  Compass,
  Check,
  MapPin,
  WifiOff,
  Flame,
} from 'lucide-react';
import type { AppSettings, AppTab, ClimateProfile, MyPlantRecord } from '../types';
import { buildWateringDigest, getDaysUntilDue, getOptimalTimingRecommendation } from '../engines/wateringEngine';
import { formatNum, formatPercent, formatRelativeDays, formatTemp, formatTimeArabic } from '../utils/numerals';
import { StatusBadge } from '../components/StatusBadge';
import { PlantVisual } from '../components/PlantVisual';

interface HomeViewProps {
  settings: AppSettings;
  climate: ClimateProfile;
  plants: MyPlantRecord[];
  pendingCount: number;
  isOnline: boolean;
  onNavigate: (tab: AppTab) => void;
  onOpenScanner: (mode: 'identify' | 'diagnose') => void;
  onQuickWater: (plantId: string) => void;
  onQuickSnooze: (plantId: string) => void;
}

export function HomeView({
  settings,
  climate,
  plants,
  pendingCount,
  isOnline,
  onNavigate,
  onOpenScanner,
  onQuickWater,
  onQuickSnooze,
}: HomeViewProps) {
  const effectiveTemp =
    typeof settings.customTempC === 'number' && !Number.isNaN(settings.customTempC)
      ? settings.customTempC
      : climate.avgTempC;

  const digest = buildWateringDigest(plants);
  const dueNow = [...digest.overdue, ...digest.dueToday];
  const treatingCount = plants.filter((p) => p.status === 'treating').length;
  const stableCount = plants.filter((p) => p.status !== 'treating' && getDaysUntilDue(p) > 0).length;
  const timingTip = getOptimalTimingRecommendation(effectiveTemp >= 30 ? 'early_morning' : 'sunset', effectiveTemp);
  const useEastern = settings.useEasternNumerals;

  return (
    <div className="space-y-6 pb-8 animate-rise">
      {/* Greeting + Weather Split Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Welcome + Climate Impact Card */}
        <div className="lg:col-span-7 bg-gradient-to-br from-white via-[#F9FCF9] to-[#FFF9E8] dark:from-[#172720] dark:via-[#172821] dark:to-[#1E2A1F] rounded-3xl border border-[#DCE5DC] dark:border-[#263D32] p-6 sm:p-7 flex flex-col justify-between gap-5 shadow-xs transition-colors">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#4B6559] dark:text-[#A3BFB1]">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#259460] dark:text-[#6EE7B0]" aria-hidden="true" />
                {climate.cityAr}، {climate.countryAr}
              </span>
              <span aria-hidden="true">·</span>
              <span>رطوبة {formatPercent(climate.humidityPct, useEastern)}</span>
              {!isOnline && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-[#926000] dark:text-[#FCD34D] font-semibold">
                    <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                    يعمل دون إنترنت
                  </span>
                </>
              )}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#163024] dark:text-[#EDF5F0] leading-tight">
              أهلًا {settings.userNameAr}، يومك أخضر ومشرق
            </h1>
            <p className="text-sm text-[#4B6559] dark:text-[#A3BFB1] leading-relaxed">
              {climate.climateNoteAr}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-[#E6EFE7] dark:border-[#263D32]">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#FFF3C4] dark:bg-[#3A2E11] text-[#B87B00] dark:text-[#FCD34D] flex items-center justify-center shrink-0">
                <Sun className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs text-[#4B6559] dark:text-[#A3BFB1]">حرارة اليوم</p>
                <p className="font-display font-bold text-lg text-[#163024] dark:text-[#EDF5F0] tabular-nums">
                  {formatTemp(effectiveTemp, useEastern)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#DDF3F6] dark:bg-[#143038] text-[#196B78] dark:text-[#7DD3E0] flex items-center justify-center shrink-0">
                <Droplets className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs text-[#4B6559] dark:text-[#A3BFB1]">أثره على الري</p>
                <p className="font-display font-bold text-sm text-[#163024] dark:text-[#EDF5F0]">
                  {effectiveTemp >= 30 ? 'ري أسرع بـ ٢٠٪' : effectiveTemp <= 15 ? 'فاصل أطول' : 'جدول متوازن'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#E5F7EC] dark:bg-[#1B3A2C] text-[#259460] dark:text-[#6EE7B0] flex items-center justify-center shrink-0">
                {timingTip.avoidsPeakHeat ? (
                  <Flame className="w-5 h-5 text-[#B93C31] dark:text-[#FCA59D]" aria-hidden="true" />
                ) : (
                  <Clock className="w-5 h-5" aria-hidden="true" />
                )}
              </div>
              <div>
                <p className="text-xs text-[#4B6559] dark:text-[#A3BFB1]">أفضل توقيت</p>
                <p className="font-display font-bold text-sm text-[#163024] dark:text-[#EDF5F0]">{timingTip.labelAr}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Hero Photo Card */}
        <div className="lg:col-span-5 relative rounded-3xl overflow-hidden border border-[#DCE5DC] dark:border-[#263D32] min-h-[220px] shadow-xs">
          <img
            src="/src/assets/images/hero_sunny_garden_1798790174544.jpg"
            alt="ركن نباتات منزلية صحية تحت أشعة الصباح"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#10261C]/82 via-[#10261C]/20 to-transparent" />
          <div className="absolute bottom-0 right-0 left-0 p-5 text-white flex items-end justify-between gap-3">
            <div>
              <p className="text-xs text-white/85">توقيت التذكير المجمّع</p>
              <p className="font-display text-lg font-bold tabular-nums">
                {formatTimeArabic(settings.digestTime, useEastern)}
              </p>
            </div>
            {pendingCount > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('scan')}
                className="px-3 py-2 rounded-xl bg-white/95 text-[#163024] text-xs font-bold whitespace-nowrap shadow-xs"
              >
                {formatNum(pendingCount, useEastern)} صورة بالانتظار
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Prominent Standalone "نباتاتي" Button + Dual Camera Center CTA */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Standalone My Garden Prominent Card/Button */}
        <button
          type="button"
          onClick={() => onNavigate('garden')}
          className="lg:col-span-5 text-right bg-gradient-to-br from-[#E5F7EC] to-[#D8F2E4] hover:from-[#DAF2E3] hover:to-[#CCEBD9] dark:from-[#183326] dark:to-[#1B3A2C] dark:hover:from-[#1E3F2F] dark:hover:to-[#224736] border border-[#BDE2CB] dark:border-[#2C5641] rounded-3xl p-6 transition-all hover:-translate-y-0.5 flex flex-col justify-between gap-4 min-h-[176px] group shadow-xs"
        >
          <div className="flex items-start justify-between gap-3 w-full">
            <div className="w-12 h-12 rounded-2xl bg-[#259460] text-white flex items-center justify-center shrink-0 shadow-xs">
              <Sprout className="w-6 h-6" aria-hidden="true" />
            </div>
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#1D7A4F] dark:text-[#7CEAB7] group-hover:-translate-x-1 transition-transform">
              افتح الحديقة
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>

          <div>
            <h2 className="font-display text-2xl font-extrabold text-[#163024] dark:text-[#EDF5F0]">نباتاتي</h2>
            <p className="text-sm text-[#355A4A] dark:text-[#B4D1C2] mt-1">
              {formatNum(plants.length, useEastern)} {plants.length >= 3 && plants.length <= 10 ? 'نباتات' : 'نبتة'} محفوظة · {formatNum(dueNow.length, useEastern)} تحتاج عناية اليوم · {formatNum(stableCount, useEastern)} مستقرة · {formatNum(treatingCount, useEastern)} قيد العلاج
            </p>
          </div>
        </button>

        {/* Central Dual Camera Actions */}
        <div className="lg:col-span-7 bg-white dark:bg-[#172720] rounded-3xl border border-[#DCE5DC] dark:border-[#263D32] p-6 flex flex-col justify-between gap-4 shadow-xs transition-colors">
          <div>
            <h2 className="font-display text-xl font-bold text-[#163024] dark:text-[#EDF5F0]">المسح الفوري بالكاميرا</h2>
            <p className="text-sm text-[#4B6559] dark:text-[#A3BFB1] mt-0.5">
              ضغط تلقائي خفيف للصورة مع حفظ معلّق عند انقطاع الإنترنت.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onOpenScanner('identify')}
              className="min-h-[68px] px-5 py-4 rounded-2xl bg-[#259460] hover:bg-[#1D7A4F] text-white font-display font-bold text-base flex items-center justify-center gap-3 transition-all hover:-translate-y-0.5 active:scale-[0.99] shadow-xs"
            >
              <Camera className="w-5 h-5 shrink-0" aria-hidden="true" />
              تعرّف على نبتة
            </button>
            <button
              type="button"
              onClick={() => onOpenScanner('diagnose')}
              className="min-h-[68px] px-5 py-4 rounded-2xl bg-[#FFF3C4] hover:bg-[#FDEBA8] dark:bg-[#3A2E11] dark:hover:bg-[#493A16] border border-[#F0D680] dark:border-[#634F1B] text-[#6B4700] dark:text-[#FDE68A] font-display font-bold text-base flex items-center justify-center gap-3 transition-all hover:-translate-y-0.5 active:scale-[0.99]"
            >
              <Stethoscope className="w-5 h-5 shrink-0" aria-hidden="true" />
              افحص مشكلة النبتة
            </button>
          </div>
        </div>
      </section>

      {/* Daily Digest Preview */}
      <section className="bg-white dark:bg-[#172720] rounded-3xl border border-[#DCE5DC] dark:border-[#263D32] p-6 space-y-4 shadow-xs transition-colors">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#163024] dark:text-[#EDF5F0]">ملخص الري اليوم</h2>
            <p className="text-xs text-[#4B6559] dark:text-[#A3BFB1] mt-0.5">
              تنبيهات محلية مجمّعة تعمل دون إنترنت مع احترام أوقات ذروة الحرارة
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('garden')}
            className="text-sm font-semibold text-[#259460] dark:text-[#6EE7B0] hover:underline whitespace-nowrap min-h-[40px]"
          >
            عرض الكل ({formatNum(plants.length, useEastern)})
          </button>
        </div>

        {dueNow.length === 0 ? (
          <div className="rounded-2xl bg-[#E5F7EC]/80 dark:bg-[#1B3A2C]/65 p-5 text-center">
            <p className="font-display font-bold text-[#1D7A4F] dark:text-[#7CEAB7]">كل نباتاتك مرتوية وسعيدة اليوم</p>
            <p className="text-xs text-[#4B6559] dark:text-[#A3BFB1] mt-1">
              {digest.upcomingSoon.length > 0
                ? `الرية القادمة خلال يومين لعدد ${formatNum(digest.upcomingSoon.length, useEastern)} نبتة.`
                : 'لا توجد ريات مستحقة قبل الأيام القادمة.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#EDF1EC] dark:divide-[#243B30]">
            {dueNow.map((plant) => {
              const diff = getDaysUntilDue(plant);
              return (
                <div
                  key={plant.id}
                  className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-14 h-14 rounded-2xl overflow-hidden shrink-0 border border-[#E4EAE0] dark:border-[#2B4639]">
                      <PlantVisual
                        imageUrl={plant.imageUrl}
                        illustrationKey={plant.illustrationKey}
                        accentHex={plant.accentHex}
                        alt={plant.nicknameAr}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-display font-bold text-base text-[#163024] dark:text-[#EDF5F0] truncate">
                          {plant.nicknameAr}
                        </h3>
                        <StatusBadge status={plant.status} />
                      </div>
                      <p className="text-xs text-[#4B6559] dark:text-[#A3BFB1] mt-0.5 truncate">
                        {plant.locationLabelAr} · {formatRelativeDays(diff, useEastern)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onQuickWater(plant.id)}
                      className="min-h-[44px] px-4 rounded-xl bg-[#259460] hover:bg-[#1D7A4F] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                    >
                      <Check className="w-4 h-4" aria-hidden="true" />
                      تم الري اليوم
                    </button>
                    <button
                      type="button"
                      onClick={() => onQuickSnooze(plant.id)}
                      className="min-h-[44px] px-3.5 rounded-xl bg-[#F4F1EA] hover:bg-[#EAE5DA] dark:bg-[#21362C] dark:hover:bg-[#2A4437] text-[#163024] dark:text-[#EDF5F0] text-xs font-semibold whitespace-nowrap transition-colors"
                    >
                      تأجيل {formatNum(24, useEastern)} ساعة
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Quick Explore Strip */}
      <button
        type="button"
        onClick={() => onNavigate('explore')}
        className="w-full text-right bg-gradient-to-l from-[#F6F2E8] to-[#FFF6DB] hover:from-[#EFE9DA] hover:to-[#FDEFC7] dark:from-[#1A2B23] dark:to-[#232A1F] dark:hover:from-[#20342A] dark:hover:to-[#2A3325] border border-[#EAE2CF] dark:border-[#2C4035] rounded-3xl p-5 flex items-center justify-between gap-4 transition-all hover:-translate-y-0.5"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-white dark:bg-[#15241D] text-[#259460] dark:text-[#6EE7B0] flex items-center justify-center shrink-0 shadow-xs">
            <Compass className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-display font-bold text-base text-[#163024] dark:text-[#EDF5F0]">
              استكشف نباتات تناسب {climate.countryAr}
            </h3>
            <p className="text-xs text-[#4B6559] dark:text-[#A3BFB1]">
              نباتات تتحمل الحر · الظل الداخلي المكيّف · آمنة للأطفال والحيوانات · عطرية وصالحة للأكل
            </p>
          </div>
        </div>
        <ChevronLeft className="w-5 h-5 text-[#4B6559] dark:text-[#A3BFB1] shrink-0" aria-hidden="true" />
      </button>
    </div>
  );
}
