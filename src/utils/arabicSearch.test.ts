import test from 'node:test';
import assert from 'node:assert/strict';
import { matchesArabicQuery, normalizeArabicText } from './arabicSearch';

test('normalizes alef variants, alef maqsura, ta marbuta, and diacritics', () => {
  assert.equal(normalizeArabicText('الوَرْد البَلَدى'), 'الورد البلدي');
  assert.equal(normalizeArabicText('إكليل الجبل'), 'اكليل الجبل');
  assert.equal(normalizeArabicText('الجهنميّة'), 'الجهنميه');
});

test('matches Egyptian colloquial spellings regardless of ال or ى/ي', () => {
  const roseFields = ['الورد البلدي (الجوري المصري)', 'Rosa × damascena', 'ورد بلدي', 'ورد جوري'];
  assert.equal(matchesArabicQuery('الورد البلدى', roseFields), true);
  assert.equal(matchesArabicQuery('ورد بلدى', roseFields), true);
  assert.equal(matchesArabicQuery('جوري', roseFields), true);
  assert.equal(matchesArabicQuery('rosa', roseFields), true);
});

test('matches carnation and ignores unmatched queries', () => {
  const carnationFields = ['القرنفل (قرنفل الزينة)', 'Dianthus caryophyllus', 'قرنفل بلدي'];
  assert.equal(matchesArabicQuery('قرنفل', carnationFields), true);
  assert.equal(matchesArabicQuery('القرنفل', carnationFields), true);
  assert.equal(matchesArabicQuery('ألوفيرا', carnationFields), false);
});
