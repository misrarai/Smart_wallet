import type { Currency } from '../data/currencies';

/**
 * Amounts are stored as integers in milli-units (amount × 1000), whatever the
 * currency. This avoids float errors and covers 0, 2 and 3 decimal currencies.
 * Changing currency therefore never changes the stored number.
 */
export const MILLI = 1000;

/** Largest whole amount accepted from input (keeps milli values well inside safe integers). */
export const MAX_WHOLE_DIGITS = 12;

/** The real minus sign, as shown in the requirements (−Rs 5,000). */
export const MINUS = '\u2212';

/**
 * Parses user input like "1,250.50" into milli-units.
 * Returns null when the text is not a valid amount or has more decimals than the currency allows.
 * Zero is returned as 0; callers decide whether 0 is acceptable.
 */
export function parseAmount(input: string, decimals: number): number | null {
  const s = input.replace(/[,\s]/g, '');
  if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return null;
  const [intRaw, frac = ''] = s.split('.');
  if (frac.length > decimals) return null;
  const intPart = intRaw.replace(/^0+(?=\d)/, '') || '0';
  if (intPart.length > MAX_WHOLE_DIGITS) return null;
  return Number(intPart) * MILLI + Number((frac + '000').slice(0, 3));
}

/** Rounds milli-units to the currency's decimals, returning whole "minor units". */
function toMinorUnits(absMilli: number, decimals: number): number {
  const step = 10 ** (3 - decimals);
  return Math.round(absMilli / step);
}

function groupThousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** Formats just the number part, e.g. "80,000" or "12.50" (no symbol, no sign). */
export function formatNumber(milli: number, decimals: number): string {
  const units = toMinorUnits(Math.abs(milli), decimals);
  const divisor = 10 ** decimals;
  const whole = groupThousands(String(Math.floor(units / divisor)));
  if (decimals === 0) return whole;
  const frac = String(units % divisor).padStart(decimals, '0');
  return `${whole}.${frac}`;
}

/**
 * Formats an amount for display: "Rs 80,000", "−Rs 5,000", "$12.50", "¥1,250".
 * A symbol ending in a letter gets a space after it.
 */
export function formatAmount(milli: number, currency: Pick<Currency, 'symbol' | 'decimals'>): string {
  const number = formatNumber(milli, currency.decimals);
  const isNegative = milli < 0 && toMinorUnits(Math.abs(milli), currency.decimals) > 0;
  // Latin letters incl. accented ones (e.g. "zł"); avoids \p{L} for Hermes safety.
  const sep = /[A-Za-z\u00C0-\u024F]$/.test(currency.symbol) ? ' ' : '';
  return `${isNegative ? MINUS : ''}${currency.symbol}${sep}${number}`;
}

/** Plain text for prefilling an input when editing, e.g. "1250" or "12.50" (no grouping). */
export function amountToInput(milli: number, decimals: number): string {
  return formatNumber(milli, decimals).replace(/,/g, '');
}
