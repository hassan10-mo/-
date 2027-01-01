import 'dart:convert';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import '../models/plant_models.dart';
import '../services/api_service.dart';
import '../state/app_controller.dart';
import '../theme/app_theme.dart';
import '../utils/arabic_utils.dart';
import '../widgets/shared_widgets.dart';

class ScannerScreen extends StatefulWidget {
  final AppController controller;
  const ScannerScreen({super.key, required this.controller});

  @override
  State<ScannerScreen> createState() => _ScannerScreenState();
}

class _ScannerScreenState extends State<ScannerScreen> {
  final ImagePicker _picker = ImagePicker();
  final ApiService _api = ApiService();
  final TextEditingController _noteCtrl = TextEditingController();

  String _mode = 'identify';
  File? _mainPhoto;
  File? _extraPhoto;
  bool _loading = false;
  String? _error;
  PlantAnalysisResult? _result;

  @override
  void initState() {
    super.initState();
    _mode = widget.controller.initialScanMode;
  }

  @override
  void dispose() {
    _noteCtrl.dispose();
    super.dispose();
  }

  Future<void> _pick(ImageSource source, {bool extra = false}) async {
    final picked = await _picker.pickImage(source: source, imageQuality: 78, maxWidth: 1024);
    if (picked == null) return;
    setState(() {
      if (extra) {
        _extraPhoto = File(picked.path);
      } else {
        _mainPhoto = File(picked.path);
        _result = null;
        _error = null;
      }
    });
  }

  Future<void> _analyze() async {
    if (_mainPhoto == null) return;
    setState(() {
      _loading = true;
      _error = null;
    });
    final c = widget.controller;
    try {
      final mainB64 = base64Encode(await _mainPhoto!.readAsBytes());
      final images = <Map<String, String>>[
        {'mimeType': 'image/jpeg', 'data': mainB64},
      ];
      if (_extraPhoto != null) {
        images.add({'mimeType': 'image/jpeg', 'data': base64Encode(await _extraPhoto!.readAsBytes())});
      }
      final res = await _api.analyzePlant(
        mode: _mode,
        images: images,
        country: c.climate.countryAr,
        city: c.climate.cityAr,
        tempC: c.effectiveTempC,
        hasKids: c.settings.hasKids,
        hasPets: c.settings.hasPets,
        note: _noteCtrl.text.trim(),
      );
      setState(() => _result = res);
    } catch (e) {
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      setState(() => _loading = false);
    }
  }

  Future<void> _saveToOfflineQueue() async {
    if (_mainPhoto == null) return;
    final b64 = base64Encode(await _mainPhoto!.readAsBytes());
    await widget.controller.enqueueOfflinePhoto(
      PendingAnalysisItem(
        id: 'q-${DateTime.now().millisecondsSinceEpoch}',
        mode: _mode,
        createdAt: DateTime.now().toIso8601String(),
        base64Image: b64,
        mimeType: 'image/jpeg',
        noteAr: _noteCtrl.text.trim(),
      ),
    );
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('تم حفظ الصورة في قائمة الانتظار لتحليلها عند عودة الاتصال.')),
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final useEastern = c.settings.useEasternNumerals;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        const Text('التصوير الفوري والتشخيص', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
        const SizedBox(height: 12),
        SegmentedButton<String>(
          segments: const [
            ButtonSegment(value: 'identify', label: Text('تعرّف على نبتة'), icon: Icon(Icons.eco_rounded)),
            ButtonSegment(value: 'diagnose', label: Text('افحص مشكلة'), icon: Icon(Icons.healing_rounded)),
          ],
          selected: {_mode},
          onSelectionChanged: (s) => setState(() => _mode = s.first),
        ),
        const SizedBox(height: 14),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (_mainPhoto != null)
                  ClipRRect(
                    borderRadius: BorderRadius.circular(18),
                    child: Image.file(_mainPhoto!, height: 210, fit: BoxFit.cover),
                  )
                else
                  Container(
                    height: 160,
                    decoration: BoxDecoration(
                      color: c.isDark ? AppColors.darkSurfaceAlt : AppColors.lightSurfaceAlt,
                      borderRadius: BorderRadius.circular(18),
                    ),
                    child: const Center(
                      child: Icon(Icons.add_a_photo_rounded, size: 48, color: AppColors.primary),
                    ),
                  ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: FilledButton.icon(
                        style: FilledButton.styleFrom(backgroundColor: AppColors.primary, foregroundColor: Colors.white),
                        onPressed: () => _pick(ImageSource.camera),
                        icon: const Icon(Icons.camera_alt_rounded, size: 18),
                        label: const Text('الكاميرا'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () => _pick(ImageSource.gallery),
                        icon: const Icon(Icons.photo_library_rounded, size: 18),
                        label: const Text('المعرض'),
                      ),
                    ),
                  ],
                ),
                if (_mainPhoto != null) ...[
                  const SizedBox(height: 10),
                  OutlinedButton.icon(
                    onPressed: () => _pick(ImageSource.camera, extra: true),
                    icon: const Icon(Icons.add_photo_alternate_rounded, size: 18),
                    label: Text(_extraPhoto != null ? 'تم إرفاق صورة إضافية ✓' : 'إرفاق صورة إضافية (ورقة / زهرة / ساق)'),
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: _noteCtrl,
                    decoration: const InputDecoration(
                      labelText: 'ملاحظة اختيارية عن حالة النبتة',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: FilledButton(
                          style: FilledButton.styleFrom(backgroundColor: AppColors.primary, foregroundColor: Colors.white),
                          onPressed: _loading ? null : _analyze,
                          child: _loading
                              ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                              : const Text('ابدأ التحليل'),
                        ),
                      ),
                      const SizedBox(width: 8),
                      OutlinedButton(onPressed: _saveToOfflineQueue, child: const Text('حفظ بالانتظار')),
                    ],
                  ),
                ],
              ],
            ),
          ),
        ),
        if (_error != null) ...[
          const SizedBox(height: 12),
          Card(
            color: c.isDark ? const Color(0xFF3A1E1B) : const Color(0xFFFFF0EC),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Text(_error!, style: TextStyle(color: c.isDark ? const Color(0xFFF9A89B) : const Color(0xFF9E3C31))),
            ),
          ),
        ],
        if (_result != null) ...[
          const SizedBox(height: 14),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('${_result!.nameAr} (${formatNum(_result!.confidence, useEastern)}٪)',
                      style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
                  Text(_result!.scientificName, style: const TextStyle(fontSize: 12, color: Colors.grey)),
                  const SizedBox(height: 10),
                  Text('الملاءمة لـ ${c.climate.cityAr}: ${_result!.countrySuitabilityAr}'),
                  const SizedBox(height: 6),
                  Text('السمّية: ${_result!.toxicity.noteAr}'),
                  const SizedBox(height: 6),
                  Text('صلاحية الأكل: ${_result!.edibilityNoteAr}'),
                  if (_result!.treatmentSteps.isNotEmpty) ...[
                    const SizedBox(height: 12),
                    Text('خطوات العلاج (${_result!.issueTitleAr}):', style: const TextStyle(fontWeight: FontWeight.w800)),
                    const SizedBox(height: 6),
                    for (var i = 0; i < _result!.treatmentSteps.length; i++)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 4),
                        child: Text('${formatNum(i + 1, useEastern)}. ${_result!.treatmentSteps[i]}'),
                      ),
                  ],
                ],
              ),
            ),
          ),
        ],
        if (c.pendingQueue.isNotEmpty) ...[
          const SizedBox(height: 14),
          Text('قائمة الانتظار دون إنترنت (${formatNum(c.pendingQueue.length, useEastern)})',
              style: const TextStyle(fontWeight: FontWeight.w800)),
          const SizedBox(height: 6),
          ...c.pendingQueue.map(
            (q) => Card(
              child: ListTile(
                leading: const Icon(Icons.schedule_rounded, color: AppColors.sunAmber),
                title: Text(q.mode == 'diagnose' ? 'فحص مشكلة معلّق' : 'تعرّف معلّق'),
                subtitle: Text(q.noteAr.isEmpty ? 'محفوظ محليًا لحين توفر الاتصال' : q.noteAr),
                trailing: IconButton(
                  icon: const Icon(Icons.delete_outline_rounded),
                  onPressed: () => c.removeQueuedPhoto(q.id),
                ),
              ),
            ),
          ),
        ],
        const SizedBox(height: 14),
        const SafetyDisclaimer(),
      ],
    );
  }
}
