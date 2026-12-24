/** Turns what people type or paste into the exact decimal text Penny stores, or refuses it. */

const MAX_WHOLE_DIGITS = 16;

function withLatinDigits(raw: string): string {
  return raw
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, '.')
    .replace(/٬/g, ',')
    .trim();
}

function exactDecimal(plain: string, maxDecimals: number): string | null {
  const match = /^(\d*)(?:(\.)(\d*))?$/.exec(plain);
  if (!match) return null;
  const [, whole, point = '', decimals = ''] = match;
  if (decimals.length > maxDecimals) return null;
  if (!whole && !point) return '';
  const trimmedWhole = whole.replace(/^0+(?=\d)/, '') || '0';
  if (trimmedWhole.length > MAX_WHOLE_DIGITS) return null;
  return `${trimmedWhole}${point}${decimals}`;
}

/** The amount in a field after a keystroke, or null when the keystroke must not count. */
export function typedAmount(raw: string, maxDecimals = 2): string | null {
  const latin = withLatinDigits(raw);
  // Some phone keyboards offer only a comma for decimals.
  const startsDecimals = latin.endsWith(',') && !latin.includes('.');
  const plain = (startsDecimals ? `${latin.slice(0, -1)}.` : latin).replace(/,/g, '');
  return exactDecimal(plain, maxDecimals);
}

/** A pasted amount. Commas count only as thousands, so "12,50" is refused, not read as 1250. */
export function pastedAmount(raw: string, maxDecimals = 2): string | null {
  const latin = withLatinDigits(raw);
  if (latin.includes(',') && !/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(latin)) return null;
  return exactDecimal(latin.replace(/,/g, ''), maxDecimals);
}

export function groupedAmount(amount: string): string {
  const [whole, ...decimals] = amount.split('.');
  return [whole.replace(/\B(?=(\d{3})+(?!\d))/g, ','), ...decimals].join('.');
}

/** The server sends every decimal place; a field to edit is easier without the empty ones. */
export function withoutEmptyDecimals(amount: string): string {
  return amount.includes('.') ? amount.replace(/\.?0+$/, '') : amount;
}

/** Where the caret belongs so that it stays behind the same digit after regrouping. */
export function caretAfterDigits(grouped: string, digitCount: number): number {
  let passed = 0;
  for (let index = 0; index < grouped.length; index += 1) {
    if (passed === digitCount) return index;
    if (grouped[index] !== ',') passed += 1;
  }
  return grouped.length;
}
