import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import '../data/countries.dart';
import '../data/plants_catalog.dart';
import '../models/plant_models.dart';
import '../utils/watering_engine.dart';

class LocalDatabaseState {
  final AppSettings settings;
  final List<MyPlantRecord> myPlants;
  final List<WateringLogEntry> wateringLogs;
  final List<PendingAnalysisItem> pendingQueue;

  const LocalDatabaseState({
    required this.settings,
    required this.myPlants,
    required this.wateringLogs,
    required this.pendingQueue,
  });

  Map<String, dynamic> toJson() => {
        'schemaVersion': 1,
        'exportedAt': DateTime.now().toIso8601String(),
        'appName': 'نبتتي - My Plant Studio',
        'settings': settings.toJson(),
        'myPlants': myPlants.map((p) => p.toJson()).toList(),
        'wateringLogs': wateringLogs.map((l) => l.toJson()).toList(),
        'pendingQueue': pendingQueue.map((q) => q.toJson()).toList(),
      };

  factory LocalDatabaseState.fromJson(Map<String, dynamic> json) => LocalDatabaseState(
        settings: AppSettings.fromJson(json['settings'] as Map<String, dynamic>? ?? {}),
        myPlants: _hydrateImages(
          (json['myPlants'] as List? ?? []).whereType<Map<String, dynamic>>().map(MyPlantRecord.fromJson).toList(),
        ),
        wateringLogs:
            (json['wateringLogs'] as List? ?? []).whereType<Map<String, dynamic>>().map(WateringLogEntry.fromJson).toList(),
        pendingQueue:
            (json['pendingQueue'] as List? ?? []).whereType<Map<String, dynamic>>().map(PendingAnalysisItem.fromJson).toList(),
      );
}

List<MyPlantRecord> _hydrateImages(List<MyPlantRecord> plants) {
  return plants.map((plant) {
    if (plant.imageAsset != null && plant.imageAsset!.isNotEmpty) return plant;
    final match = plantsCatalog.where((sp) => sp.id == plant.speciesId);
    if (match.isNotEmpty && match.first.imageAsset != null) {
      return plant.copyWith(imageAsset: match.first.imageAsset);
    }
    return plant;
  }).toList();
}

class LocalStore {
  static const _storageKey = 'nabtati_flutter_state_v1';

  static LocalDatabaseState createInitialState() {
    const settings = AppSettings();
    final climate = findCityById(settings.cityId);
    final now = DateTime.now();
    String daysAgo(int d) => now.subtract(Duration(days: d)).toIso8601String();

    final monsteraLast = daysAgo(2);
    final herbsLast = daysAgo(3);
    final bougLast = daysAgo(2);
    final sansLast = daysAgo(4);

    final plants = [
      MyPlantRecord(
        id: 'seed-monstera',
        speciesId: 'monstera-deliciosa',
        nameAr: 'مونستيرا (القفص الصدري)',
        scientificName: 'Monstera deliciosa',
        nicknameAr: 'مونستيرا الصالة',
        locationZone: LocationZone.indoorAc,
        locationLabelAr: 'الصالة الرئيسية · قرب النافذة (مكيّف)',
        hasAC: true,
        hasDirectSun: false,
        status: PlantStatus.healthy,
        baseWaterDays: 7,
        preferredMethod: WateringMethod.drenchDrain,
        preferredTiming: WateringTiming.earlyMorning,
        wateringGuideAr: 'اسقِ ببطء حتى يخرج الماء من فتحات التصريف، ثم فرّغ الصحن السفلي.',
        lastWateredAt: monsteraLast,
        nextWaterDueAt: calculateNextWatering(
          baseDays: 7,
          status: PlantStatus.healthy,
          climate: climate,
          locationZone: LocationZone.indoorAc,
          hasAC: true,
          hasDirectSun: false,
          lastWateredAt: monsteraLast,
        ).nextDueIso,
        imageAsset: 'assets/images/plant_monstera_1798790173362.jpg',
        illustrationKey: 'monstera',
        accentColorValue: 0xFF278057,
        toxicity: ToxicityInfo(humans: ToxicityLevel.mild, cats: ToxicityLevel.toxic, dogs: ToxicityLevel.toxic),
        edibility: EdibilityLevel.notEdible,
        notesAr: 'أطلقت ورقة جديدة هذا الأسبوع.',
        timeline: [
          PlantTimelinePhoto(
            id: 'tl-1',
            takenAt: daysAgo(14),
            noteAr: 'بداية المتابعة بعد نقلها للأصيص الكريمي.',
            imageAsset: 'assets/images/plant_monstera_1798790173362.jpg',
            sizeKB: 182,
          )
        ],
        createdAt: daysAgo(20),
      ),
      MyPlantRecord(
        id: 'seed-mint-basil',
        speciesId: 'mint-basil',
        nameAr: 'نعناع وريحان منزلي',
        scientificName: 'Mentha spicata / Ocimum basilicum',
        nicknameAr: 'أعشاب المطبخ',
        locationZone: LocationZone.kitchenSill,
        locationLabelAr: 'نافذة المطبخ · شمس الصباح',
        hasAC: false,
        hasDirectSun: true,
        status: PlantStatus.thirsty,
        baseWaterDays: 2,
        preferredMethod: WateringMethod.bottomWater,
        preferredTiming: WateringTiming.earlyMorning,
        wateringGuideAr: 'الري من القاعدة ١٥ دقيقة يحمي الأوراق العطرية من الذبول.',
        lastWateredAt: herbsLast,
        nextWaterDueAt: calculateNextWatering(
          baseDays: 2,
          status: PlantStatus.thirsty,
          climate: climate,
          locationZone: LocationZone.kitchenSill,
          hasAC: false,
          hasDirectSun: true,
          lastWateredAt: herbsLast,
          isSoilDry: true,
        ).nextDueIso,
        lastSoilDryCheck: true,
        imageAsset: 'assets/images/plant_mint_basil_1798790175067.jpg',
        illustrationKey: 'herbs',
        accentColorValue: 0xFF3B9668,
        toxicity: ToxicityInfo(humans: ToxicityLevel.safe, cats: ToxicityLevel.mild, dogs: ToxicityLevel.safe),
        edibility: EdibilityLevel.edible,
        notesAr: 'جاهزة لقطف بعض أوراق النعناع للشاي.',
        createdAt: daysAgo(15),
      ),
      MyPlantRecord(
        id: 'seed-bougainvillea',
        speciesId: 'bougainvillea',
        nameAr: 'المجنونة (جهنمية)',
        scientificName: 'Bougainvillea glabra',
        nicknameAr: 'جهنمية الشرفة',
        locationZone: LocationZone.balconySun,
        locationLabelAr: 'الشرفة الجنوبية · شمس مباشرة',
        hasAC: false,
        hasDirectSun: true,
        status: PlantStatus.treating,
        baseWaterDays: 3,
        preferredMethod: WateringMethod.drenchDrain,
        preferredTiming: WateringTiming.sunset,
        wateringGuideAr: 'ري عميق عند الغروب لتفادي ذروة الحرارة مع اعتدال بين الريات.',
        lastWateredAt: bougLast,
        nextWaterDueAt: calculateNextWatering(
          baseDays: 3,
          status: PlantStatus.treating,
          climate: climate,
          locationZone: LocationZone.balconySun,
          hasAC: false,
          hasDirectSun: true,
          lastWateredAt: bougLast,
        ).nextDueIso,
        imageAsset: 'assets/images/plant_bougainvillea_1798790175532.jpg',
        illustrationKey: 'bougainvillea',
        accentColorValue: 0xFFD05C52,
        toxicity: ToxicityInfo(humans: ToxicityLevel.mild, cats: ToxicityLevel.mild, dogs: ToxicityLevel.mild),
        edibility: EdibilityLevel.notEdible,
        treatmentStepsAr: ['رش خفيف بماء فاتر مساءً.', 'فحص فتحات التصريف.', 'الانتظار حتى جفاف أول ٣ سم.'],
        createdAt: daysAgo(30),
      ),
      MyPlantRecord(
        id: 'seed-sansevieria',
        speciesId: 'sansevieria',
        nameAr: 'جلد النمر (سانسيفيريا)',
        scientificName: 'Dracaena trifasciata',
        nicknameAr: 'ركن المكتب الهادئ',
        locationZone: LocationZone.indoorWindow,
        locationLabelAr: 'غرفة المكتب · ضوء هادئ (مكيّف)',
        hasAC: true,
        hasDirectSun: false,
        status: PlantStatus.healthy,
        baseWaterDays: 14,
        preferredMethod: WateringMethod.drenchDrain,
        preferredTiming: WateringTiming.earlyMorning,
        wateringGuideAr: 'اترك التربة تجف بالكامل بين الريات.',
        lastWateredAt: sansLast,
        nextWaterDueAt: calculateNextWatering(
          baseDays: 14,
          status: PlantStatus.healthy,
          climate: climate,
          locationZone: LocationZone.indoorWindow,
          hasAC: true,
          hasDirectSun: false,
          lastWateredAt: sansLast,
        ).nextDueIso,
        imageAsset: 'assets/images/plant_sansevieria_1798790173979.jpg',
        illustrationKey: 'snake',
        accentColorValue: 0xFF2E6E52,
        toxicity: ToxicityInfo(humans: ToxicityLevel.mild, cats: ToxicityLevel.toxic, dogs: ToxicityLevel.toxic),
        edibility: EdibilityLevel.notEdible,
        notesAr: 'مستقرة جدًا وتتحمل انخفاض الإضاءة.',
        createdAt: daysAgo(45),
      ),
    ];

    final logs = [
      WateringLogEntry(
        id: 'log-1',
        plantId: 'seed-monstera',
        plantNameAr: 'مونستيرا الصالة',
        action: 'watered',
        noteAr: 'ري غامر مع تصريف كامل.',
        timestamp: daysAgo(2),
      ),
      WateringLogEntry(
        id: 'log-2',
        plantId: 'seed-mint-basil',
        plantNameAr: 'أعشاب المطبخ',
        action: 'soil_dry',
        noteAr: 'فحص التربة اليدوي أظهر جفاف السطح.',
        timestamp: now.subtract(Duration(hours: 2)).toIso8601String(),
      ),
    ];

    return LocalDatabaseState(
      settings: settings,
      myPlants: plants,
      wateringLogs: logs,
      pendingQueue: const [],
    );
  }

  Future<LocalDatabaseState> load() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getString(_storageKey);
      if (raw != null && raw.isNotEmpty) {
        final decoded = jsonDecode(raw) as Map<String, dynamic>;
        return LocalDatabaseState.fromJson(decoded);
      }
    } catch (_) {
      // Fallback to initial seeded state
    }
    return createInitialState();
  }

  Future<void> save(LocalDatabaseState state) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_storageKey, jsonEncode(state.toJson()));
  }
}
