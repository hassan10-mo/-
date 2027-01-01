/**
 * Normalizes Arabic text for forgiving offline search matching:
 * - Strips diacritics (tashkeel) and tatweel
 * - Unifies hamza/alef variants (أ إ آ ٱ -> ا)
 * - Unifies alef maqsura (ى -> ي) and ta marbuta (ة -> ه)
 * - Normalizes whitespace and lowercases Latin text
 */
export function normalizeArabicText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[،,.؛;:"'()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripLeadingAl(word: string): string {
  return word.length > 3 && word.startsWith('ال') ? word.slice(2) : word;
}

export function matchesArabicQuery(query: string, fields: Array<string | undefined>): boolean {
  const normalizedQuery = normalizeArabicText(query);
  if (!normalizedQuery) return true;

  const combined = normalizeArabicText(fields.filter(Boolean).join(' '));
  if (!combined) return false;

  if (combined.includes(normalizedQuery)) return true;

  const queryTokens = normalizedQuery.split(' ').filter(Boolean);
  const combinedTokens = combined.split(' ').filter(Boolean);
  const combinedStripped = combinedTokens.map(stripLeadingAl);

  return queryTokens.every((token) => {
    const bareToken = stripLeadingAl(token);
    if (combined.includes(bareToken)) return true;
    return combinedStripped.some((target) => target.includes(bareToken));
  });
}
