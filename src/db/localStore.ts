import type { AppSettings, MyPlantRecord, PendingAnalysisItem, WateringLogEntry } from '../types';
import { findCityById } from '../data/countries';
import { PLANTS_CATALOG } from '../data/plantsCatalog';
import { calculateNextWatering } from '../engines/wateringEngine';

const DB_NAME = 'nabtati_offline_db';
const DB_VERSION = 1;
const STORE_NAME = 'kv_store';
const LS_FALLBACK_KEY = 'nabtati_offline_state_v1';

export interface LocalDatabaseState {
  settings: AppSettings;
  myPlants: MyPlantRecord[];
  wateringLogs: WateringLogEntry[];
  pendingQueue: PendingAnalysisItem[];
}

export function createDefaultSettings(): AppSettings {
  return {
    onboardingCompleted: false,
    userNameAr: 'محب النباتات',
    cityId: 'sa-riyadh',
    customTempC: null,
    hasKids: true,
    hasPets: false,
    useEasternNumerals: true,
    digestEnabled: true,
    digestTime: '06:30',
    respectPeakHeat: true,
    locationPermissionGranted: false,
    notificationsEnabled: false,
    lastBackupAt: null,
    themeMode: 'light',
  };
}

export function createSeedPlants(cityId = 'sa-riyadh'): MyPlantRecord[] {
  const climate = findCityById(cityId);
  const now = Date.now();
  const daysAgo = (d: number) => new Date(now - d * 86400000).toISOString();

  const monsteraLast = daysAgo(2);
  const monsteraCalc = calculateNextWatering({
    baseDays: 7,
    status: 'healthy',
    climate,
    locationZone: 'indoor_ac',
    hasAC: true,
    hasDirectSun: false,
    lastWateredAt: monsteraLast,
  });

  const herbsLast = daysAgo(3);
  const herbsCalc = calculateNextWatering({
    baseDays: 2,
    status: 'thirsty',
    climate,
    locationZone: 'kitchen_sill',
    hasAC: false,
    hasDirectSun: true,
    lastWateredAt: herbsLast,
    isSoilDry: true,
  });

  const sansevieriaLast = daysAgo(4);
  const sansevieriaCalc = calculateNextWatering({
    baseDays: 14,
    status: 'healthy',
    climate,
    locationZone: 'indoor_window',
    hasAC: true,
    hasDirectSun: false,
    lastWateredAt: sansevieriaLast,
  });

  const bougLast = daysAgo(2);
  const bougCalc = calculateNextWatering({
    baseDays: 3,
    status: 'treating',
    climate,
    locationZone: 'balcony_sun',
    hasAC: false,
    hasDirectSun: true,
    lastWateredAt: bougLast,
  });

  return [
    {
      id: 'seed-monstera',
      speciesId: 'monstera-deliciosa',
      nameAr: 'مونستيرا (القفص الصدري)',
      scientificName: 'Monstera deliciosa',
      nicknameAr: 'مونستيرا الصالة',
      locationZone: 'indoor_ac',
      locationLabelAr: 'الصالة الرئيسية · قرب النافذة (مكيّف)',
      hasAC: true,
      hasDirectSun: false,
      status: 'healthy',
      baseWaterDays: 7,
      preferredMethod: 'drench_drain',
      preferredTiming: 'early_morning',
      wateringGuideAr: 'اسقِ ببطء حتى يخرج الماء من فتحات التصريف، ثم فرّغ الصحن السفلي. امسح الأوراق أسبوعيًا.',
      lastWateredAt: monsteraLast,
      nextWaterDueAt: monsteraCalc.nextDueIso,
      snoozedUntilAt: null,
      lastSoilDryCheck: false,
      lastSoilCheckAt: daysAgo(1),
      imageUrl: '/src/assets/images/plant_monstera_1798790173362.jpg',
      illustrationKey: 'monstera',
      accentHex: '#278057',
      toxicity: { humans: 'mild', cats: 'toxic', dogs: 'toxic' },
      edibility: 'not_edible',
      notesAr: 'أطلقت ورقة جديدة هذا الأسبوع.',
      timeline: [
        {
          id: 'tl-1',
          takenAt: daysAgo(14),
          noteAr: 'بداية المتابعة بعد نقلها إلى الأصيص الكريمي.',
          imageDataUrl: '/src/assets/images/plant_monstera_1798790173362.jpg',
          thumbnailDataUrl: '/src/assets/images/plant_monstera_1798790173362.jpg',
          sizeKB: 182,
        },
      ],
      createdAt: daysAgo(20),
    },
    {
      id: 'seed-mint-basil',
      speciesId: 'mint-basil',
      nameAr: 'نعناع وريحان منزلي',
      scientificName: 'Mentha spicata / Ocimum basilicum',
      nicknameAr: 'أعشاب المطبخ',
      locationZone: 'kitchen_sill',
      locationLabelAr: 'نافذة المطبخ · شمس الصباح',
      hasAC: false,
      hasDirectSun: true,
      status: 'thirsty',
      baseWaterDays: 2,
      preferredMethod: 'bottom_water',
      preferredTiming: 'early_morning',
      wateringGuideAr: 'الري من القاعدة ١٥ دقيقة يحمي الأوراق العطرية من الذبول والفطريات.',
      lastWateredAt: herbsLast,
      nextWaterDueAt: herbsCalc.nextDueIso,
      snoozedUntilAt: null,
      lastSoilDryCheck: true,
      lastSoilCheckAt: now ? new Date(now).toISOString() : daysAgo(0),
      imageUrl: '/src/assets/images/plant_mint_basil_1798790175067.jpg',
      illustrationKey: 'herbs',
      accentHex: '#3B9668',
      toxicity: { humans: 'safe', cats: 'mild', dogs: 'safe' },
      edibility: 'edible',
      notesAr: 'جاهزة لقطف بعض أوراق النعناع للشاي.',
      timeline: [
        {
          id: 'tl-2',
          takenAt: daysAgo(10),
          noteAr: 'تقليم القمم لتكثيف الأوراق العطرية.',
          imageDataUrl: '/src/assets/images/plant_mint_basil_1798790175067.jpg',
          thumbnailDataUrl: '/src/assets/images/plant_mint_basil_1798790175067.jpg',
          sizeKB: 164,
        },
      ],
      createdAt: daysAgo(15),
    },
    {
      id: 'seed-bougainvillea',
      speciesId: 'bougainvillea',
      nameAr: 'المجنونة (جهنمية)',
      scientificName: 'Bougainvillea glabra',
      nicknameAr: 'جهنمية الشرفة',
      locationZone: 'balcony_sun',
      locationLabelAr: 'الشرفة الجنوبية · شمس مباشرة',
      hasAC: false,
      hasDirectSun: true,
      status: 'treating',
      baseWaterDays: 3,
      preferredMethod: 'drench_drain',
      preferredTiming: 'sunset',
      wateringGuideAr: 'ري عميق عند الغروب لتفادي ذروة الحرارة مع اعتدال بين الريات لتحفيز التزهير.',
      lastWateredAt: bougLast,
      nextWaterDueAt: bougCalc.nextDueIso,
      snoozedUntilAt: null,
      lastSoilDryCheck: null,
      lastSoilCheckAt: null,
      imageUrl: '/src/assets/images/plant_bougainvillea_1798790175532.jpg',
      illustrationKey: 'bougainvillea',
      accentHex: '#D05C52',
      toxicity: { humans: 'mild', cats: 'mild', dogs: 'mild' },
      edibility: 'not_edible',
      notesAr: 'متابعة تساقط بعض الأزهار بعد موجة رياح جافة.',
      treatmentStepsAr: [
        'رش خفيف بماء فاتر مساءً لإزالة الغبار عن الأوراق.',
        'فحص فتحات التصريف والتأكد من عدم تجمع أملاح.',
        'الانتظار حتى جفاف أول ٣ سم قبل الري القادم.',
      ],
      timeline: [
        {
          id: 'tl-3',
          takenAt: daysAgo(5),
          noteAr: 'بداية فترة المتابعة وتخفيف التعرض لرياح الظهيرة.',
          imageDataUrl: '/src/assets/images/plant_bougainvillea_1798790175532.jpg',
          thumbnailDataUrl: '/src/assets/images/plant_bougainvillea_1798790175532.jpg',
          sizeKB: 195,
        },
      ],
      createdAt: daysAgo(30),
    },
    {
      id: 'seed-sansevieria',
      speciesId: 'sansevieria',
      nameAr: 'جلد النمر (سانسيفيريا)',
      scientificName: 'Dracaena trifasciata',
      nicknameAr: 'ركن المكتب الهادئ',
      locationZone: 'indoor_window',
      locationLabelAr: 'غرفة المكتب · ضوء هادئ (مكيّف)',
      hasAC: true,
      hasDirectSun: false,
      status: 'healthy',
      baseWaterDays: 14,
      preferredMethod: 'drench_drain',
      preferredTiming: 'early_morning',
      wateringGuideAr: 'اترك التربة تجف بالكامل بين الريات؛ ممتازة في المنازل المكيّفة.',
      lastWateredAt: sansevieriaLast,
      nextWaterDueAt: sansevieriaCalc.nextDueIso,
      snoozedUntilAt: null,
      lastSoilDryCheck: false,
      lastSoilCheckAt: daysAgo(2),
      imageUrl: '/src/assets/images/plant_sansevieria_1798790173979.jpg',
      illustrationKey: 'snake',
      accentHex: '#2E6E52',
      toxicity: { humans: 'mild', cats: 'toxic', dogs: 'toxic' },
      edibility: 'not_edible',
      notesAr: 'مستقرة جدًا وتتحمل انخفاض الإضاءة.',
      timeline: [
        {
          id: 'tl-4',
          takenAt: daysAgo(12),
          noteAr: 'نمو ثابت ولون أخضر متماسك.',
          imageDataUrl: '/src/assets/images/plant_sansevieria_1798790173979.jpg',
          thumbnailDataUrl: '/src/assets/images/plant_sansevieria_1798790173979.jpg',
          sizeKB: 170,
        },
      ],
      createdAt: daysAgo(45),
    },
  ];
}

export function createSeedLogs(): WateringLogEntry[] {
  const now = Date.now();
  return [
    {
      id: 'log-1',
      plantId: 'seed-monstera',
      plantNameAr: 'مونستيرا الصالة',
      action: 'watered',
      noteAr: 'ري غامر مع تصريف كامل للماء الزائد.',
      timestamp: new Date(now - 7 * 86400000).toISOString(),
    },
    {
      id: 'log-2',
      plantId: 'seed-mint-basil',
      plantNameAr: 'أعشاب المطبخ',
      action: 'soil_dry',
      noteAr: 'فحص التربة اليدوي أظهر جفاف السطح.',
      timestamp: new Date(now - 2 * 3600000).toISOString(),
    },
    {
      id: 'log-3',
      plantId: 'seed-sansevieria',
      plantNameAr: 'ركن المكتب الهادئ',
      action: 'watered',
      noteAr: 'رية خفيفة بعد جفاف تام للتربة.',
      timestamp: new Date(now - 4 * 86400000).toISOString(),
    },
  ];
}

export function createInitialState(): LocalDatabaseState {
  const settings = createDefaultSettings();
  return {
    settings,
    myPlants: createSeedPlants(settings.cityId),
    wateringLogs: createSeedLogs(),
    pendingQueue: [],
  };
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

function hydratePlantImages(plants: MyPlantRecord[]): MyPlantRecord[] {
  return plants.map((plant) => {
    if (plant.imageUrl) return plant;
    const match = PLANTS_CATALOG.find((sp) => sp.id === plant.speciesId);
    return match?.imageUrl ? { ...plant, imageUrl: match.imageUrl } : plant;
  });
}

export async function loadLocalState(): Promise<LocalDatabaseState> {
  const fallback = createInitialState();

  try {
    const db = await openDB();
    const loaded = await new Promise<LocalDatabaseState | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get('app_state');
      req.onsuccess = () => resolve(req.result as LocalDatabaseState | undefined);
      req.onerror = () => reject(req.error);
    });
    if (loaded && loaded.settings && Array.isArray(loaded.myPlants)) {
      return {
        settings: { ...fallback.settings, ...loaded.settings },
        myPlants: hydratePlantImages(loaded.myPlants),
        wateringLogs: Array.isArray(loaded.wateringLogs) ? loaded.wateringLogs : [],
        pendingQueue: Array.isArray(loaded.pendingQueue) ? loaded.pendingQueue : [],
      };
    }
  } catch {
    // Fallback to localStorage below
  }

  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalDatabaseState>;
      if (parsed.settings && Array.isArray(parsed.myPlants)) {
        return {
          settings: { ...fallback.settings, ...parsed.settings },
          myPlants: hydratePlantImages(parsed.myPlants),
          wateringLogs: Array.isArray(parsed.wateringLogs) ? parsed.wateringLogs : [],
          pendingQueue: Array.isArray(parsed.pendingQueue) ? parsed.pendingQueue : [],
        };
      }
    }
  } catch {
    // Ignore storage parse failure
  }

  return fallback;
}

export async function saveLocalState(state: LocalDatabaseState): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(state, 'app_state');
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Fallback to localStorage if IndexedDB fails/quota hits
  }

  try {
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(state));
  } catch {
    // If localStorage quota is exceeded due to photos, IndexedDB still holds full state
  }
}
