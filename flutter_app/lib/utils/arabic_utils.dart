const List<String> _easternDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

String formatNum(num value, bool useEastern) {
  final s = value.toString();
  if (!useEastern) return s;
  final buf = StringBuffer();
  for (final ch in s.split('')) {
    final code = ch.codeUnitAt(0);
    if (code >= 48 && code <= 57) {
      buf.write(_easternDigits[code - 48]);
    } else {
      buf.write(ch);
    }
  }
  return buf.toString();
}

String formatTemp(int tempC, bool useEastern) {
  return '\u2066${formatNum(tempC, useEastern)}°\u2069 م';
}

String formatEveryDays(int days, bool useEastern) {
  if (days <= 1) return 'يوميًا';
  if (days == 2) return 'كل يومين';
  return 'كل ${formatNum(days, useEastern)} أيام';
}

String formatRelativeDays(int diffDays, bool useEastern) {
  if (diffDays < -1) return 'متأخر ${formatNum(diffDays.abs(), useEastern)} أيام';
  if (diffDays == -1) return 'متأخر يوم واحد';
  if (diffDays == 0) return 'اليوم';
  if (diffDays == 1) return 'غدًا';
  if (diffDays == 2) return 'بعد يومين';
  return 'بعد ${formatNum(diffDays, useEastern)} أيام';
}

String normalizeArabicText(String input) {
  return input
      .toLowerCase()
      .replaceAll(RegExp(r'[\u064B-\u065F\u0670\u0640]'), '')
      .replaceAll(RegExp(r'[أإآٱ]'), 'ا')
      .replaceAll('ى', 'ي')
      .replaceAll('ة', 'ه')
      .replaceAll(RegExp(r'[،,.؛;:"\x27()\[\]{}]'), ' ')
      .replaceAll(RegExp(r'\s+'), ' ')
      .trim();
}

String _stripAl(String word) {
  return word.length > 3 && word.startsWith('ال') ? word.substring(2) : word;
}

bool matchesArabicQuery(String query, List<String> fields) {
  final nq = normalizeArabicText(query);
  if (nq.isEmpty) return true;
  final combined = normalizeArabicText(fields.join(' '));
  if (combined.isEmpty) return false;
  if (combined.contains(nq)) return true;

  final tokens = nq.split(' ').where((t) => t.isNotEmpty).toList();
  final combinedStripped = combined.split(' ').where((t) => t.isNotEmpty).map(_stripAl).toList();
  return tokens.every((t) {
    final bare = _stripAl(t);
    return combined.contains(bare) || combinedStripped.any((c) => c.contains(bare));
  });
}
