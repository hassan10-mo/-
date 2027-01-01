import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/plant_models.dart';

class ApiService {
  /// Configure via: flutter run --dart-define=API_BASE_URL=https://your-server.example
  static const String baseUrl = String.fromEnvironment('API_BASE_URL', defaultValue: '');

  bool get isConfigured => baseUrl.trim().isNotEmpty;

  Future<PlantAnalysisResult> analyzePlant({
    required String mode,
    required List<Map<String, String>> images,
    required String country,
    required String city,
    required int tempC,
    required bool hasKids,
    required bool hasPets,
    required String note,
  }) async {
    if (!isConfigured) {
      throw Exception('لم يُضبط رابط الخادم بعد. يمكنك حفظ الصورة في قائمة الانتظار وتحليلها لاحقًا.');
    }

    final uri = Uri.parse('${baseUrl.replaceAll(RegExp(r'/$'), '')}/api/analyze-plant');
    final resp = await http
        .post(
          uri,
          headers: {'Content-Type': 'application/json'},
          body: jsonEncode({
            'mode': mode,
            'images': images,
            'country': country,
            'city': city,
            'tempC': tempC,
            'hasKids': hasKids,
            'hasPets': hasPets,
            'note': note,
          }),
        )
        .timeout(const Duration(seconds: 30));

    final data = jsonDecode(resp.body) as Map<String, dynamic>;
    if (resp.statusCode < 200 || resp.statusCode >= 300) {
      throw Exception(data['error']?.toString() ?? 'تعذر تحليل الصورة حاليًا.');
    }
    return PlantAnalysisResult.fromJson(data, mode);
  }

  Future<WebPlantSearchResult> searchPlantWeb({
    required String query,
    required String country,
    required String city,
    required int tempC,
  }) async {
    if (!isConfigured) {
      throw Exception('خدمة البحث التلقائي في الويب تتطلب ربط رابط الخادم. يمكنك فتح نتائج الويب أو ويكيبيديا العربية مباشرة.');
    }

    final uri = Uri.parse('${baseUrl.replaceAll(RegExp(r'/$'), '')}/api/search-plant');
    final resp = await http
        .post(
          uri,
          headers: {'Content-Type': 'application/json'},
          body: jsonEncode({
            'query': query,
            'country': country,
            'city': city,
            'tempC': tempC,
          }),
        )
        .timeout(const Duration(seconds: 30));

    final data = jsonDecode(resp.body) as Map<String, dynamic>;
    if (resp.statusCode < 200 || resp.statusCode >= 300) {
      throw Exception(data['error']?.toString() ?? 'تعذر جلب معلومات النبتة من صفحات الويب حاليًا.');
    }
    return WebPlantSearchResult.fromJson(data);
  }
}
