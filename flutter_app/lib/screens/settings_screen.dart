import 'package:flutter/material.dart';
import '../data/countries.dart';
import '../state/app_controller.dart';
import '../theme/app_theme.dart';
import '../utils/arabic_utils.dart';
import '../widgets/shared_widgets.dart';

class SettingsScreen extends StatefulWidget {
  final AppController controller;
  const SettingsScreen({super.key, required this.controller});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  bool _busy = false;

  Future<void> _exportZip() async {
    setState(() => _busy = true);
    try {
      final name = await widget.controller.exportBackupZip();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('تم تجهيز ملف النقل: $name')));
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('تعذر التصدير: $e')));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _importZip() async {
    setState(() => _busy = true);
    try {
      final ok = await widget.controller.importBackupZip();
      if (!mounted) return;
      if (ok) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تمت استعادة بياناتك بنجاح على هذا الهاتف!')));
      }
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('تعذر الاستيراد: $e')));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final s = c.settings;
    final useEastern = s.useEasternNumerals;
    final photosCount = c.myPlants.fold<int>(0, (sum, p) => sum + p.timeline.length);

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        const Text('الإعدادات', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
        const SizedBox(height: 12),

        // Phone-to-phone transfer ZIP card (NO Play Store or Adaptive Icon clutter!)
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text('نقل وتصدير بياناتك لهاتف آخر (ZIP)', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
                const SizedBox(height: 6),
                Text(
                  'انقل جميع نباتاتك وسجلات الري والصور المصغّرة وإعداداتك عند تغيير الهاتف دون الحاجة لتسجيل دخول سحابي.',
                  style: TextStyle(fontSize: 12, color: c.isDark ? AppColors.darkMuted : AppColors.lightMuted),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    _MiniCount(label: 'نباتات محفوظة', value: formatNum(c.myPlants.length, useEastern)),
                    const SizedBox(width: 8),
                    _MiniCount(label: 'سجلات الري', value: formatNum(c.wateringLogs.length, useEastern)),
                  ],
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    _MiniCount(label: 'صور مصغّرة', value: formatNum(photosCount, useEastern)),
                    const SizedBox(width: 8),
                    _MiniCount(label: 'صور بالانتظار', value: formatNum(c.pendingQueue.length, useEastern)),
                  ],
                ),
                const SizedBox(height: 14),
                FilledButton.icon(
                  style: FilledButton.styleFrom(
                    backgroundColor: AppColors.primary,
                    foregroundColor: Colors.white,
                    minimumSize: const Size.fromHeight(48),
                  ),
                  onPressed: _busy ? null : _exportZip,
                  icon: const Icon(Icons.share_rounded, size: 18),
                  label: const Text('تصدير ومشاركة لهاتف آخر (ZIP)'),
                ),
                const SizedBox(height: 8),
                OutlinedButton.icon(
                  style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(48)),
                  onPressed: _busy ? null : _importZip,
                  icon: const Icon(Icons.file_upload_outlined, size: 18),
                  label: const Text('استيراد البيانات على الهاتف الجديد (ZIP)'),
                ),
                const SizedBox(height: 12),
                Text(
                  'خطوات النقل عند تغيير الهاتف:\n'
                  '١. اضغط «تصدير ومشاركة» وأرسل ملف ZIP لهاتفك الجديد.\n'
                  '٢. افتح تطبيق نبتتي على الهاتف الجديد.\n'
                  '٣. اضغط «استيراد البيانات» واختر الملف لاستعادة كل شيء فورًا.',
                  style: TextStyle(fontSize: 12, height: 1.6, color: c.isDark ? AppColors.darkMuted : AppColors.lightMuted),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),

        // Appearance & Locale Card
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text('المظهر والتفضيلات', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                SwitchListTile(
                  value: c.isDark,
                  onChanged: (_) => c.toggleTheme(),
                  title: Text(c.isDark ? 'الوضع الليلي الهادئ' : 'الوضع النهاري المشرق'),
                  secondary: Icon(c.isDark ? Icons.nightlight_round : Icons.wb_sunny_rounded),
                  contentPadding: EdgeInsets.zero,
                ),
                SwitchListTile(
                  value: s.useEasternNumerals,
                  onChanged: (v) => c.updateSettings(s.copyWith(useEasternNumerals: v)),
                  title: const Text('الأرقام العربية الشرقية (٠١٢٣٤٥٦٧٨٩)'),
                  contentPadding: EdgeInsets.zero,
                ),
                const SizedBox(height: 8),
                DropdownButtonFormField<String>(
                  value: s.cityId,
                  decoration: const InputDecoration(labelText: 'البلد والمدينة', border: OutlineInputBorder()),
                  items: arabCities
                      .map((city) => DropdownMenuItem(value: city.id, child: Text('${city.countryAr} - ${city.cityAr}')))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) c.updateSettings(s.copyWith(cityId: v, clearCustomTemp: true));
                  },
                ),
                const SizedBox(height: 8),
                SwitchListTile(
                  value: s.hasKids,
                  onChanged: (v) => c.updateSettings(s.copyWith(hasKids: v)),
                  title: const Text('يوجد أطفال في المنزل'),
                  contentPadding: EdgeInsets.zero,
                ),
                SwitchListTile(
                  value: s.hasPets,
                  onChanged: (v) => c.updateSettings(s.copyWith(hasPets: v)),
                  title: const Text('يوجد حيوانات أليفة'),
                  contentPadding: EdgeInsets.zero,
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),

        // Privacy & Disclaimer
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: const [
                Text('سياسة الخصوصية وإخلاء المسؤولية', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                SizedBox(height: 6),
                Text(
                  'تُحفظ جميع نباتاتك وصورك وجداول الري محليًا داخل جهازك دون إجبارك على إنشاء حساب سحابي.',
                  style: TextStyle(fontSize: 12, height: 1.5),
                ),
                SizedBox(height: 10),
                SafetyDisclaimer(),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _MiniCount extends StatelessWidget {
  final String label;
  final String value;
  const _MiniCount({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 12),
        decoration: BoxDecoration(
          color: isDark ? AppColors.darkSurfaceAlt : AppColors.lightSurfaceAlt,
          borderRadius: BorderRadius.circular(14),
        ),
        child: Column(
          children: [
            Text(value, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
            Text(label, style: TextStyle(fontSize: 11, color: isDark ? AppColors.darkMuted : AppColors.lightMuted)),
          ],
        ),
      ),
    );
  }
}
