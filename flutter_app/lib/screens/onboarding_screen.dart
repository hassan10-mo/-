import 'package:flutter/material.dart';
import '../data/countries.dart';
import '../state/app_controller.dart';
import '../theme/app_theme.dart';
import '../utils/arabic_utils.dart';

class OnboardingScreen extends StatefulWidget {
  final AppController controller;
  const OnboardingScreen({super.key, required this.controller});

  @override
  State<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends State<OnboardingScreen> {
  late final TextEditingController _nameCtrl;
  late String _cityId;
  late bool _hasKids;
  late bool _hasPets;
  late bool _useEastern;

  @override
  void initState() {
    super.initState();
    final s = widget.controller.settings;
    _nameCtrl = TextEditingController(text: s.userNameAr);
    _cityId = s.cityId;
    _hasKids = s.hasKids;
    _hasPets = s.hasPets;
    _useEastern = s.useEasternNumerals;
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    return Scaffold(
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      ClipRRect(
                        borderRadius: BorderRadius.circular(14),
                        child: Image.asset('assets/images/app_icon_leaf_1798790171956.jpg', width: 44, height: 44, fit: BoxFit.cover),
                      ),
                      const SizedBox(width: 10),
                      const Text('نبتتي', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
                    ],
                  ),
                  FilledButton.tonalIcon(
                    onPressed: () => c.toggleTheme(),
                    icon: Icon(c.isDark ? Icons.wb_sunny_rounded : Icons.nightlight_round),
                    label: Text(c.isDark ? 'نهاري' : 'ليلي'),
                  ),
                ],
              ),
              const SizedBox(height: 24),
              const Text(
                'أهلًا بك في حديقتك المنزلية الذكية',
                style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800, height: 1.3),
              ),
              const SizedBox(height: 8),
              Text(
                'يعمل التطبيق دون إنترنت أولًا ويضبط مواعيد الري حسب مناخ مدينتك.',
                style: TextStyle(color: c.isDark ? AppColors.darkMuted : AppColors.lightMuted, fontSize: 14),
              ),
              const SizedBox(height: 24),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(18),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      TextField(
                        controller: _nameCtrl,
                        decoration: const InputDecoration(
                          labelText: 'اسمك أو لقبك المفضل',
                          border: OutlineInputBorder(),
                        ),
                      ),
                      const SizedBox(height: 16),
                      DropdownButtonFormField<String>(
                        value: _cityId,
                        decoration: const InputDecoration(
                          labelText: 'البلد والمدينة',
                          border: OutlineInputBorder(),
                        ),
                        items: arabCities
                            .map((city) => DropdownMenuItem(
                                  value: city.id,
                                  child: Text('${city.countryAr} - ${city.cityAr} (${formatTemp(city.avgTempC, _useEastern)})'),
                                ))
                            .toList(),
                        onChanged: (v) {
                          if (v != null) setState(() => _cityId = v);
                        },
                      ),
                      const SizedBox(height: 12),
                      SwitchListTile(
                        value: _hasKids,
                        onChanged: (v) => setState(() => _hasKids = v),
                        title: const Text('يوجد أطفال في المنزل'),
                        contentPadding: EdgeInsets.zero,
                      ),
                      SwitchListTile(
                        value: _hasPets,
                        onChanged: (v) => setState(() => _hasPets = v),
                        title: const Text('يوجد حيوانات أليفة (قطط / كلاب)'),
                        contentPadding: EdgeInsets.zero,
                      ),
                      SwitchListTile(
                        value: _useEastern,
                        onChanged: (v) => setState(() => _useEastern = v),
                        title: const Text('الأرقام العربية الشرقية (٠١٢٣٤٥٦٧٨٩)'),
                        contentPadding: EdgeInsets.zero,
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 24),
              FilledButton(
                style: FilledButton.styleFrom(
                  backgroundColor: AppColors.primary,
                  foregroundColor: Colors.white,
                  minimumSize: const Size.fromHeight(54),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
                ),
                onPressed: () {
                  c.updateSettings(
                    c.settings.copyWith(
                      onboardingCompleted: true,
                      userNameAr: _nameCtrl.text.trim().isEmpty ? 'محب النباتات' : _nameCtrl.text.trim(),
                      cityId: _cityId,
                      hasKids: _hasKids,
                      hasPets: _hasPets,
                      useEasternNumerals: _useEastern,
                    ),
                  );
                },
                child: const Text('ابدأ رحلتي الخضراء', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
