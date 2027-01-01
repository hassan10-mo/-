import 'dart:math';
import '../models/plant_models.dart';

const Map<PlantStatus, double> statusMultipliers = {
  PlantStatus.healthy: 1.0,
  PlantStatus.thirsty: 0.65,
  PlantStatus.needsLight: 1.15,
  PlantStatus.treating: 0.8,
  PlantStatus.dormant: 1.6,
  PlantStatus.repotted: 0.75,
};

String statusLabelAr(PlantStatus status) {
  switch (status) {
    case PlantStatus.healthy:
      return 'مرتوية';
    case PlantStatus.thirsty:
      return 'عطشى';
    case PlantStatus.needsLight:
      return 'تحتاج إضاءة';
    case PlantStatus.treating:
      return 'قيد العلاج';
    case PlantStatus.dormant:
      return 'سكون';
    case PlantStatus.repotted:
      return 'مغروسة حديثًا';
  }
}

String wateringMethodTitleAr(WateringMethod method) {
  switch (method) {
    case WateringMethod.drenchDrain:
      return 'ري غامر مع تصريف';
    case WateringMethod.bottomWater:
      return 'الري من القاعدة';
    case WateringMethod.mist:
      return 'رذاذ مرطّب خفيف';
    case WateringMethod.lightSurface:
      return 'ري سطحي معتدل';
  }
}

String locationLabelAr(LocationZone zone) {
  switch (zone) {
    case LocationZone.indoorAc:
      return 'داخل البيت (مكيّف)';
    case LocationZone.indoorWindow:
      return 'قرب النافذة';
    case LocationZone.balconyShaded:
      return 'شرفة مظللة';
    case LocationZone.balconySun:
      return 'شرفة مشمسة';
    case LocationZone.kitchenSill:
      return 'نافذة المطبخ';
  }
}

double getClimateFactor(ClimateProfile climate, {int? effectiveTempC}) {
  final temp = effectiveTempC ?? climate.avgTempC;
  var factor = 1.0;
  if (temp >= 36) {
    factor *= 0.65;
  } else if (temp >= 30) {
    factor *= 0.8;
  } else if (temp >= 24) {
    factor *= 0.92;
  } else if (temp <= 14) {
    factor *= 1.25;
  } else if (temp <= 19) {
    factor *= 1.1;
  }

  if (climate.humidityPct <= 30) {
    factor *= 0.88;
  } else if (climate.humidityPct >= 65) {
    factor *= 1.15;
  }
  return max(0.45, min(1.6, factor));
}

double getLocationFactor(LocationZone zone, bool hasAC, bool hasDirectSun) {
  var factor = 1.0;
  if (zone == LocationZone.balconySun || hasDirectSun) {
    factor *= 0.78;
  } else if (zone == LocationZone.balconyShaded) {
    factor *= 0.9;
  } else if (zone == LocationZone.indoorAc || hasAC) {
    factor *= 0.92;
  } else if (zone == LocationZone.kitchenSill) {
    factor *= 0.95;
  }
  return max(0.6, min(1.25, factor));
}

double getSoilFactor(bool? isSoilDry) {
  if (isSoilDry == true) return 0.25;
  if (isSoilDry == false) return 1.35;
  return 1.0;
}

class WateringCalcResult {
  final int intervalDays;
  final String nextDueIso;
  final String reasonSummaryAr;

  const WateringCalcResult({
    required this.intervalDays,
    required this.nextDueIso,
    required this.reasonSummaryAr,
  });
}

WateringCalcResult calculateNextWatering({
  required int baseDays,
  required PlantStatus status,
  required ClimateProfile climate,
  int? effectiveTempC,
  required LocationZone locationZone,
  required bool hasAC,
  required bool hasDirectSun,
  required String lastWateredAt,
  bool? isSoilDry,
}) {
  final mult = statusMultipliers[status] ?? 1.0;
  final cFactor = getClimateFactor(climate, effectiveTempC: effectiveTempC);
  final lFactor = getLocationFactor(locationZone, hasAC, hasDirectSun);
  final sFactor = getSoilFactor(isSoilDry);

  final rawDays = baseDays * mult * cFactor * lFactor * sFactor;
  final intervalDays = isSoilDry == true ? 0 : max(1, min(30, rawDays.round()));

  final now = DateTime.now();
  final anchor = DateTime.tryParse(lastWateredAt) ?? now;
  final due = isSoilDry == true ? now : anchor.add(Duration(days: intervalDays));

  final parts = <String>[];
  if (isSoilDry == true) {
    parts.add('التربة جافة الآن — يُنصح بالري اليوم.');
  } else if (isSoilDry == false) {
    parts.add('التربة لا تزال رطبة — تم تأجيل الموعد تلقائيًا.');
  }
  final temp = effectiveTempC ?? climate.avgTempC;
  if (temp >= 30) parts.add('حرارة عالية اليوم تقلّص الفاصل الزمني.');
  if (temp <= 15) parts.add('الجو بارد اليوم ويطيل الفاصل الزمني.');
  if (hasAC) parts.add('هواء التكييف يجفف السطح أسرع.');

  return WateringCalcResult(
    intervalDays: intervalDays,
    nextDueIso: due.toIso8601String(),
    reasonSummaryAr: parts.isEmpty ? 'جدول متوازن حسب النوع والمناخ المحلي.' : parts.join(' '),
  );
}

int getDaysUntilDue(MyPlantRecord plant) {
  final dueBase = DateTime.tryParse(plant.nextWaterDueAt) ?? DateTime.now();
  final snooze = plant.snoozedUntilAt != null ? DateTime.tryParse(plant.snoozedUntilAt!) : null;
  final effective = (snooze != null && snooze.isAfter(dueBase)) ? snooze : dueBase;

  final now = DateTime.now();
  final startToday = DateTime(now.year, now.month, now.day);
  final startDue = DateTime(effective.year, effective.month, effective.day);
  return startDue.difference(startToday).inDays;
}

class WateringDigest {
  final List<MyPlantRecord> overdue;
  final List<MyPlantRecord> dueToday;
  final List<MyPlantRecord> upcomingSoon;
  final List<MyPlantRecord> stable;

  const WateringDigest({
    required this.overdue,
    required this.dueToday,
    required this.upcomingSoon,
    required this.stable,
  });
}

WateringDigest buildWateringDigest(List<MyPlantRecord> plants) {
  final overdue = <MyPlantRecord>[];
  final dueToday = <MyPlantRecord>[];
  final upcomingSoon = <MyPlantRecord>[];
  final stable = <MyPlantRecord>[];

  for (final p in plants) {
    final diff = getDaysUntilDue(p);
    if (diff < 0) {
      overdue.add(p);
    } else if (diff == 0) {
      dueToday.add(p);
    } else if (diff <= 2) {
      upcomingSoon.add(p);
    } else {
      stable.add(p);
    }
  }
  return WateringDigest(overdue: overdue, dueToday: dueToday, upcomingSoon: upcomingSoon, stable: stable);
}

String optimalTimingLabelAr(WateringTiming preferred, int tempC) {
  if (tempC >= 30) {
    return preferred == WateringTiming.sunset ? 'توقيت الغروب (٥:٣٠–٧:٣٠ م)' : 'الصباح الباكر (٦:٠٠–٨:٣٠ ص)';
  }
  return preferred == WateringTiming.sunset ? 'المساء اللطيف (٥:٠٠–٧:٠٠ م)' : 'الصباح المشرق (٧:٠٠–٩:٣٠ ص)';
}
