import { getCurrency, searchCurrencies, CURRENCIES } from '../src/data/currencies';
import { amountToInput, formatAmount, parseAmount } from '../src/domain/money';

const PKR = getCurrency('PKR');
const USD = getCurrency('USD');
const JPY = getCurrency('JPY');
const KWD = getCurrency('KWD');
const AED = getCurrency('AED');

describe('formatAmount', () => {
  it('formats the requirement examples', () => {
    expect(formatAmount(80_000_000, PKR)).toBe('Rs 80,000');
    expect(formatAmount(12_500, USD)).toBe('$12.50');
    expect(formatAmount(1_250_000, JPY)).toBe('¥1,250');
  });

  it('shows negatives with a real minus sign before the symbol', () => {
    expect(formatAmount(-5_000_000, PKR)).toBe('\u2212Rs 5,000');
    expect(formatAmount(-1_500, USD)).toBe('\u2212$1.50');
  });

  it('puts a space after letter symbols only', () => {
    expect(formatAmount(100_000, AED)).toBe('AED 100.00');
    expect(formatAmount(100_000, USD)).toBe('$100.00');
  });

  it('handles 3-decimal currencies and large numbers', () => {
    expect(formatAmount(1_234, KWD)).toBe('KWD 1.234');
    expect(formatAmount(1_234_567_890_000, PKR)).toBe('Rs 1,234,567,890');
  });

  it('rounds to the currency decimals and never shows −0', () => {
    expect(formatAmount(12_345, USD)).toBe('$12.35');
    expect(formatAmount(999, PKR)).toBe('Rs 1');
    expect(formatAmount(-400, PKR)).toBe('Rs 0');
    expect(formatAmount(0, PKR)).toBe('Rs 0');
  });

  it('keeps the number when only the currency changes (no conversion)', () => {
    expect(formatAmount(5_000_000, PKR)).toBe('Rs 5,000');
    expect(formatAmount(5_000_000, USD)).toBe('$5,000.00');
  });
});

describe('parseAmount', () => {
  it('parses whole numbers and grouping commas', () => {
    expect(parseAmount('80000', 0)).toBe(80_000_000);
    expect(parseAmount('80,000', 0)).toBe(80_000_000);
    expect(parseAmount(' 1 250 ', 0)).toBe(1_250_000);
  });

  it('parses decimals without float error', () => {
    expect(parseAmount('12.50', 2)).toBe(12_500);
    expect(parseAmount('0.1', 2)).toBe(100);
    expect(parseAmount('.5', 2)).toBe(500);
    expect(parseAmount('12.', 2)).toBe(12_000);
    expect(parseAmount('1.234', 3)).toBe(1_234);
  });

  it('rejects more decimals than the currency has', () => {
    expect(parseAmount('12.5', 0)).toBeNull();
    expect(parseAmount('12.505', 2)).toBeNull();
  });

  it('rejects junk and huge numbers', () => {
    for (const bad of ['', 'abc', '-5', '1.2.3', '1e5', '.']) expect(parseAmount(bad, 2)).toBeNull();
    expect(parseAmount('9999999999999', 0)).toBeNull();
  });

  it('returns 0 for zero (callers reject it)', () => {
    expect(parseAmount('0', 0)).toBe(0);
  });

  it('round-trips with amountToInput', () => {
    expect(amountToInput(12_500, 2)).toBe('12.50');
    expect(amountToInput(80_000_000, 0)).toBe('80000');
    expect(parseAmount(amountToInput(1_234, 3), 3)).toBe(1_234);
  });
});

describe('currencies', () => {
  it('has the required currencies with unique codes', () => {
    const codes = CURRENCIES.map((c) => c.code);
    for (const c of ['PKR', 'USD', 'EUR', 'GBP', 'AED', 'SAR', 'INR', 'CAD', 'AUD', 'CNY', 'JPY']) {
      expect(codes).toContain(c);
    }
    expect(new Set(codes).size).toBe(codes.length);
    expect(codes[0]).toBe('PKR');
  });

  it('searches by code, currency name or country', () => {
    for (const q of ['aed', 'dirham', 'Emirates']) {
      expect(searchCurrencies(q).map((c) => c.code)).toContain('AED');
    }
    expect(searchCurrencies('pakistan')[0].code).toBe('PKR');
    expect(searchCurrencies('').length).toBe(CURRENCIES.length);
    expect(searchCurrencies('zzzz')).toEqual([]);
  });

  it('falls back to PKR for unknown codes', () => {
    expect(getCurrency('XXX').code).toBe('PKR');
    expect(getCurrency(null).code).toBe('PKR');
    expect(getCurrency('usd').code).toBe('USD');
  });
});
