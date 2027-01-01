import { useState } from 'react';
import { MapPin, LocateFixed, Baby, PawPrint, ShieldCheck, ArrowLeft, Sun, Moon } from 'lucide-react';
import type { AppSettings } from '../types';
import { ARAB_CITIES, findNearestCity } from '../data/countries';
import { formatTemp } from '../utils/numerals';

interface OnboardingViewProps {
  settings: AppSettings;
  onToggleTheme?: () => void;
  onComplete: (updates: Partial<AppSettings>) => void;
}

export function OnboardingView({ settings, onToggleTheme, onComplete }: OnboardingViewProps) {
  const [cityId, setCityId] = useState(settings.cityId);
  const [userNameAr, setUserNameAr] = useState(settings.userNameAr === 'محب النباتات' ? '' : settings.userNameAr);
  const [hasKids, setHasKids] = useState(settings.hasKids);
  const [hasPets, setHasPets] = useState(settings.hasPets);
  const [useEasternNumerals, setUseEasternNumerals] = useState(settings.useEasternNumerals);
  const [geoStatus, setGeoStatus] = useState<string>('');
  const [locating, setLocating] = useState(false);

  const selectedCity = ARAB_CITIES.find((c) => c.id === cityId) ?? ARAB_CITIES[0];

  const handleRequestGps = () => {
    if (!navigator.geolocation) {
      setGeoStatus('تحديد الموقع غير مدعوم في هذا المتصفح، اختر مدينتك يدويًا.');
      return;
    }
    setLocating(true);
    setGeoStatus('جارٍ تحديد أقرب مدينة لك...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nearest = findNearestCity(pos.coords.latitude, pos.coords.longitude);
        setCityId(nearest.id);
        setGeoStatus(`تم اختيار أقرب مدينة لك: ${nearest.cityAr}، ${nearest.countryAr}`);
        setLocating(false);
      },
      () => {
        setGeoStatus('لم يتم منح صلاحية الموقع — يمكنك اختيار مدينتك يدويًا بكل سهولة.');
        setLocating(false);
      },
      { timeout: 8000 }
    );
  };

  const handleStart = () => {
    onComplete({
      onboardingCompleted: true,
      userNameAr: userNameAr.trim() || 'محب النباتات',
      cityId,
      hasKids,
      hasPets,
      useEasternNumerals,
      locationPermissionGranted: geoStatus.includes('تم اختيار'),
    });
  };

  const isDarkMode = settings.themeMode === 'dark';

  return (
    <div className="min-h-screen bg-transparent flex items-center justify-center p-4 sm:p-8 relative transition-colors">
      {onToggleTheme && (
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDarkMode ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}
          className="fixed top-4 left-4 z-20 min-h-[42px] px-3 rounded-xl bg-[#FFF4CC] hover:bg-[#FDEBA8] dark:bg-[#1E3328] dark:hover:bg-[#264234] text-[#926000] dark:text-[#FCD34D] border border-[#F2DC8F] dark:border-[#345443] inline-flex items-center gap-1.5 text-xs font-bold shadow-xs transition-colors"
        >
          {isDarkMode ? <Sun className="w-4 h-4" aria-hidden="true" /> : <Moon className="w-4 h-4" aria-hidden="true" />}
          <span>{isDarkMode ? 'نهاري' : 'ليلي'}</span>
        </button>
      )}
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 bg-white dark:bg-[#172720] rounded-3xl border border-[#DCE5DC] dark:border-[#263D32] overflow-hidden shadow-md animate-rise transition-colors">
        {/* Visual Side */}
        <div className="relative min-h-[260px] lg:min-h-[600px] bg-[#E8F4EC] dark:bg-[#122019] overflow-hidden">
          <img
            src="/src/assets/images/hero_sunny_garden_1798790174544.jpg"
            alt="ركن نباتات منزلية مشرق بأشعة الصباح"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#10261C]/82 via-[#10261C]/28 to-transparent" />
          <div className="absolute bottom-0 right-0 left-0 p-6 sm:p-8 text-white">
            <div className="flex items-center gap-3 mb-3">
              <img
                src="/src/assets/images/app_icon_leaf_1798790171956.jpg"
                alt="شعار نبتتي"
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-2xl object-cover shadow-md border border-white/40"
              />
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">نبتتي</h1>
                <p className="text-xs text-white/85">My Plant Studio</p>
              </div>
            </div>
            <p className="text-sm sm:text-base text-white/95 leading-relaxed max-w-md">
              رفيقك الودود للعناية بنباتاتك داخل البيت والشرفة — يعمل دون إنترنت أولًا ويضبط مواعيد الري حسب حرارة مدينتك.
            </p>
          </div>
        </div>

        {/* Setup Form Side */}
        <div className="p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#163024] dark:text-[#EDF5F0]">لنضبط حديقتك في خطوة واحدة</h2>
              <p className="text-sm text-[#4B6559] dark:text-[#A3BFB1] mt-1">
                تُحفظ كل بياناتك وصورك محليًا على جهازك دون إجبارك على تسجيل دخول سحابي.
              </p>
            </div>

            {/* Name */}
            <div>
              <label htmlFor="onboarding-name" className="block text-sm font-semibold text-[#163024] dark:text-[#EDF5F0] mb-1.5">
                اسمك (اختياري)
              </label>
              <input
                id="onboarding-name"
                type="text"
                value={userNameAr}
                onChange={(e) => setUserNameAr(e.target.value)}
                placeholder="مثال: سارة أو أحمد"
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#FBF9F4] dark:bg-[#101D17] border border-[#DCE5DC] dark:border-[#2B4639] text-[#163024] dark:text-[#EDF5F0] placeholder:text-[#6B8579] dark:placeholder:text-[#6D8B7D] text-sm focus:border-[#259460] focus:outline-none"
              />
            </div>

            {/* Country / City */}
            <div>
              <div className="flex items-center justify-between mb-1.5 gap-2">
                <label htmlFor="onboarding-city" className="text-sm font-semibold text-[#163024] dark:text-[#EDF5F0] flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#259460] dark:text-[#6EE7B0]" aria-hidden="true" />
                  البلد والمدينة (لضبط المناخ والحرارة)
                </label>
                <button
                  type="button"
                  onClick={handleRequestGps}
                  disabled={locating}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#259460] dark:text-[#6EE7B0] hover:underline whitespace-nowrap min-h-[36px] px-2"
                >
                  <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
                  {locating ? 'جارٍ التحديد...' : 'تحديد عبر GPS'}
                </button>
              </div>
              <select
                id="onboarding-city"
                value={cityId}
                onChange={(e) => setCityId(e.target.value)}
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#FBF9F4] dark:bg-[#101D17] border border-[#DCE5DC] dark:border-[#2B4639] text-[#163024] dark:text-[#EDF5F0] text-sm focus:border-[#259460] focus:outline-none"
              >
                {ARAB_CITIES.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.cityAr}، {city.countryAr} — متوسط {formatTemp(city.avgTempC, useEasternNumerals)}
                  </option>
                ))}
              </select>
              <p className="text-xs text-[#4B6559] dark:text-[#A3BFB1] mt-1.5 leading-relaxed">
                {selectedCity.climateNoteAr}
              </p>
              {geoStatus && (
                <p className="text-xs font-medium text-[#259460] dark:text-[#6EE7B0] mt-1">{geoStatus}</p>
              )}
            </div>

            {/* Kids & Pets */}
            <div>
              <p className="text-sm font-semibold text-[#163024] dark:text-[#EDF5F0] mb-2">من يعيش معك في المنزل؟</p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  aria-pressed={hasKids}
                  onClick={() => setHasKids((v) => !v)}
                  className={`min-h-[54px] px-4 py-3 rounded-2xl border flex items-center justify-center gap-2 text-sm font-semibold transition-colors ${
                    hasKids
                      ? 'bg-[#E5F7EC] dark:bg-[#1B3A2C] border-[#259460] dark:border-[#4FD194] text-[#1D7A4F] dark:text-[#7CEAB7]'
                      : 'bg-[#FBF9F4] dark:bg-[#101D17] border-[#DCE5DC] dark:border-[#2B4639] text-[#4B6559] dark:text-[#A3BFB1]'
                  }`}
                >
                  <Baby className="w-5 h-5" aria-hidden="true" />
                  أطفال صغار
                </button>
                <button
                  type="button"
                  aria-pressed={hasPets}
                  onClick={() => setHasPets((v) => !v)}
                  className={`min-h-[54px] px-4 py-3 rounded-2xl border flex items-center justify-center gap-2 text-sm font-semibold transition-colors ${
                    hasPets
                      ? 'bg-[#E5F7EC] dark:bg-[#1B3A2C] border-[#259460] dark:border-[#4FD194] text-[#1D7A4F] dark:text-[#7CEAB7]'
                      : 'bg-[#FBF9F4] dark:bg-[#101D17] border-[#DCE5DC] dark:border-[#2B4639] text-[#4B6559] dark:text-[#A3BFB1]'
                  }`}
                >
                  <PawPrint className="w-5 h-5" aria-hidden="true" />
                  حيوانات أليفة
                </button>
              </div>
              <p className="text-xs text-[#4B6559] dark:text-[#A3BFB1] mt-1.5">
                سنُبرز لك تنبيهات السمّية والنباتات الآمنة تلقائيًا عند الفحص والتصفح.
              </p>
            </div>

            {/* Numerals Preference */}
            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-sm font-semibold text-[#163024] dark:text-[#EDF5F0]">نمط الأرقام</span>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F4F1EA] dark:bg-[#101D17]">
                <button
                  type="button"
                  onClick={() => setUseEasternNumerals(true)}
                  className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    useEasternNumerals ? 'bg-white dark:bg-[#233B30] text-[#163024] dark:text-[#EDF5F0] shadow-xs' : 'text-[#4B6559] dark:text-[#9BB5A8]'
                  }`}
                >
                  عربية شرقية (٠١٢٣)
                </button>
                <button
                  type="button"
                  onClick={() => setUseEasternNumerals(false)}
                  className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    !useEasternNumerals ? 'bg-white dark:bg-[#233B30] text-[#163024] dark:text-[#EDF5F0] shadow-xs' : 'text-[#4B6559] dark:text-[#9BB5A8]'
                  }`}
                >
                  عالمية (0123)
                </button>
              </div>
            </div>

            <div className="flex items-start gap-2.5 text-xs text-[#4B6559] dark:text-[#A3BFB1] bg-[#F4F1EA]/75 dark:bg-[#101D17] rounded-xl p-3">
              <ShieldCheck className="w-4 h-4 text-[#259460] dark:text-[#6EE7B0] shrink-0 mt-0.5" aria-hidden="true" />
              <span>نطلب صلاحية الكاميرا والموقع والإشعارات فقط عند ضغطك على الميزة التي تحتاجها.</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleStart}
            className="w-full min-h-[52px] rounded-2xl bg-[#259460] hover:bg-[#1D7A4F] text-white font-display font-bold text-base flex items-center justify-center gap-2 transition-all active:scale-[0.99] shadow-xs"
          >
            ابدأ رحلتي مع نباتاتي
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
