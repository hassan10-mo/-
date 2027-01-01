import { FormEvent, useMemo, useState } from 'react';
import {
  Search,
  Plus,
  X,
  ShieldCheck,
  Droplets,
  Sun,
  Wind,
  Globe,
  ExternalLink,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import type { AppSettings, ClimateProfile, PlantSpecies, WebPlantSearchResult } from '../types';
import { PLANTS_CATALOG } from '../data/plantsCatalog';
import { WATERING_METHOD_LABELS } from '../engines/wateringEngine';
import { matchesArabicQuery } from '../utils/arabicSearch';
import { formatNum } from '../utils/numerals';
import { PlantVisual } from '../components/PlantVisual';
import { SafetyDisclaimer } from '../components/SafetyDisclaimer';

type ExploreFilter = 'all' | 'country_match' | 'hot' | 'ac_shade' | 'safe' | 'edible_aromatic';

interface ExploreViewProps {
  settings: AppSettings;
  climate: ClimateProfile;
  onQuickAdd: (species: PlantSpecies) => void;
}

function webResultToSpecies(web: WebPlantSearchResult, climate: ClimateProfile): PlantSpecies {
  return {
    id: `web-${Date.now()}`,
    nameAr: web.nameAr,
    scientificName: web.scientificName,
    category: 'flowering',
    baseWaterDays: web.baseWaterDays,
    preferredMethod: web.preferredMethod,
    preferredTiming: web.preferredTiming,
    wateringGuideAr: web.wateringGuideAr,
    lightNeedsAr: web.lightNeedsAr,
    heatTolerance: web.heatTolerance,
    acTolerance: web.acTolerance,
    toxicity: web.toxicity,
    edibility: web.edibility,
    edibilityNoteAr: web.edibilityNoteAr,
    suitableClimateZones: [climate.climateZone],
    summaryAr: web.summaryAr,
    commonIssuesAr: web.commonIssuesAr,
    illustrationKey: 'monstera',
    accentHex: '#259460',
  };
}

export function ExploreView({ settings, climate, onQuickAdd }: ExploreViewProps) {
  const [filter, setFilter] = useState<ExploreFilter>('country_match');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<PlantSpecies | null>(null);
  const [addedMsg, setAddedMsg] = useState('');
  const [webLoading, setWebLoading] = useState(false);
  const [webError, setWebError] = useState('');
  const [webResult, setWebResult] = useState<WebPlantSearchResult | null>(null);
  const useEastern = settings.useEasternNumerals;

  const filtered = useMemo(() => {
    const q = query.trim();
    return PLANTS_CATALOG.filter((sp) => {
      if (q) {
        const hit = matchesArabicQuery(q, [
          sp.nameAr,
          sp.scientificName,
          sp.summaryAr,
          ...(sp.aliasesAr ?? []),
        ]);
        if (!hit) return false;
      }

      if (filter === 'country_match') {
        return sp.suitableClimateZones.includes(climate.climateZone);
      }
      if (filter === 'hot') {
        return sp.heatTolerance === 'high';
      }
      if (filter === 'ac_shade') {
        return sp.acTolerance === 'high';
      }
      if (filter === 'safe') {
        return (
          sp.toxicity.humans === 'safe' &&
          sp.toxicity.cats === 'safe' &&
          sp.toxicity.dogs === 'safe'
        );
      }
      if (filter === 'edible_aromatic') {
        return sp.edibility === 'edible' || sp.category === 'herb';
      }
      return true;
    });
  }, [filter, query, climate.climateZone]);

  const handleAdd = (species: PlantSpecies) => {
    onQuickAdd(species);
    setAddedMsg(`تمت إضافة «${species.nameAr}» إلى نباتاتك.`);
    window.setTimeout(() => setAddedMsg(''), 3000);
    setSelected(null);
  };

  const handleWebSearch = async (rawQuery?: string) => {
    const trimmed = (rawQuery ?? query).trim();
    if (trimmed.length < 2) {
      setWebError('اكتب اسم النبتة (حرفين على الأقل) للبحث في صفحات الويب.');
      return;
    }

    setWebLoading(true);
    setWebError('');
    setWebResult(null);

    try {
      const response = await fetch('/api/search-plant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: trimmed,
          country: climate.countryAr,
          city: climate.cityAr,
          tempC: settings.customTempC ?? climate.avgTempC,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setWebError(data?.error || 'تعذر البحث في صفحات الويب حاليًا. حاول مجددًا.');
        return;
      }

      setWebResult(data as WebPlantSearchResult);
    } catch {
      setWebError('تعذر الاتصال بالإنترنت لجلب معلومات النبتة من الويب. يمكنك تصفح الدليل المحلي أو المحاولة عند عودة الاتصال.');
    } finally {
      setWebLoading(false);
    }
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (query.trim().length >= 2 && filtered.length === 0) {
      void handleWebSearch(query);
    }
  };

  const handleAddWebResult = () => {
    if (!webResult) return;
    handleAdd(webResultToSpecies(webResult, climate));
  };

  const toleranceAr = (level: 'high' | 'medium' | 'low') =>
    level === 'high' ? 'مرتفع' : level === 'medium' ? 'متوسط' : 'منخفض';

  return (
    <div className="space-y-5 pb-8 animate-rise">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#163024] dark:text-[#EDF5F0]">
            استكشف حسب بلدك ({climate.countryAr})
          </h1>
          <p className="text-sm text-[#4B6559] dark:text-[#A3BFB1] mt-0.5">
            دليل نباتات يعمل دون إنترنت ومصفّى ليناسب مناخ {climate.cityAr}، مع إمكانية البحث المباشر في صفحات الويب
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search
              className="w-4 h-4 text-[#4B6559] dark:text-[#A3BFB1] absolute right-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (webError) setWebError('');
              }}
              placeholder="ابحث باسم النبتة (مثل: قرنفل، ورد بلدي)..."
              aria-label="ابحث في دليل النباتات"
              className="w-full min-h-[44px] pr-10 pl-3 rounded-xl bg-white dark:bg-[#172720] border border-[#DCE5DC] dark:border-[#263D32] text-sm text-[#163024] dark:text-[#EDF5F0] placeholder:text-[#6B8579] dark:placeholder:text-[#6D8B7D]"
            />
          </div>
          <button
            type="button"
            onClick={() => void handleWebSearch()}
            disabled={webLoading || query.trim().length < 2}
            className="min-h-[44px] px-3.5 rounded-xl bg-[#1D6D7A] hover:bg-[#15545E] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            title="ابحث عن هذه النبتة في صفحات الويب"
          >
            {webLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Globe className="w-4 h-4" aria-hidden="true" />
            )}
            بحث الويب
          </button>
        </form>
      </div>

      {addedMsg && (
        <div role="status" className="rounded-xl bg-[#E5F7EC] dark:bg-[#1B3A2C] text-[#1D7A4F] dark:text-[#7CEAB7] px-4 py-3 text-sm font-semibold">
          {addedMsg}
        </div>
      )}

      {/* Interactive Filter Controls */}
      <div className="flex items-center gap-1.5 p-1.5 bg-[#F1EFE7] dark:bg-[#13211B] border border-transparent dark:border-[#243B30] rounded-2xl overflow-x-auto no-scrollbar">
        {(
          [
            { id: 'country_match', label: `مناسبة لـ ${climate.countryAr}` },
            { id: 'hot', label: 'تتحمل الجو الحار' },
            { id: 'ac_shade', label: 'الظل الداخلي المكيّف' },
            { id: 'safe', label: 'آمنة للأطفال والحيوانات' },
            { id: 'edible_aromatic', label: 'عطرية وصالحة للأكل' },
            { id: 'all', label: 'الكل' },
          ] as const
        ).map((item) => {
          const active = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-white dark:bg-[#233B30] text-[#163024] dark:text-[#EDF5F0] shadow-xs'
                  : 'text-[#4B6559] dark:text-[#9BB5A8] hover:text-[#163024] dark:hover:text-[#EDF5F0]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Web Search Status / Grounded Result Card */}
      {webLoading && (
        <div
          role="status"
          className="rounded-3xl bg-[#E8F6F8] dark:bg-[#132E34] border border-[#C6E5EA] dark:border-[#214B55] p-5 flex items-center gap-3 text-sm font-semibold text-[#15545E] dark:text-[#8BE0EE]"
        >
          <Loader2 className="w-5 h-5 animate-spin shrink-0" aria-hidden="true" />
          <span>جارٍ البحث في صفحات الويب عن معلومات العناية لـ «{query.trim()}» وملاءمتها لمناخ {climate.cityAr}...</span>
        </div>
      )}

      {webError && !webLoading && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FFF0EC] dark:bg-[#3A1E1B] border border-[#F5CEC4] dark:border-[#6B332C] p-4 flex items-start gap-3 text-sm text-[#9E3C31] dark:text-[#F9A89B]"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-2 flex-1">
            <p className="font-semibold">{webError}</p>
            {query.trim().length >= 2 && (
              <div className="flex flex-wrap gap-2 pt-0.5">
                <a
                  href={`https://www.google.com/search?q=${encodeURIComponent(`طريقة العناية بنبتة ${query.trim()} ${climate.countryAr}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/80 hover:bg-white dark:bg-[#2A1412] text-[#7D2B22] dark:text-[#FFC0B5] text-xs font-bold transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  فتح نتائج البحث في المتصفح
                </a>
                <a
                  href={`https://ar.wikipedia.org/w/index.php?search=${encodeURIComponent(query.trim())}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/80 hover:bg-white dark:bg-[#2A1412] text-[#7D2B22] dark:text-[#FFC0B5] text-xs font-bold transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  ويكيبيديا العربية
                </a>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setWebError('')}
            aria-label="إغلاق رسالة الخطأ"
            className="min-h-[32px] min-w-[32px] rounded-lg flex items-center justify-center hover:bg-black/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {webResult && !webLoading && (
        <section
          aria-label="نتائج البحث من صفحات الويب"
          className="rounded-3xl bg-white dark:bg-[#172720] border-2 border-[#BCE0E5] dark:border-[#285963] p-5 sm:p-6 space-y-4 shadow-sm"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#196B78] dark:text-[#7DD3E0]">
                <Globe className="w-4 h-4" aria-hidden="true" />
                <span>معلومات مستمدة من صفحات الويب</span>
              </div>
              <h2 className="font-display text-2xl font-extrabold text-[#163024] dark:text-[#EDF5F0]">
                {webResult.nameAr}
              </h2>
              <p className="text-xs text-[#4B6559] dark:text-[#A3BFB1]" dir="ltr">
                {webResult.scientificName}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAddWebResult}
                className="min-h-[44px] px-4 rounded-xl bg-[#259460] hover:bg-[#1D7A4F] text-white text-sm font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                أضف لنباتاتي
              </button>
              <button
                type="button"
                onClick={() => setWebResult(null)}
                aria-label="إغلاق نتيجة بحث الويب"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-[#F4F1EA] dark:bg-[#21362C] text-[#163024] dark:text-[#EDF5F0] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {webResult.careDetailsAr && (
            <p className="text-sm text-[#2F4D3F] dark:text-[#CDE3D7] leading-relaxed whitespace-pre-line">
              {webResult.careDetailsAr}
            </p>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
            <div className="rounded-2xl bg-[#E5F7EC] dark:bg-[#1B3A2C] p-3">
              <Droplets className="w-4 h-4 mx-auto text-[#259460] dark:text-[#6EE7B0] mb-1" aria-hidden="true" />
              <p className="text-[11px] text-[#4B6559] dark:text-[#A3BFB1]">الري التقديري</p>
              <p className="text-xs font-bold text-[#163024] dark:text-[#EDF5F0]">
                كل {formatNum(webResult.baseWaterDays, useEastern)} أيام
              </p>
            </div>
            <div className="rounded-2xl bg-[#FFF3C4] dark:bg-[#3A2E11] p-3">
              <Sun className="w-4 h-4 mx-auto text-[#B87B00] dark:text-[#FCD34D] mb-1" aria-hidden="true" />
              <p className="text-[11px] text-[#4B6559] dark:text-[#A3BFB1]">تحمّل الحر</p>
              <p className="text-xs font-bold text-[#163024] dark:text-[#EDF5F0]">{toleranceAr(webResult.heatTolerance)}</p>
            </div>
            <div className="rounded-2xl bg-[#DDF3F6] dark:bg-[#143038] p-3">
              <Wind className="w-4 h-4 mx-auto text-[#196B78] dark:text-[#7DD3E0] mb-1" aria-hidden="true" />
              <p className="text-[11px] text-[#4B6559] dark:text-[#A3BFB1]">تحمّل التكييف</p>
              <p className="text-xs font-bold text-[#163024] dark:text-[#EDF5F0]">{toleranceAr(webResult.acTolerance)}</p>
            </div>
            <div className="rounded-2xl bg-[#F4F1EA] dark:bg-[#21362C] p-3">
              <ShieldCheck className="w-4 h-4 mx-auto text-[#259460] dark:text-[#6EE7B0] mb-1" aria-hidden="true" />
              <p className="text-[11px] text-[#4B6559] dark:text-[#A3BFB1]">صلاحية الأكل</p>
              <p className="text-xs font-bold text-[#163024] dark:text-[#EDF5F0]">
                {webResult.edibility === 'edible'
                  ? 'صالحة للأكل'
                  : webResult.edibility === 'not_edible'
                    ? 'للزينة فقط'
                    : 'غير مؤكدة'}
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#FBF9F4] dark:bg-[#101D17] p-4 space-y-1.5 text-xs leading-relaxed">
            <p className="text-[#4B6559] dark:text-[#A3BFB1]">
              <strong className="text-[#163024] dark:text-[#EDF5F0]">الملاءمة لـ {climate.cityAr}:</strong>{' '}
              {webResult.countrySuitabilityAr}
            </p>
            <p className="text-[#4B6559] dark:text-[#A3BFB1]">
              <strong className="text-[#163024] dark:text-[#EDF5F0]">
                الري ({WATERING_METHOD_LABELS[webResult.preferredMethod].titleAr}):
              </strong>{' '}
              {webResult.wateringGuideAr}
            </p>
            <p className="text-[#4B6559] dark:text-[#A3BFB1]">
              <strong className="text-[#163024] dark:text-[#EDF5F0]">الإضاءة:</strong> {webResult.lightNeedsAr}
            </p>
            <p className="text-[#4B6559] dark:text-[#A3BFB1]">
              <strong className="text-[#163024] dark:text-[#EDF5F0]">السمّية:</strong> {webResult.toxicity.noteAr}
            </p>
          </div>

          {webResult.sources.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#163024] dark:text-[#EDF5F0]">المصادر من صفحات الويب:</p>
              <div className="flex flex-wrap gap-2">
                {webResult.sources.map((src) => (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#EAF6F8] hover:bg-[#D8EEF2] dark:bg-[#132E34] dark:hover:bg-[#1A3F47] text-[#15545E] dark:text-[#8BE0EE] text-xs font-semibold transition-colors max-w-full"
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate max-w-[240px]">{src.title}</span>
                  </a>
                ))}
              </div>
            </div>
          )}

          <SafetyDisclaimer compact />
        </section>
      )}

      {/* Results Grid */}
      {filtered.length === 0 ? (
        !webLoading && !webResult ? (
        <div className="rounded-3xl bg-white dark:bg-[#172720] border border-[#DCE5DC] dark:border-[#263D32] p-8 text-center space-y-4">
          <Globe className="w-10 h-10 mx-auto text-[#1D6D7A] dark:text-[#7DD3E0]" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-[#163024] dark:text-[#EDF5F0]">
              لم نجد «{query.trim()}» داخل الدليل المحلي
            </h2>
            <p className="text-sm text-[#4B6559] dark:text-[#A3BFB1] max-w-md mx-auto">
              يمكنك البحث مباشرة في صفحات الويب لجلب معلومات العناية بها ومدى ملاءمتها لمناخ {climate.cityAr}، ثم إضافتها إلى «نباتاتي».
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleWebSearch()}
              disabled={webLoading}
              className="min-h-[46px] px-5 rounded-xl bg-[#1D6D7A] hover:bg-[#15545E] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center gap-2 transition-colors"
            >
              {webLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Globe className="w-4 h-4" aria-hidden="true" />
              )}
              ابحث عن «{query.trim()}» في الويب
            </button>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFilter('all');
              }}
              className="min-h-[46px] px-4 rounded-xl bg-[#F4F1EA] hover:bg-[#EAE5DA] dark:bg-[#21362C] dark:hover:bg-[#2A4437] text-[#163024] dark:text-[#EDF5F0] text-sm font-semibold transition-colors"
            >
              عرض كل النباتات
            </button>
          </div>
        </div>
        ) : null
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((sp) => {
            const allSafe =
              sp.toxicity.humans === 'safe' &&
              sp.toxicity.cats === 'safe' &&
              sp.toxicity.dogs === 'safe';
            return (
              <article
                key={sp.id}
                className="bg-white dark:bg-[#172720] rounded-3xl border border-[#DCE5DC] dark:border-[#263D32] overflow-hidden flex flex-col justify-between shadow-xs transition-all hover:-translate-y-0.5"
              >
                <div>
                  <div className="h-44 w-full overflow-hidden border-b border-[#EDF1EC] dark:border-[#243B30]">
                    <PlantVisual
                      imageUrl={sp.imageUrl}
                      illustrationKey={sp.illustrationKey}
                      accentHex={sp.accentHex}
                      alt={sp.nameAr}
                    />
                  </div>
                  <div className="p-5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-display font-bold text-lg text-[#163024] dark:text-[#EDF5F0] leading-snug">
                        {sp.nameAr}
                      </h2>
                      {allSafe && (
                        <ShieldCheck
                          className="w-5 h-5 text-[#259460] dark:text-[#6EE7B0] shrink-0"
                          aria-label="آمنة للأطفال والحيوانات الأليفة"
                        />
                      )}
                    </div>
                    <p className="text-xs text-[#4B6559] dark:text-[#A3BFB1]" dir="ltr">
                      {sp.scientificName}
                    </p>
                    <p className="text-xs text-[#4B6559] dark:text-[#A3BFB1] leading-relaxed line-clamp-2">
                      {sp.summaryAr}
                    </p>
                    <div className="text-xs text-[#355A4A] dark:text-[#B4D1C2] pt-1 flex flex-wrap gap-x-2 gap-y-1">
                      <span>ري كل {formatNum(sp.baseWaterDays, useEastern)} أيام</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {sp.heatTolerance === 'high'
                          ? 'تتحمل الحر'
                          : sp.acTolerance === 'high'
                            ? 'تناسب التكييف'
                            : sp.lightNeedsAr}
                      </span>
                      {sp.edibility === 'edible' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#1D7A4F] dark:text-[#7CEAB7]">صالحة للأكل</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleAdd(sp)}
                    className="flex-1 min-h-[44px] rounded-xl bg-[#259460] hover:bg-[#1D7A4F] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    أضف لنباتاتي
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelected(sp)}
                    className="min-h-[44px] px-4 rounded-xl bg-[#F4F1EA] hover:bg-[#EAE5DA] dark:bg-[#21362C] dark:hover:bg-[#2A4437] text-[#163024] dark:text-[#EDF5F0] text-sm font-semibold transition-colors"
                  >
                    التفاصيل
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Helpful secondary prompt to pull extra info from the web even when local cards match */}
      {filtered.length > 0 && query.trim().length >= 2 && !webResult && !webLoading && (
        <div className="rounded-2xl bg-[#F4F8F6] dark:bg-[#14231C] border border-[#DCE5DC] dark:border-[#263D32] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-[#4B6559] dark:text-[#A3BFB1]">
            تريد تفاصيل إضافية عن «{query.trim()}» من صفحات الويب؟
          </p>
          <button
            type="button"
            onClick={() => void handleWebSearch()}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#1D6D7A] hover:bg-[#15545E] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
          >
            <Globe className="w-3.5 h-3.5" aria-hidden="true" />
            ابحث في صفحات الويب
          </button>
        </div>
      )}

      {/* Species Detail Modal */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`بطاقة العناية لـ ${selected.nameAr}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#172720] border border-[#DCE5DC] dark:border-[#263D32] shadow-xl">
            <div className="relative h-52 w-full">
              <PlantVisual
                imageUrl={selected.imageUrl}
                illustrationKey={selected.illustrationKey}
                accentHex={selected.accentHex}
                alt={selected.nameAr}
              />
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="إغلاق التفاصيل"
                className="absolute top-3 left-3 min-h-[44px] min-w-[44px] rounded-full bg-white/95 dark:bg-[#172720]/95 text-[#163024] dark:text-[#EDF5F0] flex items-center justify-center shadow-sm"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <h2 className="font-display text-2xl font-extrabold text-[#163024] dark:text-[#EDF5F0]">{selected.nameAr}</h2>
                <p className="text-xs text-[#4B6559] dark:text-[#A3BFB1]" dir="ltr">{selected.scientificName}</p>
                <p className="text-sm text-[#355A4A] dark:text-[#B4D1C2] mt-2 leading-relaxed">{selected.summaryAr}</p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-2xl bg-[#E5F7EC] dark:bg-[#1B3A2C] p-3">
                  <Droplets className="w-4 h-4 mx-auto text-[#259460] dark:text-[#6EE7B0] mb-1" />
                  <p className="text-[11px] text-[#4B6559] dark:text-[#A3BFB1]">الري الأساسي</p>
                  <p className="text-xs font-bold text-[#163024] dark:text-[#EDF5F0]">كل {formatNum(selected.baseWaterDays, useEastern)} أيام</p>
                </div>
                <div className="rounded-2xl bg-[#FFF3C4] dark:bg-[#3A2E11] p-3">
                  <Sun className="w-4 h-4 mx-auto text-[#B87B00] dark:text-[#FCD34D] mb-1" />
                  <p className="text-[11px] text-[#4B6559] dark:text-[#A3BFB1]">تحمّل الحر</p>
                  <p className="text-xs font-bold text-[#163024] dark:text-[#EDF5F0]">{toleranceAr(selected.heatTolerance)}</p>
                </div>
                <div className="rounded-2xl bg-[#DDF3F6] dark:bg-[#143038] p-3">
                  <Wind className="w-4 h-4 mx-auto text-[#196B78] dark:text-[#7DD3E0] mb-1" />
                  <p className="text-[11px] text-[#4B6559] dark:text-[#A3BFB1]">تحمّل التكييف</p>
                  <p className="text-xs font-bold text-[#163024] dark:text-[#EDF5F0]">{toleranceAr(selected.acTolerance)}</p>
                </div>
              </div>

              <div className="rounded-2xl bg-[#FBF9F4] dark:bg-[#101D17] p-4 space-y-1.5 text-xs leading-relaxed">
                <p className="font-bold text-sm text-[#163024] dark:text-[#EDF5F0]">
                  طريقة الري المفضلة: {WATERING_METHOD_LABELS[selected.preferredMethod].titleAr}
                </p>
                <p className="text-[#4B6559] dark:text-[#A3BFB1]">{selected.wateringGuideAr}</p>
                <p className="text-[#4B6559] dark:text-[#A3BFB1] pt-1">
                  <strong className="text-[#163024] dark:text-[#EDF5F0]">السمّية:</strong> {selected.toxicity.noteAr}
                </p>
                <p className="text-[#4B6559] dark:text-[#A3BFB1]">
                  <strong className="text-[#163024] dark:text-[#EDF5F0]">صلاحية الأكل:</strong> {selected.edibilityNoteAr}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleAdd(selected)}
                className="w-full min-h-[48px] rounded-xl bg-[#259460] hover:bg-[#1D7A4F] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Plus className="w-4 h-4" />
                إضافة إلى «نباتاتي»
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
