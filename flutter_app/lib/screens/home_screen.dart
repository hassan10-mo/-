import 'package:flutter/material.dart';
import '../state/app_controller.dart';
import '../theme/app_theme.dart';
import '../utils/arabic_utils.dart';
import '../utils/watering_engine.dart';
import '../widgets/shared_widgets.dart';

class HomeScreen extends StatelessWidget {
  final AppController controller;
  const HomeScreen({super.key, required this.controller});

  @override
  Widget build(BuildContext context) {
    final c = controller;
    final climate = c.climate;
    final useEastern = c.settings.useEasternNumerals;
    final digest = buildWateringDigest(c.myPlants);
    final dueList = [...digest.overdue, ...digest.dueToday];
    final treatingCount = c.myPlants.where((p) => p.status.name == 'treating').length;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // Welcome Hero Card
        Card(
          child: ClipRRect(
            borderRadius: BorderRadius.circular(24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                SizedBox(
                  height: 155,
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      Image.asset('assets/images/hero_sunny_garden_1798790174544.jpg', fit: BoxFit.cover),
                      Container(
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            begin: Alignment.bottomCenter,
                            end: Alignment.topCenter,
                            colors: [Colors.black.withOpacity(0.65), Colors.transparent],
                          ),
                        ),
                      ),
                      Positioned(
                        right: 16,
                        left: 16,
                        bottom: 14,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              '${climate.cityAr}، ${climate.countryAr} · رطوبة ${formatNum(climate.humidityPct, useEastern)}٪',
                              style: const TextStyle(color: Colors.white70, fontSize: 12, fontWeight: FontWeight.w600),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              'أهلًا ${c.settings.userNameAr}، يومك أخضر ومشرق',
                              style: const TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w800),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        climate.climateNoteAr,
                        style: TextStyle(fontSize: 13, color: c.isDark ? AppColors.darkMuted : AppColors.lightMuted),
                      ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Expanded(child: _StatPill(label: 'حرارة اليوم', value: formatTemp(c.effectiveTempC, useEastern))),
                          const SizedBox(width: 8),
                          Expanded(
                            child: _StatPill(
                              label: 'أفضل توقيت',
                              value: c.effectiveTempC >= 30 ? 'الصباح الباكر' : 'الصباح المشرق',
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),

        // Prominent "My Plants" Card
        InkWell(
          borderRadius: BorderRadius.circular(24),
          onTap: () => c.setTab(1),
          child: Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: const LinearGradient(colors: [Color(0xFF259460), Color(0xFF1D7A4F)]),
              borderRadius: BorderRadius.circular(24),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('نباتاتي', style: TextStyle(color: Colors.white, fontSize: 24, fontWeight: FontWeight.w800)),
                      const SizedBox(height: 4),
                      Text(
                        '${formatNum(c.myPlants.length, useEastern)} نباتات · ${formatNum(dueList.length, useEastern)} تحتاج عناية اليوم · ${formatNum(treatingCount, useEastern)} قيد العلاج',
                        style: const TextStyle(color: Colors.white70, fontSize: 12, fontWeight: FontWeight.w600),
                      ),
                    ],
                  ),
                ),
                const CircleAvatar(
                  backgroundColor: Colors.white24,
                  child: Icon(Icons.local_florist_rounded, color: Colors.white),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),

        // Dual Camera Action Card
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('المسح الفوري بالكاميرا', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
                const SizedBox(height: 4),
                Text(
                  'حفظ تلقائي في قائمة الانتظار عند انقطاع الإنترنت.',
                  style: TextStyle(fontSize: 12, color: c.isDark ? AppColors.darkMuted : AppColors.lightMuted),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: FilledButton.icon(
                        style: FilledButton.styleFrom(
                          backgroundColor: AppColors.primary,
                          foregroundColor: Colors.white,
                          minimumSize: const Size.fromHeight(48),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                        ),
                        onPressed: () => c.setTab(2, scanMode: 'identify'),
                        icon: const Icon(Icons.camera_alt_rounded, size: 18),
                        label: const Text('تعرّف على نبتة'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: FilledButton.tonalIcon(
                        style: FilledButton.styleFrom(
                          minimumSize: const Size.fromHeight(48),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                        ),
                        onPressed: () => c.setTab(2, scanMode: 'diagnose'),
                        icon: const Icon(Icons.medical_services_rounded, size: 18),
                        label: const Text('افحص المشكلة'),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),

        // Today's Watering Digest
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Text('ملخص الري اليوم', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
            TextButton(onPressed: () => c.setTab(1), child: Text('عرض الكل (${formatNum(c.myPlants.length, useEastern)})')),
          ],
        ),
        if (dueList.isEmpty)
          Card(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Row(
                children: const [
                  Icon(Icons.check_circle_rounded, color: AppColors.primary),
                  SizedBox(width: 10),
                  Expanded(child: Text('جميع نباتاتك مرتوية ومستقرة اليوم!')),
                ],
              ),
            ),
          )
        else
          ...dueList.map((plant) {
            final diff = getDaysUntilDue(plant);
            return Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Card(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    children: [
                      Row(
                        children: [
                          ClipRRect(
                            borderRadius: BorderRadius.circular(14),
                            child: SizedBox(
                              width: 60,
                              height: 60,
                              child: PlantVisual(imageAsset: plant.imageAsset, accentColorValue: plant.accentColorValue),
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Flexible(
                                      child: Text(plant.nicknameAr,
                                          style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
                                          overflow: TextOverflow.ellipsis),
                                    ),
                                    const SizedBox(width: 8),
                                    StatusBadge(status: plant.status),
                                  ],
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  '${plant.locationLabelAr} · ${formatRelativeDays(diff, useEastern)}',
                                  style: TextStyle(fontSize: 12, color: c.isDark ? AppColors.darkMuted : AppColors.lightMuted),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Expanded(
                            child: FilledButton(
                              style: FilledButton.styleFrom(backgroundColor: AppColors.primary, foregroundColor: Colors.white),
                              onPressed: () => c.waterPlantToday(plant.id),
                              child: const Text('تم الري اليوم'),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: OutlinedButton(
                              onPressed: () => c.snoozePlant(plant.id, 24),
                              child: Text('تأجيل ${formatNum(24, useEastern)} ساعة'),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            );
          }),
        const SizedBox(height: 10),
        Card(
          child: ListTile(
            onTap: () => c.setTab(3),
            leading: const Icon(Icons.explore_rounded, color: AppColors.primary),
            title: Text('استكشف نباتات تناسب ${climate.countryAr}', style: const TextStyle(fontWeight: FontWeight.w800)),
            subtitle: const Text('القرنفل · الورد البلدي · البوتس · نبتة العنكبوت · وبحث الويب'),
            trailing: const Icon(Icons.arrow_back_ios_new_rounded, size: 16),
          ),
        ),
      ],
    );
  }
}

class _StatPill extends StatelessWidget {
  final String label;
  final String value;
  const _StatPill({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 12),
      decoration: BoxDecoration(
        color: isDark ? AppColors.darkSurfaceAlt : AppColors.lightSurfaceAlt,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: TextStyle(fontSize: 11, color: isDark ? AppColors.darkMuted : AppColors.lightMuted)),
          const SizedBox(height: 2),
          Text(value, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w800)),
        ],
      ),
    );
  }
}
