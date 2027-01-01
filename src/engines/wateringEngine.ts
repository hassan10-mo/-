import type { ClimateProfile, LocationZone, MyPlantRecord, PlantStatus, WateringMethod, WateringTiming } from '../types';

export const STATUS_MULTIPLIERS: Record<PlantStatus, number> = {
  healthy: 1.0,
  thirsty: 0.65,
  needs_light: 1.15,
  treating: 0.8,
  dormant: 1.6,
  repotted: 0.75,
};

export const STATUS_META: Record<
  PlantStatus,
  { labelAr: string; shortDescAr: string; tone: 'sky' | 'coral' | 'sun' | 'lavender' | 'sage' }
> = {
  healthy: {
    labelAr: 'مرتوية',
    shortDescAr: 'حالة ممتازة ورطوبة متوازنة',
    tone: 'sky',
  },
  thirsty: {
    labelAr: 'عطشى',
    shortDescAr: 'تحتاج ريًا أسرع من المعتاد',
    tone: 'coral',
  },
  needs_light: {
    labelAr: 'تحتاج إضاءة',
    shortDescAr: 'قرّبها من نافذة مضيئة بلطف',
    tone: 'sun',
  },
  treating: {
    labelAr: 'قيد العلاج',
    shortDescAr: 'تحت المتابعة وتطبيق خطوات العلاج',
    tone: 'lavender',
  },
  dormant: {
    labelAr: 'سكون',
    shortDescAr: 'نمو أبطأ ويُقلل الري تلقائيًا',
    tone: 'sage',
  },
  repotted: {
    labelAr: 'مغروسة حديثًا',
    shortDescAr: 'راقب استقرار الجذور بانتظام',
    tone: 'sage',
  },
};

export const WATERING_METHOD_LABELS: Record<WateringMethod, { titleAr: string; tipAr: string }> = {
  drench_drain: {
    titleAr: 'ري غامر مع تصريف',
    tipAr: 'اسقِ ببطء حتى يخرج الماء من القاع ثم فرّغ الصحن السفلي.',
  },
  bottom_water: {
    titleAr: 'الري من القاعدة',
    tipAr: 'ضع الأصيص في ماء ضحل ١٥ دقيقة لتمتص الجذور حاجتها دون بلل الأوراق.',
  },
  mist: {
    titleAr: 'رذاذ مرطّب خفيف',
    tipAr: 'رطّب محيط الأوراق صباحًا برذاذ ناعم لتخفيف جفاف الهواء.',
  },
  light_surface: {
    titleAr: 'ري سطحي معتدل',
    tipAr: 'كمية ماء متوسطة تحفظ توازن التربة دون إغراق الجذور.',
  },
};

export const LOCATION_LABELS: Record<LocationZone, string> = {
  indoor_ac: 'داخل البيت (مكيّف)',
  indoor_window: 'قرب النافذة',
  balcony_shaded: 'شرفة مظللة',
  balcony_sun: 'شرفة مشمسة',
  kitchen_sill: 'نافذة المطبخ',
};

export function getClimateFactor(climate: ClimateProfile, effectiveTempC?: number | null): number {
  const temp = typeof effectiveTempC === 'number' && !Number.isNaN(effectiveTempC) ? effectiveTempC : climate.avgTempC;
  let factor = 1.0;

  if (temp >= 36) factor *= 0.65;
  else if (temp >= 30) factor *= 0.8;
  else if (temp >= 24) factor *= 0.92;
  else if (temp <= 14) factor *= 1.25;
  else if (temp <= 19) factor *= 1.1;

  if (climate.humidityPct <= 30) factor *= 0.88;
  else if (climate.humidityPct >= 65) factor *= 1.15;

  return Math.max(0.45, Math.min(1.6, Number(factor.toFixed(2))));
}

export function getLocationFactor(zone: LocationZone, hasAC: boolean, hasDirectSun: boolean): number {
  let factor = 1.0;
  if (zone === 'balcony_sun' || hasDirectSun) factor *= 0.78;
  else if (zone === 'balcony_shaded') factor *= 0.9;
  else if (zone === 'indoor_ac' || hasAC) factor *= 0.92;
  else if (zone === 'kitchen_sill') factor *= 0.95;

  return Math.max(0.6, Math.min(1.25, Number(factor.toFixed(2))));
}

export function getSoilFactor(isSoilDry?: boolean | null): number {
  if (isSoilDry === true) return 0.25; // water right away
  if (isSoilDry === false) return 1.35; // postpone while moist
  return 1.0;
}

export function getOptimalTimingRecommendation(
  preferred: WateringTiming,
  tempC: number
): { labelAr: string; windowAr: string; avoidsPeakHeat: boolean } {
  if (tempC >= 30) {
    if (preferred === 'sunset') {
      return {
        labelAr: 'توقيت الغروب',
        windowAr: '٥:٣٠ م – ٧:٣٠ م (يتفادى ذروة الحرارة)',
        avoidsPeakHeat: true,
      };
    }
    return {
      labelAr: 'الصباح الباكر',
      windowAr: '٦:٠٠ ص – ٨:٣٠ ص (يتفادى ذروة الحرارة)',
      avoidsPeakHeat: true,
    };
  }
  if (preferred === 'sunset') {
    return {
      labelAr: 'المساء اللطيف',
      windowAr: '٥:٠٠ م – ٧:٠٠ م',
      avoidsPeakHeat: false,
    };
  }
  return {
    labelAr: 'الصباح المشرق',
    windowAr: '٧:٠٠ ص – ٩:٣٠ ص',
    avoidsPeakHeat: false,
  };
}

export interface WateringCalculationResult {
  intervalDays: number;
  nextDueIso: string;
  climateFactor: number;
  statusMultiplier: number;
  locationFactor: number;
  soilFactor: number;
  reasonSummaryAr: string;
}

export function calculateNextWatering(params: {
  baseDays: number;
  status: PlantStatus;
  climate: ClimateProfile;
  effectiveTempC?: number | null;
  locationZone: LocationZone;
  hasAC: boolean;
  hasDirectSun: boolean;
  lastWateredAt: string;
  isSoilDry?: boolean | null;
}): WateringCalculationResult {
  const statusMultiplier = STATUS_MULTIPLIERS[params.status] ?? 1.0;
  const climateFactor = getClimateFactor(params.climate, params.effectiveTempC);
  const locationFactor = getLocationFactor(params.locationZone, params.hasAC, params.hasDirectSun);
  const soilFactor = getSoilFactor(params.isSoilDry);

  const rawDays = params.baseDays * statusMultiplier * climateFactor * locationFactor * soilFactor;
  const intervalDays = params.isSoilDry === true ? 0 : Math.max(1, Math.min(30, Math.round(rawDays)));

  const baseDate = new Date(params.lastWateredAt);
  const now = new Date();
  const anchor = Number.isNaN(baseDate.getTime()) ? now : baseDate;
  const due = new Date(params.isSoilDry === true ? now.getTime() : anchor.getTime() + intervalDays * 86400000);

  const parts: string[] = [];
  if (params.isSoilDry === true) {
    parts.push('التربة جافة الآن — يُنصح بالري اليوم.');
  } else if (params.isSoilDry === false) {
    parts.push('التربة لا تزال رطبة — تم تأجيل الموعد تلقائيًا.');
  }
  const temp = typeof params.effectiveTempC === 'number' ? params.effectiveTempC : params.climate.avgTempC;
  if (temp >= 30) {
    parts.push('حرارة عالية اليوم تقلّص الفاصل الزمني.');
  } else if (temp <= 15) {
    parts.push('الجو بارد اليوم ويطيل الفاصل الزمني.');
  }
  if (params.hasAC) {
    parts.push('هواء التكييف يجفف السطح أسرع.');
  }

  return {
    intervalDays,
    nextDueIso: due.toISOString(),
    climateFactor,
    statusMultiplier,
    locationFactor,
    soilFactor,
    reasonSummaryAr: parts.join(' ') || 'جدول متوازن حسب النوع والمناخ المحلي.',
  };
}

export function getDaysUntilDue(plant: MyPlantRecord, nowMs = Date.now()): number {
  const effectiveIso = plant.snoozedUntilAt && new Date(plant.snoozedUntilAt).getTime() > new Date(plant.nextWaterDueAt).getTime()
    ? plant.snoozedUntilAt
    : plant.nextWaterDueAt;
  const dueDate = new Date(effectiveIso);
  if (Number.isNaN(dueDate.getTime())) return 0;

  const startOfToday = new Date(nowMs);
  startOfToday.setHours(0, 0, 0, 0);
  const startOfDue = new Date(dueDate.getTime());
  startOfDue.setHours(0, 0, 0, 0);

  return Math.round((startOfDue.getTime() - startOfToday.getTime()) / 86400000);
}

export function buildWateringDigest(plants: MyPlantRecord[], nowMs = Date.now()): {
  overdue: MyPlantRecord[];
  dueToday: MyPlantRecord[];
  upcomingSoon: MyPlantRecord[];
  stable: MyPlantRecord[];
} {
  const overdue: MyPlantRecord[] = [];
  const dueToday: MyPlantRecord[] = [];
  const upcomingSoon: MyPlantRecord[] = [];
  const stable: MyPlantRecord[] = [];

  for (const plant of plants) {
    const diff = getDaysUntilDue(plant, nowMs);
    if (diff < 0) overdue.push(plant);
    else if (diff === 0) dueToday.push(plant);
    else if (diff <= 2) upcomingSoon.push(plant);
    else stable.push(plant);
  }

  return { overdue, dueToday, upcomingSoon, stable };
}
