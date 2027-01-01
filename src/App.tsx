import { useEffect, useMemo, useRef, useState } from 'react';
import { Home, Sprout, Camera, Compass, Settings, WifiOff, Sun, Moon } from 'lucide-react';
import type {
  AppSettings,
  AppTab,
  BackupPayload,
  LocationZone,
  MyPlantRecord,
  PendingAnalysisItem,
  PlantAnalysisResult,
  PlantSpecies,
  PlantStatus,
  WateringLogEntry,
} from './types';
import { findCityById } from './data/countries';
import { LOCATION_LABELS, calculateNextWatering } from './engines/wateringEngine';
import { createInitialState, loadLocalState, saveLocalState, type LocalDatabaseState } from './db/localStore';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { OnboardingView } from './views/OnboardingView';
import { HomeView } from './views/HomeView';
import { MyGardenView } from './views/MyGardenView';
import { ScannerView } from './views/ScannerView';
import { ExploreView } from './views/ExploreView';
import { SettingsView } from './views/SettingsView';

const NAV_ITEMS: Array<{ id: AppTab; label: string; Icon: typeof Home }> = [
  { id: 'home', label: 'الرئيسية', Icon: Home },
  { id: 'garden', label: 'نباتاتي', Icon: Sprout },
  { id: 'scan', label: 'الكاميرا', Icon: Camera },
  { id: 'explore', label: 'استكشف', Icon: Compass },
  { id: 'settings', label: 'الإعدادات', Icon: Settings },
];

export default function App() {
  const [db, setDb] = useState<LocalDatabaseState>(() => createInitialState());
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [scannerMode, setScannerMode] = useState<'identify' | 'diagnose'>('identify');
  const [toastMsg, setToastMsg] = useState('');
  const isOnline = useOnlineStatus();
  const autoProcessingRef = useRef(false);

  const autostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  // Load offline-first database once
  useEffect(() => {
    let mounted = true;
    loadLocalState().then((loaded) => {
      if (!mounted) return;
      setDb(loaded);
      setHydrated(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Persist every state change locally
  useEffect(() => {
    if (!hydrated) return;
    void saveLocalState(db);
  }, [db, hydrated]);

  // Sync Day/Night class and browser theme-color
  useEffect(() => {
    const isDark = db.settings.themeMode === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#0e1914' : '#259460');
    }
  }, [db.settings.themeMode]);

  // Automatic background processing when returning online if pending items exist
  useEffect(() => {
    if (!hydrated || !isOnline || autoProcessingRef.current) return;
    const pendingItems = db.pendingQueue.filter((i) => i.status === 'pending');
    if (pendingItems.length === 0) return;

    autoProcessingRef.current = true;
    const climate = findCityById(db.settings.cityId);
    const effectiveTemp =
      typeof db.settings.customTempC === 'number' && !Number.isNaN(db.settings.customTempC)
        ? db.settings.customTempC
        : climate.avgTempC;

    (async () => {
      for (const item of pendingItems) {
        try {
          setDb((prev) => ({
            ...prev,
            pendingQueue: prev.pendingQueue.map((q) =>
              q.id === item.id ? { ...q, status: 'processing' } : q
            ),
          }));

          const resp = await fetch('/api/analyze-plant', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              mode: item.mode,
              images: item.images.map((img) => ({ mimeType: img.mimeType, data: img.dataUrl })),
              country: climate.countryAr,
              city: climate.cityAr,
              tempC: effectiveTemp,
              hasKids: db.settings.hasKids,
              hasPets: db.settings.hasPets,
              note: item.noteAr,
            }),
          });
          if (!resp.ok) {
            const errJson = await resp.json().catch(() => ({}));
            setDb((prev) => ({
              ...prev,
              pendingQueue: prev.pendingQueue.map((q) =>
                q.id === item.id
                  ? {
                      ...q,
                      status: 'failed',
                      errorMessageAr: errJson?.error || 'بانتظار إعادة المحاولة.',
                      lastAttemptAt: new Date().toISOString(),
                    }
                  : q
              ),
            }));
          } else {
            const analysis = await resp.json();
            setDb((prev) => ({
              ...prev,
              pendingQueue: prev.pendingQueue.filter((q) => q.id !== item.id),
            }));
            showToast(`تم تحليل «${analysis.nameAr || 'النبتة'}» تلقائيًا بعد عودة الاتصال.`);
          }
        } catch {
          setDb((prev) => ({
            ...prev,
            pendingQueue: prev.pendingQueue.map((q) =>
              q.id === item.id ? { ...q, status: 'pending' } : q
            ),
          }));
        }
      }
      autoProcessingRef.current = false;
    })();
  }, [isOnline, hydrated, db.pendingQueue, db.settings.cityId, db.settings.customTempC, db.settings.hasKids, db.settings.hasPets]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(''), 3200);
  };

  const climate = useMemo(() => findCityById(db.settings.cityId), [db.settings.cityId]);
  const effectiveTemp =
    typeof db.settings.customTempC === 'number' && !Number.isNaN(db.settings.customTempC)
      ? db.settings.customTempC
      : climate.avgTempC;

  const updateSettings = (patch: Partial<AppSettings>) => {
    setDb((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const isDarkMode = db.settings.themeMode === 'dark';
  const toggleTheme = () => {
    updateSettings({ themeMode: isDarkMode ? 'light' : 'dark' });
  };

  const appendLog = (entry: Omit<WateringLogEntry, 'id' | 'timestamp'>): WateringLogEntry => ({
    ...entry,
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
  });

  const handleWaterPlant = (plantId: string) => {
    const nowIso = new Date().toISOString();
    setDb((prev) => {
      const target = prev.myPlants.find((p) => p.id === plantId);
      if (!target) return prev;
      const calc = calculateNextWatering({
        baseDays: target.baseWaterDays,
        status: target.status === 'thirsty' ? 'healthy' : target.status,
        climate,
        effectiveTempC: effectiveTemp,
        locationZone: target.locationZone,
        hasAC: target.hasAC,
        hasDirectSun: target.hasDirectSun,
        lastWateredAt: nowIso,
        isSoilDry: false,
      });

      const updated = prev.myPlants.map((p) =>
        p.id === plantId
          ? {
              ...p,
              status: p.status === 'thirsty' ? ('healthy' as PlantStatus) : p.status,
              lastWateredAt: nowIso,
              nextWaterDueAt: calc.nextDueIso,
              snoozedUntilAt: null,
              lastSoilDryCheck: false,
              lastSoilCheckAt: nowIso,
            }
          : p
      );

      return {
        ...prev,
        myPlants: updated,
        wateringLogs: [
          appendLog({
            plantId,
            plantNameAr: target.nicknameAr,
            action: 'watered',
            noteAr: 'تم الري اليوم وإعادة حساب الموعد القادم.',
          }),
          ...prev.wateringLogs,
        ],
      };
    });
    showToast('تم تسجيل الري اليوم بنجاح.');
  };

  const handleSnoozePlant = (plantId: string) => {
    const snoozeIso = new Date(Date.now() + 86400000).toISOString();
    setDb((prev) => {
      const target = prev.myPlants.find((p) => p.id === plantId);
      if (!target) return prev;
      return {
        ...prev,
        myPlants: prev.myPlants.map((p) =>
          p.id === plantId ? { ...p, snoozedUntilAt: snoozeIso } : p
        ),
        wateringLogs: [
          appendLog({
            plantId,
            plantNameAr: target.nicknameAr,
            action: 'snoozed',
            noteAr: 'تم تأجيل التذكير لمدة 24 ساعة.',
          }),
          ...prev.wateringLogs,
        ],
      };
    });
    showToast('تم تأجيل موعد الري لمدة ٢٤ ساعة.');
  };

  const handleSoilCheck = (plantId: string, isDry: boolean) => {
    const nowIso = new Date().toISOString();
    setDb((prev) => {
      const target = prev.myPlants.find((p) => p.id === plantId);
      if (!target) return prev;
      const calc = calculateNextWatering({
        baseDays: target.baseWaterDays,
        status: isDry ? 'thirsty' : target.status === 'thirsty' ? 'healthy' : target.status,
        climate,
        effectiveTempC: effectiveTemp,
        locationZone: target.locationZone,
        hasAC: target.hasAC,
        hasDirectSun: target.hasDirectSun,
        lastWateredAt: target.lastWateredAt,
        isSoilDry: isDry,
      });

      return {
        ...prev,
        myPlants: prev.myPlants.map((p) =>
          p.id === plantId
            ? {
                ...p,
                lastSoilDryCheck: isDry,
                lastSoilCheckAt: nowIso,
                nextWaterDueAt: calc.nextDueIso,
                snoozedUntilAt: null,
                status: isDry ? 'thirsty' : p.status === 'thirsty' ? 'healthy' : p.status,
              }
            : p
        ),
        wateringLogs: [
          appendLog({
            plantId,
            plantNameAr: target.nicknameAr,
            action: isDry ? 'soil_dry' : 'soil_moist',
            noteAr: isDry ? 'التربة جافة — تم تقديم الري.' : 'التربة رطبة — تم تأجيل الري.',
          }),
          ...prev.wateringLogs,
        ],
      };
    });
  };

  const handleChangeStatus = (plantId: string, status: PlantStatus) => {
    setDb((prev) => {
      const target = prev.myPlants.find((p) => p.id === plantId);
      if (!target) return prev;
      const calc = calculateNextWatering({
        baseDays: target.baseWaterDays,
        status,
        climate,
        effectiveTempC: effectiveTemp,
        locationZone: target.locationZone,
        hasAC: target.hasAC,
        hasDirectSun: target.hasDirectSun,
        lastWateredAt: target.lastWateredAt,
        isSoilDry: target.lastSoilDryCheck,
      });
      return {
        ...prev,
        myPlants: prev.myPlants.map((p) =>
          p.id === plantId ? { ...p, status, nextWaterDueAt: calc.nextDueIso } : p
        ),
        wateringLogs: [
          appendLog({
            plantId,
            plantNameAr: target.nicknameAr,
            action: 'status_change',
            noteAr: `تغيير الحالة إلى ${status}.`,
          }),
          ...prev.wateringLogs,
        ],
      };
    });
  };

  const handleAddTimelinePhoto = (
    plantId: string,
    photo: { imageDataUrl: string; thumbnailDataUrl: string; sizeKB: number; noteAr: string }
  ) => {
    const newEntry = {
      id: `tl-${Date.now()}`,
      takenAt: new Date().toISOString(),
      ...photo,
    };
    setDb((prev) => ({
      ...prev,
      myPlants: prev.myPlants.map((p) =>
        p.id === plantId ? { ...p, timeline: [newEntry, ...p.timeline] } : p
      ),
    }));
  };

  const handleAddPlantFromCatalog = (
    species: PlantSpecies,
    options?: { nicknameAr?: string; locationZone?: LocationZone; hasAC?: boolean; hasDirectSun?: boolean }
  ) => {
    const nowIso = new Date().toISOString();
    const zone = options?.locationZone ?? (species.acTolerance === 'high' ? 'indoor_ac' : 'balcony_shaded');
    const hasAC = options?.hasAC ?? zone === 'indoor_ac';
    const hasDirectSun = options?.hasDirectSun ?? zone === 'balcony_sun';
    const calc = calculateNextWatering({
      baseDays: species.baseWaterDays,
      status: 'repotted',
      climate,
      effectiveTempC: effectiveTemp,
      locationZone: zone,
      hasAC,
      hasDirectSun,
      lastWateredAt: nowIso,
    });

    const newRecord: MyPlantRecord = {
      id: `plant-${Date.now()}`,
      speciesId: species.id,
      nameAr: species.nameAr,
      scientificName: species.scientificName,
      nicknameAr: options?.nicknameAr || species.nameAr,
      locationZone: zone,
      locationLabelAr: LOCATION_LABELS[zone],
      hasAC,
      hasDirectSun,
      status: 'repotted',
      baseWaterDays: species.baseWaterDays,
      preferredMethod: species.preferredMethod,
      preferredTiming: species.preferredTiming,
      wateringGuideAr: species.wateringGuideAr,
      lastWateredAt: nowIso,
      nextWaterDueAt: calc.nextDueIso,
      snoozedUntilAt: null,
      lastSoilDryCheck: null,
      lastSoilCheckAt: null,
      imageUrl: species.imageUrl,
      illustrationKey: species.illustrationKey,
      accentHex: species.accentHex,
      toxicity: {
        humans: species.toxicity.humans,
        cats: species.toxicity.cats,
        dogs: species.toxicity.dogs,
      },
      edibility: species.edibility,
      notesAr: species.summaryAr,
      timeline: species.imageUrl
        ? [
            {
              id: `tl-${Date.now()}`,
              takenAt: nowIso,
              noteAr: 'إضافة النبتة إلى حديقتي.',
              imageDataUrl: species.imageUrl,
              thumbnailDataUrl: species.imageUrl,
              sizeKB: 180,
            },
          ]
        : [],
      createdAt: nowIso,
    };

    setDb((prev) => ({
      ...prev,
      myPlants: [newRecord, ...prev.myPlants],
    }));
    showToast(`تمت إضافة «${newRecord.nicknameAr}» إلى نباتاتي.`);
  };

  const handleAddResultToGarden = (result: PlantAnalysisResult) => {
    const nowIso = new Date().toISOString();
    const isTreating = result.diagnosis && result.diagnosis.severity !== 'none';
    const status: PlantStatus = isTreating ? 'treating' : 'healthy';
    const calc = calculateNextWatering({
      baseDays: result.watering.baseDays,
      status,
      climate,
      effectiveTempC: effectiveTemp,
      locationZone: 'indoor_window',
      hasAC: false,
      hasDirectSun: false,
      lastWateredAt: nowIso,
    });

    const newRecord: MyPlantRecord = {
      id: `scan-plant-${Date.now()}`,
      nameAr: result.nameAr,
      scientificName: result.scientificName,
      nicknameAr: result.nameAr,
      locationZone: 'indoor_window',
      locationLabelAr: LOCATION_LABELS.indoor_window,
      hasAC: false,
      hasDirectSun: false,
      status,
      baseWaterDays: result.watering.baseDays,
      preferredMethod: result.watering.method,
      preferredTiming: result.watering.timing,
      wateringGuideAr: result.watering.guideAr,
      lastWateredAt: nowIso,
      nextWaterDueAt: calc.nextDueIso,
      snoozedUntilAt: null,
      lastSoilDryCheck: null,
      lastSoilCheckAt: null,
      imageUrl: result.previewThumbnail,
      illustrationKey: 'monstera',
      accentHex: '#278057',
      toxicity: {
        humans: result.toxicity.humans,
        cats: result.toxicity.cats,
        dogs: result.toxicity.dogs,
      },
      edibility: result.edibility,
      notesAr: result.diagnosis?.summaryAr || result.countrySuitability.summaryAr,
      treatmentStepsAr: result.diagnosis?.steps,
      timeline: result.previewThumbnail
        ? [
            {
              id: `tl-${Date.now()}`,
              takenAt: nowIso,
              noteAr: result.mode === 'diagnose' ? 'صورة الفحص والتشخيص الأولى.' : 'صورة التعرّف الأولى.',
              imageDataUrl: result.previewThumbnail,
              thumbnailDataUrl: result.previewThumbnail,
              sizeKB: 165,
            },
          ]
        : [],
      createdAt: nowIso,
    };

    setDb((prev) => ({
      ...prev,
      myPlants: [newRecord, ...prev.myPlants],
    }));
  };

  const handleDeletePlant = (plantId: string) => {
    setDb((prev) => ({
      ...prev,
      myPlants: prev.myPlants.filter((p) => p.id !== plantId),
    }));
    showToast('تمت إزالة النبتة من القائمة.');
  };

  const handleRestoreBackup = (payload: BackupPayload) => {
    setDb({
      settings: { ...payload.settings, onboardingCompleted: true },
      myPlants: payload.myPlants,
      wateringLogs: payload.wateringLogs,
      pendingQueue: payload.pendingQueue ?? [],
    });
  };

  const openScanner = (mode: 'identify' | 'diagnose') => {
    setScannerMode(mode);
    setActiveTab('scan');
  };

  // Show Onboarding if not completed and ?autostart=1 is not passed
  if (hydrated && !db.settings.onboardingCompleted && !autostart) {
    return (
      <OnboardingView
        settings={db.settings}
        onToggleTheme={toggleTheme}
        onComplete={(updates) => {
          updateSettings(updates);
          setActiveTab('home');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-transparent text-[#163024] dark:text-[#EDF5F0] flex flex-col transition-colors">
      {/* Clean Top Bar (3-zone contract on desktop, compact on mobile) */}
      <header className="sticky top-0 z-30 h-16 bg-[#FBF9F4]/88 dark:bg-[#0E1914]/88 backdrop-blur-md border-b border-[#E0E9E0] dark:border-[#23382E] transition-colors">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 min-h-[44px]"
          >
            <img
              src="/src/assets/images/app_icon_leaf_1798790171956.jpg"
              alt=""
              aria-hidden="true"
              className="w-9 h-9 rounded-xl object-cover border border-[#DCE5DC] dark:border-[#2A4437] shadow-xs"
            />
            <span className="font-display text-xl font-extrabold text-[#163024] dark:text-[#EDF5F0] tracking-tight">
              نبتتي
            </span>
          </button>

          {/* Zone 2: Desktop Single-Line Navigation Links */}
          <nav aria-label="التنقل الرئيسي" className="hidden lg:flex items-center gap-7">
            {NAV_ITEMS.map(({ id, label }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`min-h-[44px] text-sm font-semibold whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'text-[#1D7A4F] dark:text-[#6EE7B0] border-[#259460] dark:border-[#4FD194]'
                      : 'text-[#4B6559] dark:text-[#A3BFB1] border-transparent hover:text-[#163024] dark:hover:text-[#EDF5F0]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Day/Night Toggle + 1 Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDarkMode ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}
              title={isDarkMode ? 'الوضع النهاري المشرق' : 'الوضع الليلي الهادئ'}
              className="min-h-[40px] min-w-[40px] px-2.5 rounded-xl bg-[#FFF4CC] hover:bg-[#FDEBA8] dark:bg-[#1E3328] dark:hover:bg-[#264234] text-[#926000] dark:text-[#FCD34D] border border-[#F2DC8F] dark:border-[#345443] inline-flex items-center justify-center gap-1.5 transition-colors shrink-0"
            >
              {isDarkMode ? (
                <Sun className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span className="hidden sm:inline text-xs font-bold whitespace-nowrap">
                {isDarkMode ? 'نهاري' : 'ليلي'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => openScanner('identify')}
              className="min-h-[40px] px-3.5 sm:px-4 rounded-xl bg-[#259460] hover:bg-[#1D7A4F] text-white text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-2 transition-colors shadow-xs"
            >
              <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
              تعرّف على نبتة
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-24 lg:pb-10">
        {!isOnline && (
          <div className="mb-4 rounded-2xl bg-[#FFF4CC] dark:bg-[#2E2510] border border-[#F0DC8A] dark:border-[#5C4918] px-4 py-2.5 text-xs font-semibold text-[#6B4700] dark:text-[#FDE68A] flex items-center gap-2">
            <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
            وضع عدم الاتصال نشط — جميع نباتاتك وجداولك متاحة محليًا، وستُحلَّل الصور المعلّقة عند عودة الإنترنت.
          </div>
        )}

        {activeTab === 'home' && (
          <HomeView
            settings={db.settings}
            climate={climate}
            plants={db.myPlants}
            pendingCount={db.pendingQueue.length}
            isOnline={isOnline}
            onNavigate={setActiveTab}
            onOpenScanner={openScanner}
            onQuickWater={handleWaterPlant}
            onQuickSnooze={handleSnoozePlant}
          />
        )}

        {activeTab === 'garden' && (
          <MyGardenView
            settings={db.settings}
            climate={climate}
            plants={db.myPlants}
            onWaterPlant={handleWaterPlant}
            onSnoozePlant={handleSnoozePlant}
            onSoilCheck={handleSoilCheck}
            onChangeStatus={handleChangeStatus}
            onAddTimelinePhoto={handleAddTimelinePhoto}
            onAddPlantFromCatalog={handleAddPlantFromCatalog}
            onDeletePlant={handleDeletePlant}
          />
        )}

        {activeTab === 'scan' && (
          <ScannerView
            initialMode={scannerMode}
            settings={db.settings}
            climate={climate}
            isOnline={isOnline}
            pendingQueue={db.pendingQueue}
            onQueueAdd={(item: PendingAnalysisItem) =>
              setDb((prev) => ({ ...prev, pendingQueue: [item, ...prev.pendingQueue] }))
            }
            onQueueRemove={(id: string) =>
              setDb((prev) => ({ ...prev, pendingQueue: prev.pendingQueue.filter((q) => q.id !== id) }))
            }
            onQueueUpdate={(id: string, patch: Partial<PendingAnalysisItem>) =>
              setDb((prev) => ({
                ...prev,
                pendingQueue: prev.pendingQueue.map((q) => (q.id === id ? { ...q, ...patch } : q)),
              }))
            }
            onAddResultToGarden={handleAddResultToGarden}
          />
        )}

        {activeTab === 'explore' && (
          <ExploreView
            settings={db.settings}
            climate={climate}
            onQuickAdd={(species) => handleAddPlantFromCatalog(species)}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={db.settings}
            climate={climate}
            plants={db.myPlants}
            wateringLogs={db.wateringLogs}
            pendingQueue={db.pendingQueue}
            onUpdateSettings={updateSettings}
            onRestoreBackup={handleRestoreBackup}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Tab Bar (Thumb Zone, <= 15% viewport height combined with header) */}
      <nav
        aria-label="التنقل السفلي"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/92 dark:bg-[#13211B]/95 backdrop-blur-md border-t border-[#DCE5DC] dark:border-[#23382E] pb-safe transition-colors"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? 'text-[#259460] dark:text-[#6EE7B0]' : 'text-[#4B6559] dark:text-[#9BB5A8]'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} aria-hidden="true" />
                <span className="text-[11px] font-semibold whitespace-nowrap">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Transient Toast */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-[#163024] dark:bg-[#259460] text-white text-sm font-semibold shadow-lg whitespace-nowrap"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
