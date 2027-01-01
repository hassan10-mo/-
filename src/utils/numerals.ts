const EASTERN_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toEasternDigits(input: string | number): string {
  return String(input).replace(/\d/g, (digit) => EASTERN_DIGITS[Number(digit)] ?? digit);
}

export function formatNum(value: number | string, useEastern: boolean): string {
  const str = String(value);
  return useEastern ? toEasternDigits(str) : str;
}

export function formatTemp(tempC: number, useEastern: boolean): string {
  const rounded = Math.round(tempC);
  return `\u2066${formatNum(rounded, useEastern)}°\u2069 م`;
}

export function formatEveryDays(days: number, useEastern: boolean): string {
  const d = Math.max(1, Math.round(days));
  if (d === 1) return 'كل يوم';
  if (d === 2) return 'كل يومين';
  if (d <= 10) return `كل ${formatNum(d, useEastern)} أيام`;
  return `كل ${formatNum(d, useEastern)} يومًا`;
}

export function formatPercent(value: number, useEastern: boolean): string {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return `${formatNum(clamped, useEastern)}٪`;
}

export function formatSizeKB(sizeKB: number, useEastern: boolean): string {
  const rounded = Math.round(sizeKB);
  return `${formatNum(rounded, useEastern)} ك.ب`;
}

export function formatRelativeDays(daysDiff: number, useEastern: boolean): string {
  if (daysDiff < 0) {
    const late = Math.abs(daysDiff);
    if (late === 1) return 'متأخر يوم واحد';
    if (late === 2) return 'متأخر يومين';
    return `متأخر ${formatNum(late, useEastern)} أيام`;
  }
  if (daysDiff === 0) return 'اليوم';
  if (daysDiff === 1) return 'غدًا';
  if (daysDiff === 2) return 'بعد يومين';
  return `بعد ${formatNum(daysDiff, useEastern)} أيام`;
}

export function formatDateArabic(iso: string, useEastern: boolean): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const formatted = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
  return useEastern ? toEasternDigits(formatted) : formatted;
}

export function formatTimeArabic(hhmm: string, useEastern: boolean): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const period = h >= 12 ? 'م' : 'ص';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const raw = `${h12}:${mStr ?? '00'} ${period}`;
  return useEastern ? toEasternDigits(raw) : raw;
}
