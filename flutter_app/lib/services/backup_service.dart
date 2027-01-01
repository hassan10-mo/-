import 'dart:convert';
import 'dart:io';
import 'package:archive/archive.dart';
import 'package:file_picker/file_picker.dart';
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';
import 'local_store.dart';

class BackupService {
  /// Exports full app data + watering logs + thumbnails into a ZIP and opens native Share Sheet.
  Future<String> exportAndShareZip(LocalDatabaseState state) async {
    final archive = Archive();

    final dataBytes = utf8.encode(const JsonEncoder.withIndent('  ').convert(state.toJson()));
    archive.addFile(ArchiveFile('data.json', dataBytes.length, dataBytes));

    final logBytes = utf8.encode(
      const JsonEncoder.withIndent('  ').convert(state.wateringLogs.map((e) => e.toJson()).toList()),
    );
    archive.addFile(ArchiveFile('watering-log.json', logBytes.length, logBytes));

    final readmeBytes = utf8.encode(
      'نسخة نقل بيانات نبتتي - My Plant Studio\n'
      'تاريخ التصدير: ${DateTime.now().toIso8601String()}\n'
      'لاستيراد البيانات على الهاتف الجديد: الإعدادات ← استيراد البيانات على الهاتف الجديد (ZIP).\n',
    );
    archive.addFile(ArchiveFile('README.txt', readmeBytes.length, readmeBytes));

    for (final plant in state.myPlants) {
      for (final photo in plant.timeline) {
        if (photo.base64Thumb != null && photo.base64Thumb!.isNotEmpty) {
          try {
            final bytes = base64Decode(photo.base64Thumb!);
            final name = 'thumbnails/${plant.id}_${photo.id}.jpg';
            archive.addFile(ArchiveFile(name, bytes.length, bytes));
          } catch (_) {
            // Skip corrupted thumbnail
          }
        }
      }
    }

    final encoded = ZipEncoder().encode(archive);
    if (encoded == null) {
      throw Exception('تعذر إنشاء ملف ZIP');
    }

    final dir = await getTemporaryDirectory();
    final dateTag = DateTime.now().toIso8601String().split('T').first;
    final fileName = 'nabtati-backup-$dateTag.zip';
    final file = File('${dir.path}/$fileName');
    await file.writeAsBytes(encoded, flush: true);

    await Share.shareXFiles(
      [XFile(file.path, mimeType: 'application/zip')],
      subject: 'نسخة نقل بيانات تطبيق نبتتي ($dateTag)',
      text: 'ملف نقل نباتاتك وسجلات الري وإعداداتك لهاتف آخر.',
    );

    return fileName;
  }

  /// Opens native file picker, validates ZIP schema, and returns restored state.
  Future<LocalDatabaseState?> pickAndImportZip() async {
    final picked = await FilePicker.platform.pickFiles(
      type: FileType.custom,
      allowedExtensions: ['zip'],
      withData: true,
    );
    if (picked == null || picked.files.isEmpty) return null;

    final fileBytes = picked.files.first.bytes ??
        (picked.files.first.path != null ? await File(picked.files.first.path!).readAsBytes() : null);
    if (fileBytes == null) {
      throw Exception('تعذر قراءة الملف المختار.');
    }

    final archive = ZipDecoder().decodeBytes(fileBytes);
    final dataFile = archive.findFile('data.json');
    if (dataFile == null) {
      throw Exception('هذا الملف لا يحتوي على بيانات نبتتي (data.json مفقود).');
    }

    final jsonStr = utf8.decode(dataFile.content as List<int>);
    final map = jsonDecode(jsonStr) as Map<String, dynamic>;
    if (map['settings'] is! Map || map['myPlants'] is! List) {
      throw Exception('بنية ملف النسخة الاحتياطية غير صالحة.');
    }

    return LocalDatabaseState.fromJson(map);
  }
}
