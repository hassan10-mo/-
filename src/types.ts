export type AppTab = 'home' | 'garden' | 'scan' | 'explore' | 'settings';

export type PlantStatus = 'healthy' | 'thirsty' | 'needs_light' | 'treating' | 'dormant' | 'repotted';

export type WateringMethod = 'drench_drain' | 'bottom_water' | 'mist' | 'light_surface';

export type WateringTiming = 'early_morning' | 'sunset' | 'either';

export type LocationZone = 'indoor_ac' | 'indoor_window' | 'balcony_shaded' | 'balcony_sun' | 'kitchen_sill';

export type ToxicityLevel = 'safe' | 'mild' | 'toxic';

export type EdibilityLevel = 'edible' | 'not_edible' | 'uncertain';

export interface ClimateProfile {
  id: string;
  countryAr: string;
  cityAr: string;
  countryCode: string;
  avgTempC: number;
  summerMaxC: number;
  winterMinC: number;
  humidityPct: number;
  climateZone: 'hot_arid' | 'coastal_humid' | 'mediterranean' | 'mild_highland';
  climateNoteAr: string;
  lat: number;
  lon: number;
}

export interface PlantSpecies {
  id: string;
  nameAr: string;
  scientificName: string;
  category: 'indoor' | 'balcony' | 'herb' | 'succulent' | 'flowering';
  baseWaterDays: number;
  preferredMethod: WateringMethod;
  preferredTiming: WateringTiming;
  wateringGuideAr: string;
  lightNeedsAr: string;
  heatTolerance: 'high' | 'medium' | 'low';
  acTolerance: 'high' | 'medium' | 'low';
  toxicity: {
    humans: ToxicityLevel;
    cats: ToxicityLevel;
    dogs: ToxicityLevel;
    noteAr: string;
  };
  edibility: EdibilityLevel;
  edibilityNoteAr: string;
  suitableClimateZones: Array<ClimateProfile['climateZone']>;
  summaryAr: string;
  commonIssuesAr: Array<{
    title: string;
    steps: string[];
  }>;
  aliasesAr?: string[];
  imageUrl?: string;
  illustrationKey: string;
  accentHex: string;
}

export interface WebSearchSource {
  title: string;
  url: string;
}

export interface WebPlantSearchResult {
  query: string;
  nameAr: string;
  scientificName: string;
  summaryAr: string;
  countrySuitabilityAr: string;
  lightNeedsAr: string;
  wateringGuideAr: string;
  baseWaterDays: number;
  preferredMethod: WateringMethod;
  preferredTiming: WateringTiming;
  heatTolerance: 'high' | 'medium' | 'low';
  acTolerance: 'high' | 'medium' | 'low';
  toxicity: {
    humans: ToxicityLevel;
    cats: ToxicityLevel;
    dogs: ToxicityLevel;
    noteAr: string;
  };
  edibility: EdibilityLevel;
  edibilityNoteAr: string;
  careDetailsAr: string;
  commonIssuesAr: Array<{
    title: string;
    steps: string[];
  }>;
  sources: WebSearchSource[];
}

export interface PlantTimelinePhoto {
  id: string;
  takenAt: string;
  noteAr: string;
  imageDataUrl: string;
  thumbnailDataUrl: string;
  sizeKB: number;
}

export interface MyPlantRecord {
  id: string;
  speciesId?: string;
  nameAr: string;
  scientificName: string;
  nicknameAr: string;
  locationZone: LocationZone;
  locationLabelAr: string;
  hasAC: boolean;
  hasDirectSun: boolean;
  status: PlantStatus;
  baseWaterDays: number;
  preferredMethod: WateringMethod;
  preferredTiming: WateringTiming;
  wateringGuideAr: string;
  lastWateredAt: string; // ISO
  nextWaterDueAt: string; // ISO
  snoozedUntilAt?: string | null;
  lastSoilDryCheck?: boolean | null; // true = dry, false = moist
  lastSoilCheckAt?: string | null;
  imageUrl?: string;
  illustrationKey: string;
  accentHex: string;
  toxicity: {
    humans: ToxicityLevel;
    cats: ToxicityLevel;
    dogs: ToxicityLevel;
  };
  edibility: EdibilityLevel;
  notesAr: string;
  treatmentStepsAr?: string[];
  timeline: PlantTimelinePhoto[];
  createdAt: string;
}

export interface WateringLogEntry {
  id: string;
  plantId: string;
  plantNameAr: string;
  action: 'watered' | 'snoozed' | 'soil_dry' | 'soil_moist' | 'status_change';
  noteAr: string;
  timestamp: string;
}

export interface AnalysisCandidate {
  nameAr: string;
  scientificName: string;
  confidence: number;
  reasonAr: string;
}

export interface PlantAnalysisResult {
  id: string;
  mode: 'identify' | 'diagnose';
  createdAt: string;
  nameAr: string;
  scientificName: string;
  confidence: number;
  candidates: AnalysisCandidate[];
  needsExtraPhoto: boolean;
  extraPhotoHint?: 'leaf' | 'flower' | 'stem' | null;
  extraPhotoMessageAr?: string;
  toxicity: {
    humans: ToxicityLevel;
    cats: ToxicityLevel;
    dogs: ToxicityLevel;
    noteAr: string;
  };
  edibility: EdibilityLevel;
  edibilityNoteAr: string;
  countrySuitability: {
    level: 'high' | 'medium' | 'low';
    summaryAr: string;
  };
  watering: {
    baseDays: number;
    method: WateringMethod;
    timing: WateringTiming;
    guideAr: string;
  };
  diagnosis?: {
    issueTitleAr: string;
    severity: 'none' | 'mild' | 'moderate' | 'urgent';
    summaryAr: string;
    steps: string[];
  };
  previewThumbnail?: string;
}

export interface PendingAnalysisItem {
  id: string;
  mode: 'identify' | 'diagnose';
  createdAt: string;
  images: Array<{
    slot: 'main' | 'leaf' | 'flower' | 'stem';
    mimeType: string;
    dataUrl: string;
    thumbnailDataUrl: string;
    sizeKB: number;
  }>;
  noteAr: string;
  status: 'pending' | 'processing' | 'failed';
  errorMessageAr?: string;
  lastAttemptAt?: string;
}

export interface AppSettings {
  onboardingCompleted: boolean;
  userNameAr: string;
  cityId: string;
  customTempC?: number | null;
  hasKids: boolean;
  hasPets: boolean;
  useEasternNumerals: boolean;
  digestEnabled: boolean;
  digestTime: '06:30' | '07:30' | '18:00' | '19:00';
  respectPeakHeat: boolean;
  locationPermissionGranted: boolean;
  notificationsEnabled: boolean;
  lastBackupAt?: string | null;
  themeMode: 'light' | 'dark';
}

export interface BackupPayload {
  schemaVersion: number;
  exportedAt: string;
  appName: string;
  settings: AppSettings;
  myPlants: MyPlantRecord[];
  wateringLogs: WateringLogEntry[];
  pendingQueue: PendingAnalysisItem[];
}
