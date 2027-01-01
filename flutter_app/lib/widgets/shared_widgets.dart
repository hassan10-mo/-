import 'package:flutter/material.dart';
import '../models/plant_models.dart';
import '../theme/app_theme.dart';
import '../utils/watering_engine.dart';

class PlantVisual extends StatelessWidget {
  final String? imageAsset;
  final String illustrationKey;
  final int accentColorValue;
  final BoxFit fit;

  const PlantVisual({
    super.key,
    this.imageAsset,
    this.illustrationKey = 'monstera',
    this.accentColorValue = 0xFF259460,
    this.fit = BoxFit.cover,
  });

  @override
  Widget build(BuildContext context) {
    if (imageAsset != null && imageAsset!.isNotEmpty) {
      return Image.asset(
        imageAsset!,
        fit: fit,
        errorBuilder: (_, __, ___) => _FallbackArt(accentColorValue: accentColorValue),
      );
    }
    return _FallbackArt(accentColorValue: accentColorValue);
  }
}

class _FallbackArt extends StatelessWidget {
  final int accentColorValue;
  const _FallbackArt({required this.accentColorValue});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final accent = Color(accentColorValue);
    return Container(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topRight,
          end: Alignment.bottomLeft,
          colors: isDark
              ? [const Color(0xFF192B22), const Color(0xFF243B30)]
              : [const Color(0xFFF2FAF5), const Color(0xFFDFF2E6)],
        ),
      ),
      child: Center(
        child: Icon(Icons.eco_rounded, size: 52, color: accent.withOpacity(0.9)),
      ),
    );
  }
}

class StatusBadge extends StatelessWidget {
  final PlantStatus status;
  const StatusBadge({super.key, required this.status});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    Color bg;
    Color fg;
    switch (status) {
      case PlantStatus.thirsty:
        bg = isDark ? const Color(0xFF42211D) : const Color(0xFFFCE8E6);
        fg = isDark ? const Color(0xFFF9A89B) : const Color(0xFFB33E33);
        break;
      case PlantStatus.needsLight:
        bg = isDark ? const Color(0xFF3A2E11) : const Color(0xFFFFF3C4);
        fg = isDark ? const Color(0xFFFCD34D) : const Color(0xFF9C6600);
        break;
      case PlantStatus.treating:
        bg = isDark ? const Color(0xFF2D2542) : const Color(0xFFEDE7FA);
        fg = isDark ? const Color(0xFFCBB8F7) : const Color(0xFF5A3F9E);
        break;
      default:
        bg = isDark ? const Color(0xFF1B3A2C) : const Color(0xFFE5F7EC);
        fg = isDark ? const Color(0xFF7CEAB7) : const Color(0xFF1D7A4F);
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(10)),
      child: Text(
        statusLabelAr(status),
        style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: fg),
      ),
    );
  }
}

class SafetyDisclaimer extends StatelessWidget {
  const SafetyDisclaimer({super.key});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF3A2E11) : const Color(0xFFFFF7DC),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: isDark ? const Color(0xFF6B531A) : const Color(0xFFF0D78B),
        ),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(Icons.shield_outlined, size: 20, color: AppColors.sunAmber),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              'تنبيه أمان إلزامي: نتائج الكاميرا أو البحث في الويب إرشادية فقط ولا تغني عن التحقق المختص قبل تذوق أي نبتة أو الحكم على سمّيتها للأطفال أو الحيوانات الأليفة.',
              style: TextStyle(
                fontSize: 12,
                height: 1.5,
                color: isDark ? const Color(0xFFFBE6A2) : const Color(0xFF6A4900),
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
