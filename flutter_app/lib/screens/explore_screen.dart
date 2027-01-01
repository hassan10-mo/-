import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../data/plants_catalog.dart';
import '../models/plant_models.dart';
import '../services/api_service.dart';
import '../state/app_controller.dart';
import '../theme/app_theme.dart';
import '../utils/arabic_utils.dart';
import '../utils/watering_engine.dart';
import '../widgets/shared_widgets.dart';

class ExploreScreen extends StatefulWidget {
  final AppController controller;
  const ExploreScreen({super.key, required this.controller});

  @override
  State<ExploreScreen> createState() => _ExploreScreenState();
}

class _ExploreScreenState extends State<ExploreScreen> {
  final TextEditingController _searchCtrl = TextEditingController();
  final ApiService _api = ApiService();

  String _filter = 'country';
  bool _webLoading = false;
  String? _webError;
  WebPlantSearchResult? _webResult;

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _openExternal(String url) async {
    final uri = Uri.tryParse(url);
    if (uri != null) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    }
  }

  Future<void> _searchWeb() async {
    final q = _searchCtrl.text.trim();
    if (q.length < 2) return;
    setState(() {
      _webLoading = true;
      _webError = null;
      _webResult = null;
    });
    final c = widget.controller;
    try {
      final res = await _api.searchPlantWeb(
        query: q,
        country: c.climate.countryAr,
        city: c.climate.cityAr,
        tempC: c.effectiveTempC,
      );
      setState(() => _webResult = res);
    } catch (e) {
      setState(() => _webError = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      setState(() => _webLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final climate = c.climate;
    final useEastern = c.settings.useEasternNumerals;
    final q = _searchCtrl.text.trim();

    final filtered = plantsCatalog.where((sp) {
      if (q.isNotEmpty) {
        final hit = matchesArabicQuery(q, [sp.nameAr, sp.scientificName, sp.summaryAr, ...sp.aliasesAr]);
        if (!hit) return false;
      }
      switch (_filter) {
        case 'country':
          return sp.suitableClimateZones.contains(climate.climateZone);
        case 'hot':
          return sp.heatTolerance == 'high';
        case 'ac':
          return sp.acTolerance == 'high';
        case 'safe':
          return sp.isFullySafe;
        case 'herb':
          return sp.edibility == EdibilityLevel.edible || sp.category == PlantCategory.herb;
        default:
          return true;
      }
    }).toList();

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text('استكشف حسب بلدك (${climate.countryAr})', style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
        const SizedBox(height: 10),
        Row(
          children: [
            Expanded(
              child: TextField(
                controller: _searchCtrl,
                onChanged: (_) => setState(() {}),
                decoration: const InputDecoration(
                  hintText: 'ابحث باسم النبتة (قرنفل، ورد بلدي)...',
                  prefixIcon: Icon(Icons.search_rounded),
                  border: OutlineInputBorder(),
                  isDense: true,
                ),
              ),
            ),
            const SizedBox(width: 8),
            FilledButton.icon(
              style: FilledButton.styleFrom(backgroundColor: AppColors.webTeal, foregroundColor: Colors.white),
              onPressed: _webLoading || q.length < 2 ? null : _searchWeb,
              icon: _webLoading
                  ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                  : const Icon(Icons.public_rounded, size: 18),
              label: const Text('بحث الويب'),
            ),
          ],
        ),
        const SizedBox(height: 10),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: [
              _chip('country', 'مناسبة لـ ${climate.countryAr}'),
              _chip('hot', 'تتحمل الحر'),
              _chip('ac', 'الظل المكيّف'),
              _chip('safe', 'آمنة للأسرة'),
              _chip('herb', 'عطرية / للأكل'),
              _chip('all', 'الكل'),
            ],
          ),
        ),
        const SizedBox(height: 12),

        if (_webError != null) ...[
          Card(
            color: c.isDark ? const Color(0xFF3A1E1B) : const Color(0xFFFFF0EC),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(_webError!, style: const TextStyle(fontWeight: FontWeight.w600)),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    children: [
                      ActionChip(
                        avatar: const Icon(Icons.open_in_new_rounded, size: 16),
                        label: const Text('فتح نتائج جوجل'),
                        onPressed: () => _openExternal(
                          'https://www.google.com/search?q=${Uri.encodeComponent('طريقة العناية بنبتة $q ${climate.countryAr}')}',
                        ),
                      ),
                      ActionChip(
                        avatar: const Icon(Icons.menu_book_rounded, size: 16),
                        label: const Text('ويكيبيديا العربية'),
                        onPressed: () => _openExternal(
                          'https://ar.wikipedia.org/w/index.php?search=${Uri.encodeComponent(q)}',
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 12),
        ],

        if (_webResult != null) ...[
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('معلومات مستمدة من صفحات الويب', style: TextStyle(color: AppColors.webTeal, fontWeight: FontWeight.w700, fontSize: 12)),
                  const SizedBox(height: 4),
                  Text(_webResult!.nameAr, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
                  Text(_webResult!.scientificName, style: const TextStyle(fontSize: 12, color: Colors.grey)),
                  const SizedBox(height: 8),
                  Text(_webResult!.careDetailsAr, style: const TextStyle(height: 1.5)),
                  const SizedBox(height: 10),
                  if (_webResult!.sources.isNotEmpty)
                    Wrap(
                      spacing: 8,
                      runSpacing: 6,
                      children: _webResult!.sources
                          .map((s) => ActionChip(
                                avatar: const Icon(Icons.link_rounded, size: 16),
                                label: Text(s.title, overflow: TextOverflow.ellipsis),
                                onPressed: () => _openExternal(s.url),
                              ))
                          .toList(),
                    ),
                  const SizedBox(height: 10),
                  FilledButton.icon(
                    style: FilledButton.styleFrom(backgroundColor: AppColors.primary, foregroundColor: Colors.white),
                    onPressed: () {
                      final w = _webResult!;
                      c.addSpeciesToGarden(PlantSpecies(
                        id: 'web-${DateTime.now().millisecondsSinceEpoch}',
                        nameAr: w.nameAr,
                        scientificName: w.scientificName,
                        category: PlantCategory.flowering,
                        baseWaterDays: w.baseWaterDays,
                        preferredMethod: w.preferredMethod,
                        preferredTiming: w.preferredTiming,
                        wateringGuideAr: w.wateringGuideAr,
                        lightNeedsAr: w.lightNeedsAr,
                        heatTolerance: w.heatTolerance,
                        acTolerance: w.acTolerance,
                        toxicity: w.toxicity,
                        edibility: w.edibility,
                        edibilityNoteAr: w.edibilityNoteAr,
                        suitableClimateZones: [climate.climateZone],
                        summaryAr: w.summaryAr,
                        commonIssuesAr: const [],
                        illustrationKey: 'monstera',
                      ));
                      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('تمت إضافة «${w.nameAr}» إلى نباتاتك.')));
                    },
                    icon: const Icon(Icons.add_rounded),
                    label: const Text('أضف لنباتاتي'),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 12),
        ],

        if (filtered.isEmpty && !_webLoading && _webResult == null)
          Card(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Column(
                children: [
                  const Icon(Icons.public_rounded, size: 42, color: AppColors.webTeal),
                  const SizedBox(height: 8),
                  Text('لم نجد «$q» في الدليل المحلي', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
                  const SizedBox(height: 10),
                  FilledButton.icon(
                    style: FilledButton.styleFrom(backgroundColor: AppColors.webTeal, foregroundColor: Colors.white),
                    onPressed: _searchWeb,
                    icon: const Icon(Icons.public_rounded),
                    label: Text('ابحث عن «$q» في الويب'),
                  ),
                ],
              ),
            ),
          )
        else
          ...filtered.map(
            (sp) => Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Card(
                clipBehavior: Clip.antiAlias,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    SizedBox(
                      height: 165,
                      child: PlantVisual(imageAsset: sp.imageAsset, illustrationKey: sp.illustrationKey, accentColorValue: sp.accentColorValue),
                    ),
                    Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: Text(sp.nameAr, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
                              ),
                              if (sp.isFullySafe) const Icon(Icons.verified_user_rounded, color: AppColors.primary, size: 20),
                            ],
                          ),
                          Text(sp.scientificName, style: const TextStyle(fontSize: 12, color: Colors.grey)),
                          const SizedBox(height: 6),
                          Text(sp.summaryAr, style: const TextStyle(fontSize: 13)),
                          const SizedBox(height: 6),
                          Text(
                            '${formatEveryDays(sp.baseWaterDays, useEastern)} · ${wateringMethodTitleAr(sp.preferredMethod)}',
                            style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: AppColors.primary),
                          ),
                          const SizedBox(height: 10),
                          FilledButton.icon(
                            style: FilledButton.styleFrom(
                              backgroundColor: AppColors.primary,
                              foregroundColor: Colors.white,
                              minimumSize: const Size.fromHeight(44),
                            ),
                            onPressed: () {
                              c.addSpeciesToGarden(sp);
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(content: Text('تمت إضافة «${sp.nameAr}» إلى نباتاتك.')),
                              );
                            },
                            icon: const Icon(Icons.add_rounded, size: 18),
                            label: const Text('أضف لنباتاتي'),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
      ],
    );
  }

  Widget _chip(String id, String label) {
    final active = _filter == id;
    return Padding(
      padding: const EdgeInsets.only(left: 8),
      child: ChoiceChip(
        label: Text(label),
        selected: active,
        onSelected: (_) => setState(() => _filter = id),
      ),
    );
  }
}
