export interface Currency {
  code: string;
  name: string;
  /** Countries/regions that use it, for search. */
  countries: string[];
  symbol: string;
  /** Decimal places shown. ISO 4217, except PKR shown with 0 to match everyday use. */
  decimals: 0 | 2 | 3;
}

export const DEFAULT_CURRENCY_CODE = 'PKR';

export const CURRENCIES: readonly Currency[] = [
  { code: 'PKR', name: 'Pakistani Rupee', countries: ['Pakistan'], symbol: 'Rs', decimals: 0 },
  { code: 'USD', name: 'US Dollar', countries: ['United States', 'USA', 'America'], symbol: '$', decimals: 2 },
  {
    code: 'EUR',
    name: 'Euro',
    countries: ['Eurozone', 'Europe', 'Germany', 'France', 'Italy', 'Spain', 'Netherlands', 'Ireland', 'Belgium', 'Austria', 'Portugal', 'Greece', 'Finland'],
    symbol: '€',
    decimals: 2,
  },
  { code: 'GBP', name: 'British Pound', countries: ['United Kingdom', 'UK', 'England', 'Britain'], symbol: '£', decimals: 2 },
  { code: 'AED', name: 'UAE Dirham', countries: ['United Arab Emirates', 'UAE', 'Dubai'], symbol: 'AED', decimals: 2 },
  { code: 'SAR', name: 'Saudi Riyal', countries: ['Saudi Arabia', 'KSA'], symbol: 'SAR', decimals: 2 },
  { code: 'INR', name: 'Indian Rupee', countries: ['India'], symbol: '₹', decimals: 2 },
  { code: 'CAD', name: 'Canadian Dollar', countries: ['Canada'], symbol: 'CA$', decimals: 2 },
  { code: 'AUD', name: 'Australian Dollar', countries: ['Australia'], symbol: 'A$', decimals: 2 },
  { code: 'CNY', name: 'Chinese Yuan', countries: ['China'], symbol: 'CN¥', decimals: 2 },
  { code: 'JPY', name: 'Japanese Yen', countries: ['Japan'], symbol: '¥', decimals: 0 },
  { code: 'QAR', name: 'Qatari Riyal', countries: ['Qatar'], symbol: 'QAR', decimals: 2 },
  { code: 'KWD', name: 'Kuwaiti Dinar', countries: ['Kuwait'], symbol: 'KWD', decimals: 3 },
  { code: 'BHD', name: 'Bahraini Dinar', countries: ['Bahrain'], symbol: 'BHD', decimals: 3 },
  { code: 'OMR', name: 'Omani Rial', countries: ['Oman'], symbol: 'OMR', decimals: 3 },
  { code: 'JOD', name: 'Jordanian Dinar', countries: ['Jordan'], symbol: 'JOD', decimals: 3 },
  { code: 'TRY', name: 'Turkish Lira', countries: ['Turkey', 'Türkiye'], symbol: '₺', decimals: 2 },
  { code: 'EGP', name: 'Egyptian Pound', countries: ['Egypt'], symbol: 'E£', decimals: 2 },
  { code: 'BDT', name: 'Bangladeshi Taka', countries: ['Bangladesh'], symbol: '৳', decimals: 2 },
  { code: 'LKR', name: 'Sri Lankan Rupee', countries: ['Sri Lanka'], symbol: 'LKR', decimals: 2 },
  { code: 'NPR', name: 'Nepalese Rupee', countries: ['Nepal'], symbol: 'NPR', decimals: 2 },
  { code: 'AFN', name: 'Afghan Afghani', countries: ['Afghanistan'], symbol: 'AFN', decimals: 2 },
  { code: 'IRR', name: 'Iranian Rial', countries: ['Iran'], symbol: 'IRR', decimals: 2 },
  { code: 'MYR', name: 'Malaysian Ringgit', countries: ['Malaysia'], symbol: 'RM', decimals: 2 },
  { code: 'SGD', name: 'Singapore Dollar', countries: ['Singapore'], symbol: 'S$', decimals: 2 },
  { code: 'IDR', name: 'Indonesian Rupiah', countries: ['Indonesia'], symbol: 'Rp', decimals: 2 },
  { code: 'THB', name: 'Thai Baht', countries: ['Thailand'], symbol: '฿', decimals: 2 },
  { code: 'PHP', name: 'Philippine Peso', countries: ['Philippines'], symbol: '₱', decimals: 2 },
  { code: 'VND', name: 'Vietnamese Dong', countries: ['Vietnam'], symbol: '₫', decimals: 0 },
  { code: 'KRW', name: 'South Korean Won', countries: ['South Korea', 'Korea'], symbol: '₩', decimals: 0 },
  { code: 'HKD', name: 'Hong Kong Dollar', countries: ['Hong Kong'], symbol: 'HK$', decimals: 2 },
  { code: 'NZD', name: 'New Zealand Dollar', countries: ['New Zealand'], symbol: 'NZ$', decimals: 2 },
  { code: 'CHF', name: 'Swiss Franc', countries: ['Switzerland'], symbol: 'CHF', decimals: 2 },
  { code: 'SEK', name: 'Swedish Krona', countries: ['Sweden'], symbol: 'SEK', decimals: 2 },
  { code: 'NOK', name: 'Norwegian Krone', countries: ['Norway'], symbol: 'NOK', decimals: 2 },
  { code: 'DKK', name: 'Danish Krone', countries: ['Denmark'], symbol: 'DKK', decimals: 2 },
  { code: 'PLN', name: 'Polish Zloty', countries: ['Poland'], symbol: 'zł', decimals: 2 },
  { code: 'RUB', name: 'Russian Ruble', countries: ['Russia'], symbol: '₽', decimals: 2 },
  { code: 'ZAR', name: 'South African Rand', countries: ['South Africa'], symbol: 'R', decimals: 2 },
  { code: 'NGN', name: 'Nigerian Naira', countries: ['Nigeria'], symbol: '₦', decimals: 2 },
  { code: 'KES', name: 'Kenyan Shilling', countries: ['Kenya'], symbol: 'KSh', decimals: 2 },
  { code: 'BRL', name: 'Brazilian Real', countries: ['Brazil'], symbol: 'R$', decimals: 2 },
  { code: 'MXN', name: 'Mexican Peso', countries: ['Mexico'], symbol: 'MX$', decimals: 2 },
];

const BY_CODE = new Map(CURRENCIES.map((c) => [c.code, c]));

/** Returns the currency for a code, falling back to PKR for unknown codes. */
export function getCurrency(code: string | null | undefined): Currency {
  return (code && BY_CODE.get(code.toUpperCase())) || BY_CODE.get(DEFAULT_CURRENCY_CODE)!;
}

/** Case-insensitive search by code, currency name or country name. Empty query returns all. */
export function searchCurrencies(query: string): Currency[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...CURRENCIES];
  return CURRENCIES.filter(
    (c) =>
      c.code.toLowerCase().includes(q) ||
      c.name.toLowerCase().includes(q) ||
      c.countries.some((country) => country.toLowerCase().includes(q)),
  );
}
