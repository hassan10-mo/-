enum PlantStatus { healthy, thirsty, needsLight, treating, dormant, repotted }

enum WateringMethod { drenchDrain, bottomWater, mist, lightSurface }

enum WateringTiming { earlyMorning, sunset, either }

enum LocationZone { indoorAc, indoorWindow, balconyShaded, balconySun, kitchenSill }

enum ToxicityLevel { safe, mild, toxic }

enum EdibilityLevel { edible, notEdible, uncertain }

enum ClimateZone { hotArid, coastalHumid, mediterranean, mildHighland }

enum PlantCategory { indoor, balcony, herb, succulent, flowering }

enum AppThemeMode { light, dark }

class ToxicityInfo {
  final ToxicityLevel humans;
  final ToxicityLevel cats;
  final ToxicityLevel dogs;
  final String noteAr;

  const ToxicityInfo({
    required this.humans,
    required this.cats,
    required this.dogs,
    this.noteAr = '',
  });

  Map<String, dynamic> toJson() => {
        'humans': humans.name,
        'cats': cats.name,
        'dogs': dogs.name,
        'noteAr': noteAr,
      };

  factory ToxicityInfo.fromJson(Map<String, dynamic>? json) {
    if (json == null) {
      return const ToxicityInfo(
        humans: ToxicityLevel.mild,
        cats: ToxicityLevel.mild,
        dogs: ToxicityLevel.mild,
      );
    }
    return ToxicityInfo(
      humans: _enumByName(ToxicityLevel.values, json['humans'], ToxicityLevel.mild),
      cats: _enumByName(ToxicityLevel.values, json['cats'], ToxicityLevel.mild),
      dogs: _enumByName(ToxicityLevel.values, json['dogs'], ToxicityLevel.mild),
      noteAr: (json['noteAr'] ?? '').toString(),
    );
  }
}

class CommonIssue {
  final String title;
  final List<String> steps;

  const CommonIssue({required this.title, required this.steps});

  Map<String, dynamic> toJson() => {'title': title, 'steps': steps};

  factory CommonIssue.fromJson(Map<String, dynamic> json) => CommonIssue(
        title: (json['title'] ?? '').toString(),
        steps: (json['steps'] as List? ?? []).map((e) => e.toString()).toList(),
      );
}

class ClimateProfile {
  final String id;
  final String countryAr;
  final String cityAr;
  final String countryCode;
  final int avgTempC;
  final int summerMaxC;
  final int winterMinC;
  final int humidityPct;
  final ClimateZone climateZone;
  final String climateNoteAr;
  final double lat;
  final double lon;

  const ClimateProfile({
    required this.id,
    required this.countryAr,
    required this.cityAr,
    required this.countryCode,
    required this.avgTempC,
    required this.summerMaxC,
    required this.winterMinC,
    required this.humidityPct,
    required this.climateZone,
    required this.climateNoteAr,
    required this.lat,
    required this.lon,
  });
}

class PlantSpecies {
  final String id;
  final String nameAr;
  final String scientificName;
  final PlantCategory category;
  final int baseWaterDays;
  final WateringMethod preferredMethod;
  final WateringTiming preferredTiming;
  final String wateringGuideAr;
  final String lightNeedsAr;
  final String heatTolerance; // high, medium, low
  final String acTolerance; // high, medium, low
  final ToxicityInfo toxicity;
  final EdibilityLevel edibility;
  final String edibilityNoteAr;
  final List<ClimateZone> suitableClimateZones;
  final String summaryAr;
  final List<CommonIssue> commonIssuesAr;
  final List<String> aliasesAr;
  final String? imageAsset;
  final String illustrationKey;
  final int accentColorValue;

  const PlantSpecies({
    required this.id,
    required this.nameAr,
    required this.scientificName,
    required this.category,
    required this.baseWaterDays,
    required this.preferredMethod,
    required this.preferredTiming,
    required this.wateringGuideAr,
    required this.lightNeedsAr,
    required this.heatTolerance,
    required this.acTolerance,
    required this.toxicity,
    required this.edibility,
    required this.edibilityNoteAr,
    required this.suitableClimateZones,
    required this.summaryAr,
    required this.commonIssuesAr,
    this.aliasesAr = const [],
    this.imageAsset,
    required this.illustrationKey,
    this.accentColorValue = 0xFF259460,
  });

  bool get isFullySafe =>
      toxicity.humans == ToxicityLevel.safe &&
      toxicity.cats == ToxicityLevel.safe &&
      toxicity.dogs == ToxicityLevel.safe;
}

class PlantTimelinePhoto {
  final String id;
  final String takenAt;
  final String noteAr;
  final String? imageAsset;
  final String? base64Thumb;
  final int sizeKB;

  const PlantTimelinePhoto({
    required this.id,
    required this.takenAt,
    required this.noteAr,
    this.imageAsset,
    this.base64Thumb,
    required this.sizeKB,
  });

  Map<String, dynamic> toJson() => {
        'id': id,
        'takenAt': takenAt,
        'noteAr': noteAr,
        'imageAsset': imageAsset,
        'base64Thumb': base64Thumb,
        'sizeKB': sizeKB,
      };

  factory PlantTimelinePhoto.fromJson(Map<String, dynamic> json) => PlantTimelinePhoto(
        id: (json['id'] ?? '').toString(),
        takenAt: (json['takenAt'] ?? '').toString(),
        noteAr: (json['noteAr'] ?? '').toString(),
        imageAsset: json['imageAsset']?.toString(),
        base64Thumb: json['base64Thumb']?.toString(),
        sizeKB: (json['sizeKB'] as num?)?.toInt() ?? 0,
      );
}

class MyPlantRecord {
  final String id;
  final String? speciesId;
  final String nameAr;
  final String scientificName;
  final String nicknameAr;
  final LocationZone locationZone;
  final String locationLabelAr;
  final bool hasAC;
  final bool hasDirectSun;
  final PlantStatus status;
  final int baseWaterDays;
  final WateringMethod preferredMethod;
  final WateringTiming preferredTiming;
  final String wateringGuideAr;
  final String lastWateredAt;
  final String nextWaterDueAt;
  final String? snoozedUntilAt;
  final bool? lastSoilDryCheck;
  final String? lastSoilCheckAt;
  final String? imageAsset;
  final String illustrationKey;
  final int accentColorValue;
  final ToxicityInfo toxicity;
  final EdibilityLevel edibility;
  final String notesAr;
  final List<String> treatmentStepsAr;
  final List<PlantTimelinePhoto> timeline;
  final String createdAt;

  const MyPlantRecord({
    required this.id,
    this.speciesId,
    required this.nameAr,
    required this.scientificName,
    required this.nicknameAr,
    required this.locationZone,
    required this.locationLabelAr,
    required this.hasAC,
    required this.hasDirectSun,
    required this.status,
    required this.baseWaterDays,
    required this.preferredMethod,
    required this.preferredTiming,
    required this.wateringGuideAr,
    required this.lastWateredAt,
    required this.nextWaterDueAt,
    this.snoozedUntilAt,
    this.lastSoilDryCheck,
    this.lastSoilCheckAt,
    this.imageAsset,
    required this.illustrationKey,
    this.accentColorValue = 0xFF259460,
    required this.toxicity,
    required this.edibility,
    this.notesAr = '',
    this.treatmentStepsAr = const [],
    this.timeline = const [],
    required this.createdAt,
  });

  MyPlantRecord copyWith({
    PlantStatus? status,
    String? lastWateredAt,
    String? nextWaterDueAt,
    String? snoozedUntilAt,
    bool clearSnooze = false,
    bool? lastSoilDryCheck,
    String? lastSoilCheckAt,
    String? imageAsset,
    List<PlantTimelinePhoto>? timeline,
    List<String>? treatmentStepsAr,
    String? notesAr,
  }) =>
      MyPlantRecord(
        id: id,
        speciesId: speciesId,
        nameAr: nameAr,
        scientificName: scientificName,
        nicknameAr: nicknameAr,
        locationZone: locationZone,
        locationLabelAr: locationLabelAr,
        hasAC: hasAC,
        hasDirectSun: hasDirectSun,
        status: status ?? this.status,
        baseWaterDays: baseWaterDays,
        preferredMethod: preferredMethod,
        preferredTiming: preferredTiming,
        wateringGuideAr: wateringGuideAr,
        lastWateredAt: lastWateredAt ?? this.lastWateredAt,
        nextWaterDueAt: nextWaterDueAt ?? this.nextWaterDueAt,
        snoozedUntilAt: clearSnooze ? null : (snoozedUntilAt ?? this.snoozedUntilAt),
        lastSoilDryCheck: lastSoilDryCheck ?? this.lastSoilDryCheck,
        lastSoilCheckAt: lastSoilCheckAt ?? this.lastSoilCheckAt,
        imageAsset: imageAsset ?? this.imageAsset,
        illustrationKey: illustrationKey,
        accentColorValue: accentColorValue,
        toxicity: toxicity,
        edibility: edibility,
        notesAr: notesAr ?? this.notesAr,
        treatmentStepsAr: treatmentStepsAr ?? this.treatmentStepsAr,
        timeline: timeline ?? this.timeline,
        createdAt: createdAt,
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'speciesId': speciesId,
        'nameAr': nameAr,
        'scientificName': scientificName,
        'nicknameAr': nicknameAr,
        'locationZone': locationZone.name,
        'locationLabelAr': locationLabelAr,
        'hasAC': hasAC,
        'hasDirectSun': hasDirectSun,
        'status': status.name,
        'baseWaterDays': baseWaterDays,
        'preferredMethod': preferredMethod.name,
        'preferredTiming': preferredTiming.name,
        'wateringGuideAr': wateringGuideAr,
        'lastWateredAt': lastWateredAt,
        'nextWaterDueAt': nextWaterDueAt,
        'snoozedUntilAt': snoozedUntilAt,
        'lastSoilDryCheck': lastSoilDryCheck,
        'lastSoilCheckAt': lastSoilCheckAt,
        'imageAsset': imageAsset,
        'illustrationKey': illustrationKey,
        'accentColorValue': accentColorValue,
        'toxicity': toxicity.toJson(),
        'edibility': edibility.name,
        'notesAr': notesAr,
        'treatmentStepsAr': treatmentStepsAr,
        'timeline': timeline.map((t) => t.toJson()).toList(),
        'createdAt': createdAt,
      };

  factory MyPlantRecord.fromJson(Map<String, dynamic> json) => MyPlantRecord(
        id: (json['id'] ?? '').toString(),
        speciesId: json['speciesId']?.toString(),
        nameAr: (json['nameAr'] ?? '').toString(),
        scientificName: (json['scientificName'] ?? '').toString(),
        nicknameAr: (json['nicknameAr'] ?? json['nameAr'] ?? '').toString(),
        locationZone: _enumByName(LocationZone.values, json['locationZone'], LocationZone.indoorWindow),
        locationLabelAr: (json['locationLabelAr'] ?? 'داخل البيت').toString(),
        hasAC: json['hasAC'] == true,
        hasDirectSun: json['hasDirectSun'] == true,
        status: _enumByName(PlantStatus.values, json['status'], PlantStatus.healthy),
        baseWaterDays: (json['baseWaterDays'] as num?)?.toInt() ?? 5,
        preferredMethod: _enumByName(WateringMethod.values, json['preferredMethod'], WateringMethod.drenchDrain),
        preferredTiming: _enumByName(WateringTiming.values, json['preferredTiming'], WateringTiming.earlyMorning),
        wateringGuideAr: (json['wateringGuideAr'] ?? '').toString(),
        lastWateredAt: (json['lastWateredAt'] ?? DateTime.now().toIso8601String()).toString(),
        nextWaterDueAt: (json['nextWaterDueAt'] ?? DateTime.now().toIso8601String()).toString(),
        snoozedUntilAt: json['snoozedUntilAt']?.toString(),
        lastSoilDryCheck: json['lastSoilDryCheck'] as bool?,
        lastSoilCheckAt: json['lastSoilCheckAt']?.toString(),
        imageAsset: json['imageAsset']?.toString(),
        illustrationKey: (json['illustrationKey'] ?? 'monstera').toString(),
        accentColorValue: (json['accentColorValue'] as num?)?.toInt() ?? 0xFF259460,
        toxicity: ToxicityInfo.fromJson(json['toxicity'] as Map<String, dynamic>?),
        edibility: _enumByName(EdibilityLevel.values, json['edibility'], EdibilityLevel.notEdible),
        notesAr: (json['notesAr'] ?? '').toString(),
        treatmentStepsAr: (json['treatmentStepsAr'] as List? ?? []).map((e) => e.toString()).toList(),
        timeline: (json['timeline'] as List? ?? [])
            .whereType<Map<String, dynamic>>()
            .map(PlantTimelinePhoto.fromJson)
            .toList(),
        createdAt: (json['createdAt'] ?? DateTime.now().toIso8601String()).toString(),
      );
}

class WateringLogEntry {
  final String id;
  final String plantId;
  final String plantNameAr;
  final String action; // watered, snoozed, soil_dry, soil_moist, status_change
  final String noteAr;
  final String timestamp;

  const WateringLogEntry({
    required this.id,
    required this.plantId,
    required this.plantNameAr,
    required this.action,
    required this.noteAr,
    required this.timestamp,
  });

  Map<String, dynamic> toJson() => {
        'id': id,
        'plantId': plantId,
        'plantNameAr': plantNameAr,
        'action': action,
        'noteAr': noteAr,
        'timestamp': timestamp,
      };

  factory WateringLogEntry.fromJson(Map<String, dynamic> json) => WateringLogEntry(
        id: (json['id'] ?? '').toString(),
        plantId: (json['plantId'] ?? '').toString(),
        plantNameAr: (json['plantNameAr'] ?? '').toString(),
        action: (json['action'] ?? 'watered').toString(),
        noteAr: (json['noteAr'] ?? '').toString(),
        timestamp: (json['timestamp'] ?? DateTime.now().toIso8601String()).toString(),
      );
}

class PendingAnalysisItem {
  final String id;
  final String mode; // identify | diagnose
  final String createdAt;
  final String base64Image;
  final String mimeType;
  final String noteAr;
  final String status; // pending | failed
  final String? errorMessageAr;

  const PendingAnalysisItem({
    required this.id,
    required this.mode,
    required this.createdAt,
    required this.base64Image,
    required this.mimeType,
    required this.noteAr,
    this.status = 'pending',
    this.errorMessageAr,
  });

  Map<String, dynamic> toJson() => {
        'id': id,
        'mode': mode,
        'createdAt': createdAt,
        'base64Image': base64Image,
        'mimeType': mimeType,
        'noteAr': noteAr,
        'status': status,
        'errorMessageAr': errorMessageAr,
      };

  factory PendingAnalysisItem.fromJson(Map<String, dynamic> json) => PendingAnalysisItem(
        id: (json['id'] ?? '').toString(),
        mode: (json['mode'] ?? 'identify').toString(),
        createdAt: (json['createdAt'] ?? DateTime.now().toIso8601String()).toString(),
        base64Image: (json['base64Image'] ?? '').toString(),
        mimeType: (json['mimeType'] ?? 'image/jpeg').toString(),
        noteAr: (json['noteAr'] ?? '').toString(),
        status: (json['status'] ?? 'pending').toString(),
        errorMessageAr: json['errorMessageAr']?.toString(),
      );
}

class AnalysisCandidate {
  final String nameAr;
  final String scientificName;
  final int confidence;
  final String reasonAr;

  const AnalysisCandidate({
    required this.nameAr,
    required this.scientificName,
    required this.confidence,
    required this.reasonAr,
  });

  factory AnalysisCandidate.fromJson(Map<String, dynamic> json) => AnalysisCandidate(
        nameAr: (json['nameAr'] ?? '').toString(),
        scientificName: (json['scientificName'] ?? '').toString(),
        confidence: (json['confidence'] as num?)?.toInt() ?? 50,
        reasonAr: (json['reasonAr'] ?? '').toString(),
      );
}

class PlantAnalysisResult {
  final String mode;
  final String nameAr;
  final String scientificName;
  final int confidence;
  final List<AnalysisCandidate> candidates;
  final bool needsExtraPhoto;
  final String extraPhotoMessageAr;
  final ToxicityInfo toxicity;
  final EdibilityLevel edibility;
  final String edibilityNoteAr;
  final String countrySuitabilityAr;
  final int baseDays;
  final WateringMethod method;
  final WateringTiming timing;
  final String wateringGuideAr;
  final String issueTitleAr;
  final String diagnosisSummaryAr;
  final List<String> treatmentSteps;

  const PlantAnalysisResult({
    required this.mode,
    required this.nameAr,
    required this.scientificName,
    required this.confidence,
    required this.candidates,
    required this.needsExtraPhoto,
    required this.extraPhotoMessageAr,
    required this.toxicity,
    required this.edibility,
    required this.edibilityNoteAr,
    required this.countrySuitabilityAr,
    required this.baseDays,
    required this.method,
    required this.timing,
    required this.wateringGuideAr,
    required this.issueTitleAr,
    required this.diagnosisSummaryAr,
    required this.treatmentSteps,
  });

  factory PlantAnalysisResult.fromJson(Map<String, dynamic> json, String mode) {
    final watering = json['watering'] as Map<String, dynamic>? ?? {};
    final diag = json['diagnosis'] as Map<String, dynamic>? ?? {};
    final suitability = json['countrySuitability'] as Map<String, dynamic>? ?? {};
    return PlantAnalysisResult(
      mode: mode,
      nameAr: (json['nameAr'] ?? 'نبتة قيد التحقق').toString(),
      scientificName: (json['scientificName'] ?? 'غير محدد').toString(),
      confidence: (json['confidence'] as num?)?.toInt() ?? 60,
      candidates: (json['candidates'] as List? ?? [])
          .whereType<Map<String, dynamic>>()
          .map(AnalysisCandidate.fromJson)
          .toList(),
      needsExtraPhoto: json['needsExtraPhoto'] == true,
      extraPhotoMessageAr: (json['extraPhotoMessageAr'] ?? 'التقط صورة قريبة للورقة أو الزهرة لرفع الدقة.').toString(),
      toxicity: ToxicityInfo.fromJson(json['toxicity'] as Map<String, dynamic>?),
      edibility: _parseSnakeEdibility(json['edibility']),
      edibilityNoteAr: (json['edibilityNoteAr'] ?? '').toString(),
      countrySuitabilityAr: (suitability['summaryAr'] ?? '').toString(),
      baseDays: (watering['baseDays'] as num?)?.toInt() ?? 5,
      method: _parseSnakeMethod(watering['method']),
      timing: _parseSnakeTiming(watering['timing']),
      wateringGuideAr: (watering['guideAr'] ?? '').toString(),
      issueTitleAr: (diag['issueTitleAr'] ?? '').toString(),
      diagnosisSummaryAr: (diag['summaryAr'] ?? '').toString(),
      treatmentSteps: (diag['steps'] as List? ?? []).map((e) => e.toString()).toList(),
    );
  }
}

class WebSearchSource {
  final String title;
  final String url;

  const WebSearchSource({required this.title, required this.url});

  factory WebSearchSource.fromJson(Map<String, dynamic> json) => WebSearchSource(
        title: (json['title'] ?? '').toString(),
        url: (json['url'] ?? '').toString(),
      );
}

class WebPlantSearchResult {
  final String nameAr;
  final String scientificName;
  final String summaryAr;
  final String countrySuitabilityAr;
  final String lightNeedsAr;
  final String wateringGuideAr;
  final int baseWaterDays;
  final WateringMethod preferredMethod;
  final WateringTiming preferredTiming;
  final String heatTolerance;
  final String acTolerance;
  final ToxicityInfo toxicity;
  final EdibilityLevel edibility;
  final String edibilityNoteAr;
  final String careDetailsAr;
  final List<WebSearchSource> sources;

  const WebPlantSearchResult({
    required this.nameAr,
    required this.scientificName,
    required this.summaryAr,
    required this.countrySuitabilityAr,
    required this.lightNeedsAr,
    required this.wateringGuideAr,
    required this.baseWaterDays,
    required this.preferredMethod,
    required this.preferredTiming,
    required this.heatTolerance,
    required this.acTolerance,
    required this.toxicity,
    required this.edibility,
    required this.edibilityNoteAr,
    required this.careDetailsAr,
    required this.sources,
  });

  factory WebPlantSearchResult.fromJson(Map<String, dynamic> json) => WebPlantSearchResult(
        nameAr: (json['nameAr'] ?? '').toString(),
        scientificName: (json['scientificName'] ?? 'غير محدد').toString(),
        summaryAr: (json['summaryAr'] ?? '').toString(),
        countrySuitabilityAr: (json['countrySuitabilityAr'] ?? '').toString(),
        lightNeedsAr: (json['lightNeedsAr'] ?? '').toString(),
        wateringGuideAr: (json['wateringGuideAr'] ?? '').toString(),
        baseWaterDays: (json['baseWaterDays'] as num?)?.toInt() ?? 4,
        preferredMethod: _parseSnakeMethod(json['preferredMethod']),
        preferredTiming: _parseSnakeTiming(json['preferredTiming']),
        heatTolerance: (json['heatTolerance'] ?? 'medium').toString(),
        acTolerance: (json['acTolerance'] ?? 'medium').toString(),
        toxicity: ToxicityInfo.fromJson(json['toxicity'] as Map<String, dynamic>?),
        edibility: _parseSnakeEdibility(json['edibility']),
        edibilityNoteAr: (json['edibilityNoteAr'] ?? '').toString(),
        careDetailsAr: (json['careDetailsAr'] ?? '').toString(),
        sources: (json['sources'] as List? ?? [])
            .whereType<Map<String, dynamic>>()
            .map(WebSearchSource.fromJson)
            .where((s) => s.url.startsWith('http://') || s.url.startsWith('https://'))
            .toList(),
      );
}

class AppSettings {
  final bool onboardingCompleted;
  final String userNameAr;
  final String cityId;
  final int? customTempC;
  final bool hasKids;
  final bool hasPets;
  final bool useEasternNumerals;
  final bool digestEnabled;
  final String digestTime;
  final bool respectPeakHeat;
  final bool notificationsEnabled;
  final String? lastBackupAt;
  final AppThemeMode themeMode;

  const AppSettings({
    this.onboardingCompleted = false,
    this.userNameAr = 'محب النباتات',
    this.cityId = 'eg-cairo',
    this.customTempC,
    this.hasKids = true,
    this.hasPets = false,
    this.useEasternNumerals = true,
    this.digestEnabled = true,
    this.digestTime = '06:30',
    this.respectPeakHeat = true,
    this.notificationsEnabled = false,
    this.lastBackupAt,
    this.themeMode = AppThemeMode.light,
  });

  AppSettings copyWith({
    bool? onboardingCompleted,
    String? userNameAr,
    String? cityId,
    int? customTempC,
    bool clearCustomTemp = false,
    bool? hasKids,
    bool? hasPets,
    bool? useEasternNumerals,
    bool? digestEnabled,
    String? digestTime,
    bool? respectPeakHeat,
    bool? notificationsEnabled,
    String? lastBackupAt,
    AppThemeMode? themeMode,
  }) =>
      AppSettings(
        onboardingCompleted: onboardingCompleted ?? this.onboardingCompleted,
        userNameAr: userNameAr ?? this.userNameAr,
        cityId: cityId ?? this.cityId,
        customTempC: clearCustomTemp ? null : (customTempC ?? this.customTempC),
        hasKids: hasKids ?? this.hasKids,
        hasPets: hasPets ?? this.hasPets,
        useEasternNumerals: useEasternNumerals ?? this.useEasternNumerals,
        digestEnabled: digestEnabled ?? this.digestEnabled,
        digestTime: digestTime ?? this.digestTime,
        respectPeakHeat: respectPeakHeat ?? this.respectPeakHeat,
        notificationsEnabled: notificationsEnabled ?? this.notificationsEnabled,
        lastBackupAt: lastBackupAt ?? this.lastBackupAt,
        themeMode: themeMode ?? this.themeMode,
      );

  Map<String, dynamic> toJson() => {
        'onboardingCompleted': onboardingCompleted,
        'userNameAr': userNameAr,
        'cityId': cityId,
        'customTempC': customTempC,
        'hasKids': hasKids,
        'hasPets': hasPets,
        'useEasternNumerals': useEasternNumerals,
        'digestEnabled': digestEnabled,
        'digestTime': digestTime,
        'respectPeakHeat': respectPeakHeat,
        'notificationsEnabled': notificationsEnabled,
        'lastBackupAt': lastBackupAt,
        'themeMode': themeMode.name,
      };

  factory AppSettings.fromJson(Map<String, dynamic> json) => AppSettings(
        onboardingCompleted: json['onboardingCompleted'] == true,
        userNameAr: (json['userNameAr'] ?? 'محب النباتات').toString(),
        cityId: (json['cityId'] ?? 'eg-cairo').toString(),
        customTempC: (json['customTempC'] as num?)?.toInt(),
        hasKids: json['hasKids'] != false,
        hasPets: json['hasPets'] == true,
        useEasternNumerals: json['useEasternNumerals'] != false,
        digestEnabled: json['digestEnabled'] != false,
        digestTime: (json['digestTime'] ?? '06:30').toString(),
        respectPeakHeat: json['respectPeakHeat'] != false,
        notificationsEnabled: json['notificationsEnabled'] == true,
        lastBackupAt: json['lastBackupAt']?.toString(),
        themeMode: _enumByName(AppThemeMode.values, json['themeMode'], AppThemeMode.light),
      );
}

T _enumByName<T extends Enum>(List<T> values, dynamic raw, T fallback) {
  final name = raw?.toString();
  if (name == null) return fallback;
  for (final v in values) {
    if (v.name == name) return v;
  }
  return fallback;
}

WateringMethod _parseSnakeMethod(dynamic raw) {
  switch (raw?.toString()) {
    case 'bottom_water':
    case 'bottomWater':
      return WateringMethod.bottomWater;
    case 'mist':
      return WateringMethod.mist;
    case 'light_surface':
    case 'lightSurface':
      return WateringMethod.lightSurface;
    default:
      return WateringMethod.drenchDrain;
  }
}

WateringTiming _parseSnakeTiming(dynamic raw) {
  switch (raw?.toString()) {
    case 'sunset':
      return WateringTiming.sunset;
    case 'either':
      return WateringTiming.either;
    default:
      return WateringTiming.earlyMorning;
  }
}

EdibilityLevel _parseSnakeEdibility(dynamic raw) {
  switch (raw?.toString()) {
    case 'edible':
      return EdibilityLevel.edible;
    case 'not_edible':
    case 'notEdible':
      return EdibilityLevel.notEdible;
    default:
      return EdibilityLevel.uncertain;
  }
}
