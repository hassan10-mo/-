import 'package:flutter/material.dart';
import '../models/plant_models.dart';
import '../state/app_controller.dart';
import '../theme/app_theme.dart';
import '../utils/arabic_utils.dart';
import '../utils/watering_engine.dart';
import '../widgets/shared_widgets.dart';

class MyGardenScreen extends StatefulWidget {
  final AppController controller;
  const MyGardenScreen({super.key, required this.controller});

  @override
  State<MyGardenScreen> createState() => _MyGardenScreenState();
}

class _MyGardenScreenState extends State<MyGardenScreen> {
  String _filter = 'today'; // today | stable | treating

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final useEastern = c.settings.useEasternNumerals;

    final list = c.myPlants.where((p) {
      final diff = getDaysUntilDue(p);
      if (_filter == 'today') return diff <= 0 || p.status == PlantStatus.thirsty;
      if (_filter == 'treating') return p.status == PlantStatus.treating;
      return diff > 0 && p.status != PlantStatus.treating && p.status != PlantStatus.thirsty;
    }).toList();

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
          child: Row(
            children: [
              _FilterChipButton(label: 'تحتاج عناية', active: _filter == 'today', onTap: () => setState(() => _filter = 'today')),
              const SizedBox(width: 8),
              _FilterChipButton(label: 'مستقرة', active: _filter == 'stable', onTap: () => setState(() => _filter = 'stable')),
              const SizedBox(width: 8),
              _FilterChipButton(label: 'قيد العلاج', active: _filter == 'treating', onTap: () => setState(() => _filter = 'treating')),
            ],
          ),
        ),
        Expanded(
          child: list.isEmpty
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(Icons.eco_outlined, size: 48, color: AppColors.primary),
                        const SizedBox(height: 10),
                        const Text('لا توجد نباتات في هذا القسم حاليًا.', style: TextStyle(fontWeight: FontWeight.w700)),
                        const SizedBox(height: 10),
                        FilledButton.tonal(
                          onPressed: () => c.setTab(3),
                          child: const Text('أضف نبتة من استكشف'),
                        ),
                      ],
                    ),
                  ),
                )
              : ListView.builder(
                  padding: const EdgeInsets.all(16),
                  itemCount: list.length,
                  itemBuilder: (context, idx) {
                    final plant = list[idx];
                    final diff = getDaysUntilDue(plant);
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: Card(
                        child: ExpansionTile(
                          tilePadding: const EdgeInsets.all(14),
                          childrenPadding: const EdgeInsets.fromLTRB(14, 0, 14, 14),
                          leading: ClipRRect(
                            borderRadius: BorderRadius.circular(14),
                            child: SizedBox(
                              width: 58,
                              height: 58,
                              child: PlantVisual(imageAsset: plant.imageAsset, accentColorValue: plant.accentColorValue),
                            ),
                          ),
                          title: Row(
                            children: [
                              Flexible(
                                child: Text(plant.nicknameAr,
                                    style: const TextStyle(fontWeight: FontWeight.w800), overflow: TextOverflow.ellipsis),
                              ),
                              const SizedBox(width: 8),
                              StatusBadge(status: plant.status),
                            ],
                          ),
                          subtitle: Padding(
                            padding: const EdgeInsets.only(top: 4),
                            child: Text(
                              '${plant.locationLabelAr} · ${formatRelativeDays(diff, useEastern)}',
                              style: const TextStyle(fontSize: 12),
                            ),
                          ),
                          children: [
                            const Divider(),
                            Align(
                              alignment: Alignment.centerRight,
                              child: Text(
                                'طريقة الري: ${wateringMethodTitleAr(plant.preferredMethod)} (${formatEveryDays(plant.baseWaterDays, useEastern)})',
                                style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13),
                              ),
                            ),
                            const SizedBox(height: 6),
                            Align(
                              alignment: Alignment.centerRight,
                              child: Text(plant.wateringGuideAr, style: const TextStyle(fontSize: 12, height: 1.5)),
                            ),
                            const SizedBox(height: 6),
                            Align(
                              alignment: Alignment.centerRight,
                              child: Text(
                                'أفضل توقيت: ${optimalTimingLabelAr(plant.preferredTiming, c.effectiveTempC)}',
                                style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: AppColors.primary),
                              ),
                            ),
                            const SizedBox(height: 12),
                            Wrap(
                              spacing: 8,
                              runSpacing: 8,
                              children: [
                                FilledButton.icon(
                                  style: FilledButton.styleFrom(backgroundColor: AppColors.primary, foregroundColor: Colors.white),
                                  onPressed: () => c.waterPlantToday(plant.id),
                                  icon: const Icon(Icons.water_drop_rounded, size: 16),
                                  label: const Text('تم الري اليوم'),
                                ),
                                OutlinedButton(
                                  onPressed: () => c.snoozePlant(plant.id, 24),
                                  child: Text('تأجيل ${formatNum(24, useEastern)} ساعة'),
                                ),
                                OutlinedButton(
                                  onPressed: () => c.checkSoil(plant.id, true),
                                  child: const Text('التربة جافة'),
                                ),
                                OutlinedButton(
                                  onPressed: () => c.checkSoil(plant.id, false),
                                  child: const Text('التربة رطبة'),
                                ),
                                TextButton.icon(
                                  style: TextButton.styleFrom(foregroundColor: AppColors.coral),
                                  onPressed: () => c.removePlant(plant.id),
                                  icon: const Icon(Icons.delete_outline_rounded, size: 18),
                                  label: const Text('حذف'),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
        ),
      ],
    );
  }
}

class _FilterChipButton extends StatelessWidget {
  final String label;
  final bool active;
  final VoidCallback onTap;
  const _FilterChipButton({required this.label, required this.active, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: FilledButton(
        style: FilledButton.styleFrom(
          backgroundColor: active ? AppColors.primary : Colors.transparent,
          foregroundColor: active ? Colors.white : Theme.of(context).textTheme.bodyMedium?.color,
          side: BorderSide(color: active ? AppColors.primary : AppColors.lightBorder),
          padding: const EdgeInsets.symmetric(vertical: 10),
        ),
        onPressed: onTap,
        child: Text(label, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
      ),
    );
  }
}
