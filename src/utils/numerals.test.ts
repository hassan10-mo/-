import test from 'node:test';
import assert from 'node:assert/strict';
import { toEasternDigits, formatNum, formatTemp, formatPercent, formatRelativeDays, formatEveryDays } from './numerals';

test('converts ASCII digits to Eastern Arabic numerals', () => {
  assert.equal(toEasternDigits('0123456789'), '٠١٢٣٤٥٦٧٨٩');
  assert.equal(toEasternDigits(2026), '٢٠٢٦');
  assert.equal(formatNum(42, true), '٤٢');
  assert.equal(formatNum(42, false), '42');
});

test('formats temperatures and percentages with toggle', () => {
  assert.equal(formatTemp(31.4, true), '\u2066٣١°\u2069 م');
  assert.equal(formatTemp(31.4, false), '\u206631°\u2069 م');
  assert.equal(formatPercent(88, true), '٨٨٪');
  assert.equal(formatPercent(120, false), '100٪');
});

test('formats relative and recurring watering days cleanly in Arabic', () => {
  assert.equal(formatRelativeDays(0, true), 'اليوم');
  assert.equal(formatRelativeDays(1, true), 'غدًا');
  assert.equal(formatRelativeDays(3, true), 'بعد ٣ أيام');
  assert.equal(formatRelativeDays(-4, false), 'متأخر 4 أيام');
  assert.equal(formatEveryDays(1, true), 'كل يوم');
  assert.equal(formatEveryDays(2, true), 'كل يومين');
  assert.equal(formatEveryDays(7, true), 'كل ٧ أيام');
  assert.equal(formatEveryDays(14, false), 'كل 14 يومًا');
});
