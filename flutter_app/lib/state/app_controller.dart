import 'package:flutter/foundation.dart';
import '../data/countries.dart';
import '../models/plant_models.dart';
import '../services/backup_service.dart';
import '../services/local_store.dart';
import '../utils/watering_engine.dart';

class AppController extends ChangeNotifier {
  final LocalStore _store = LocalStore();
  final BackupService _backup = BackupService();

  bool hydrated = false;
  int currentTab = 0;
  String initialScanMode = 'identify';

  AppSettings settings = const AppSettings();
  List<MyPlantRecord> myPlants = [];
  List<WateringLogEntry> wateringLogs = [];
  List<PendingAnalysisItem> pendingQueue = [];

  ClimateProfile get climate => findCityById(settings.cityId);
  int get effectiveTempC => settings.customTempC ?? climate.avgTempC;
  bool get isDark => settings.themeMode == AppThemeMode.dark;

  Future<void> init() async {
    final loaded = await _store.load();
    settings = loaded.settings;
    myPlants = loaded.myPlants;
    wateringLogs = loaded.wateringLogs;
    pendingQueue = loaded.pendingQueue;
    hydrated = true;
    notifyListeners();
  }

  Future<void> _persist() async {
    await _store.save(LocalDatabaseState(
      settings: settings,
      myPlants: myPlants,
      wateringLogs: wateringLogs,
      pendingQueue: pendingQueue,
    ));
  }

  void setTab(int index, {String? scanMode}) {
    currentTab = index;
    if (scanMode != null) initialScanMode = scanMode;
    notifyListeners();
  }

  Future<void> updateSettings(AppSettings next) async {
    settings = next;
    notifyListeners();
    await _persist();
  }

  Future<void> toggleTheme() async {
    final nextMode = isDark ? AppThemeMode.light : AppThemeMode.dark;
    await updateSettings(settings.copyWith(themeMode: nextMode));
  }

  Future<void> waterPlantToday(String plantId) async {
    final nowIso = DateTime.now().toIso8601String();
    String plantName = '';
    myPlants = myPlants.map((p) {
      if (p.id != plantId) return p;
      plantName = p.nicknameAr;
      final calc = calculateNextWatering(
        baseDays: p.baseWaterDays,
        status: p.status == PlantStatus.thirsty ? PlantStatus.healthy : p.status,
        climate: climate,
        effectiveTempC: settings.customTempC,
        locationZone: p.locationZone,
        hasAC: p.hasAC,
        hasDirectSun: p.hasDirectSun,
        lastWateredAt: nowIso,
      );
      return p.copyWith(
        status: p.status == PlantStatus.thirsty ? PlantStatus.healthy : p.status,
        lastWateredAt: nowIso,
        nextWaterDueAt: calc.nextDueIso,
        clearSnooze: true,
      );
    }).toList();

    wateringLogs = [
      WateringLogEntry(
        id: 'log-${DateTime.now().millisecondsSinceEpoch}',
        plantId: plantId,
        plantNameAr: plantName,
        action: 'watered',
        noteAr: 'تم تسجيل الري اليوم بنجاح.',
        timestamp: nowIso,
      ),
      ...wateringLogs,
    ];
    notifyListeners();
    await _persist();
  }

  Future<void> snoozePlant(String plantId, int hours) async {
    final until = DateTime.now().add(Duration(hours: hours)).toIso8601String();
    String plantName = '';
    myPlants = myPlants.map((p) {
      if (p.id != plantId) return p;
      plantName = p.nicknameAr;
      return p.copyWith(snoozedUntilAt: until);
    }).toList();

    wateringLogs = [
      WateringLogEntry(
        id: 'log-${DateTime.now().millisecondsSinceEpoch}',
        plantId: plantId,
        plantNameAr: plantName,
        action: 'snoozed',
        noteAr: 'تأجيل الري لمدة $hours ساعة.',
        timestamp: DateTime.now().toIso8601String(),
      ),
      ...wateringLogs,
    ];
    notifyListeners();
    await _persist();
  }

  Future<void> checkSoil(String plantId, bool isDry) async {
    final nowIso = DateTime.now().toIso8601String();
    String plantName = '';
    myPlants = myPlants.map((p) {
      if (p.id != plantId) return p;
      plantName = p.nicknameAr;
      final calc = calculateNextWatering(
        baseDays: p.baseWaterDays,
        status: isDry ? PlantStatus.thirsty : p.status,
        climate: climate,
        effectiveTempC: settings.customTempC,
        locationZone: p.locationZone,
        hasAC: p.hasAC,
        hasDirectSun: p.hasDirectSun,
        lastWateredAt: p.lastWateredAt,
        isSoilDry: isDry,
      );
      return p.copyWith(
        status: isDry ? PlantStatus.thirsty : p.status,
        lastSoilDryCheck: isDry,
        lastSoilCheckAt: nowIso,
        nextWaterDueAt: calc.nextDueIso,
      );
    }).toList();

    wateringLogs = [
      WateringLogEntry(
        id: 'log-${DateTime.now().millisecondsSinceEpoch}',
        plantId: plantId,
        plantNameAr: plantName,
        action: isDry ? 'soil_dry' : 'soil_moist',
        noteAr: isDry ? 'فحص التربة: جافة (تحتاج ري).' : 'فحص التربة: رطبة (تم تأجيل الموعد).',
        timestamp: nowIso,
      ),
      ...wateringLogs,
    ];
    notifyListeners();
    await _persist();
  }

  Future<void> addSpeciesToGarden(PlantSpecies species) async {
    final nowIso = DateTime.now().toIso8601String();
    final isIndoor = species.acTolerance == 'high';
    final zone = isIndoor ? LocationZone.indoorAc : LocationZone.balconySun;
    final calc = calculateNextWatering(
      baseDays: species.baseWaterDays,
      status: PlantStatus.healthy,
      climate: climate,
      effectiveTempC: settings.customTempC,
      locationZone: zone,
      hasAC: isIndoor,
      hasDirectSun: !isIndoor,
      lastWateredAt: nowIso,
    );

    final record = MyPlantRecord(
      id: 'plant-${DateTime.now().millisecondsSinceEpoch}',
      speciesId: species.id,
      nameAr: species.nameAr,
      scientificName: species.scientificName,
      nicknameAr: species.nameAr,
      locationZone: zone,
      locationLabelAr: locationLabelAr(zone),
      hasAC: isIndoor,
      hasDirectSun: !isIndoor,
      status: PlantStatus.healthy,
      baseWaterDays: species.baseWaterDays,
      preferredMethod: species.preferredMethod,
      preferredTiming: species.preferredTiming,
      wateringGuideAr: species.wateringGuideAr,
      lastWateredAt: nowIso,
      nextWaterDueAt: calc.nextDueIso,
      imageAsset: species.imageAsset,
      illustrationKey: species.illustrationKey,
      accentColorValue: species.accentColorValue,
      toxicity: species.toxicity,
      edibility: species.edibility,
      notesAr: species.summaryAr,
      treatmentStepsAr: species.commonIssuesAr.isNotEmpty ? species.commonIssuesAr.first.steps : const [],
      createdAt: nowIso,
    );

    myPlants = [record, ...myPlants];
    notifyListeners();
    await _persist();
  }

  Future<void> removePlant(String plantId) async {
    myPlants = myPlants.where((p) => p.id != plantId).toList();
    notifyListeners();
    await _persist();
  }

  Future<void> enqueueOfflinePhoto(PendingAnalysisItem item) async {
    pendingQueue = [item, ...pendingQueue];
    notifyListeners();
    await _persist();
  }

  Future<void> removeQueuedPhoto(String id) async {
    pendingQueue = pendingQueue.where((q) => q.id != id).toList();
    notifyListeners();
    await _persist();
  }

  Future<String> exportBackupZip() async {
    final name = await _backup.exportAndShareZip(LocalDatabaseState(
      settings: settings,
      myPlants: myPlants,
      wateringLogs: wateringLogs,
      pendingQueue: pendingQueue,
    ));
    settings = settings.copyWith(lastBackupAt: DateTime.now().toIso8601String());
    notifyListeners();
    await _persist();
    return name;
  }

  Future<bool> importBackupZip() async {
    final restored = await _backup.pickAndImportZip();
    if (restored == null) return false;
    settings = restored.settings.copyWith(onboardingCompleted: true);
    myPlants = restored.myPlants;
    wateringLogs = restored.wateringLogs;
    pendingQueue = restored.pendingQueue;
    notifyListeners();
    await _persist();
    return true;
  }
}
