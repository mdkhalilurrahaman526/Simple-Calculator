export type ConverterCategoryId =
  | 'currency'
  | 'length'
  | 'mass'
  | 'area'
  | 'time'
  | 'data'
  | 'discount'
  | 'volume'
  | 'numeral'
  | 'speed'
  | 'temperature'
  | 'bmi';

export interface UnitOption {
  id: string;
  label: string;
  short: string;
  /** Factor to convert 1 unit into the category's base unit */
  toBase?: number;
}

export interface StandardCategoryConfig {
  id: Exclude<ConverterCategoryId, 'currency' | 'discount' | 'numeral' | 'bmi'>;
  name: string;
  defaultFrom: string;
  defaultTo: string;
  allowNegative?: boolean;
  units: UnitOption[];
}

export const STANDARD_CATEGORIES: Record<
  StandardCategoryConfig['id'],
  StandardCategoryConfig
> = {
  length: {
    id: 'length',
    name: 'Length',
    defaultFrom: 'm',
    defaultTo: 'ft',
    units: [
      { id: 'mm', label: 'Millimeter', short: 'mm', toBase: 0.001 },
      { id: 'cm', label: 'Centimeter', short: 'cm', toBase: 0.01 },
      { id: 'm', label: 'Meter', short: 'm', toBase: 1 },
      { id: 'km', label: 'Kilometer', short: 'km', toBase: 1000 },
      { id: 'in', label: 'Inch', short: 'in', toBase: 0.0254 },
      { id: 'ft', label: 'Foot', short: 'ft', toBase: 0.3048 },
      { id: 'yd', label: 'Yard', short: 'yd', toBase: 0.9144 },
      { id: 'mi', label: 'Mile', short: 'mi', toBase: 1609.344 },
      { id: 'nmi', label: 'Nautical Mile', short: 'nmi', toBase: 1852 },
    ],
  },
  mass: {
    id: 'mass',
    name: 'Mass',
    defaultFrom: 'kg',
    defaultTo: 'lb',
    units: [
      { id: 'mg', label: 'Milligram', short: 'mg', toBase: 0.000001 },
      { id: 'g', label: 'Gram', short: 'g', toBase: 0.001 },
      { id: 'kg', label: 'Kilogram', short: 'kg', toBase: 1 },
      { id: 't', label: 'Metric Ton', short: 't', toBase: 1000 },
      { id: 'oz', label: 'Ounce', short: 'oz', toBase: 0.028349523125 },
      { id: 'lb', label: 'Pound', short: 'lb', toBase: 0.45359237 },
      { id: 'st', label: 'Stone', short: 'st', toBase: 6.35029318 },
    ],
  },
  area: {
    id: 'area',
    name: 'Area',
    defaultFrom: 'm2',
    defaultTo: 'ft2',
    units: [
      { id: 'mm2', label: 'Square Millimeter', short: 'mm²', toBase: 0.000001 },
      { id: 'cm2', label: 'Square Centimeter', short: 'cm²', toBase: 0.0001 },
      { id: 'm2', label: 'Square Meter', short: 'm²', toBase: 1 },
      { id: 'ha', label: 'Hectare', short: 'ha', toBase: 10000 },
      { id: 'km2', label: 'Square Kilometer', short: 'km²', toBase: 1000000 },
      { id: 'in2', label: 'Square Inch', short: 'in²', toBase: 0.00064516 },
      { id: 'ft2', label: 'Square Foot', short: 'ft²', toBase: 0.09290304 },
      { id: 'yd2', label: 'Square Yard', short: 'yd²', toBase: 0.83612736 },
      { id: 'ac', label: 'Acre', short: 'ac', toBase: 4046.8564224 },
      { id: 'mi2', label: 'Square Mile', short: 'mi²', toBase: 2589988.110336 },
    ],
  },
  time: {
    id: 'time',
    name: 'Time',
    defaultFrom: 'h',
    defaultTo: 'min',
    units: [
      { id: 'ms', label: 'Millisecond', short: 'ms', toBase: 0.001 },
      { id: 's', label: 'Second', short: 's', toBase: 1 },
      { id: 'min', label: 'Minute', short: 'min', toBase: 60 },
      { id: 'h', label: 'Hour', short: 'h', toBase: 3600 },
      { id: 'd', label: 'Day', short: 'd', toBase: 86400 },
      { id: 'wk', label: 'Week', short: 'wk', toBase: 604800 },
      { id: 'mo', label: 'Month (avg)', short: 'mo', toBase: 2629800 },
      { id: 'yr', label: 'Year', short: 'yr', toBase: 31557600 },
    ],
  },
  data: {
    id: 'data',
    name: 'Data',
    defaultFrom: 'gb',
    defaultTo: 'mb',
    units: [
      { id: 'bit', label: 'Bit', short: 'b', toBase: 0.125 },
      { id: 'b', label: 'Byte', short: 'B', toBase: 1 },
      { id: 'kb', label: 'Kilobyte', short: 'KB', toBase: 1000 },
      { id: 'mb', label: 'Megabyte', short: 'MB', toBase: 1_000_000 },
      { id: 'gb', label: 'Gigabyte', short: 'GB', toBase: 1_000_000_000 },
      { id: 'tb', label: 'Terabyte', short: 'TB', toBase: 1_000_000_000_000 },
      { id: 'kib', label: 'Kibibyte', short: 'KiB', toBase: 1024 },
      { id: 'mib', label: 'Mebibyte', short: 'MiB', toBase: 1048576 },
      { id: 'gib', label: 'Gibibyte', short: 'GiB', toBase: 1073741824 },
    ],
  },
  volume: {
    id: 'volume',
    name: 'Volume',
    defaultFrom: 'l',
    defaultTo: 'ml',
    units: [
      { id: 'ml', label: 'Milliliter', short: 'mL', toBase: 0.001 },
      { id: 'l', label: 'Liter', short: 'L', toBase: 1 },
      { id: 'm3', label: 'Cubic Meter', short: 'm³', toBase: 1000 },
      { id: 'tsp', label: 'Teaspoon (US)', short: 'tsp', toBase: 0.00492892159375 },
      { id: 'tbsp', label: 'Tablespoon (US)', short: 'tbsp', toBase: 0.01478676478125 },
      { id: 'floz', label: 'Fluid Ounce (US)', short: 'fl oz', toBase: 0.0295735295625 },
      { id: 'cup', label: 'Cup (US)', short: 'cup', toBase: 0.2365882365 },
      { id: 'pt', label: 'Pint (US)', short: 'pt', toBase: 0.473176473 },
      { id: 'qt', label: 'Quart (US)', short: 'qt', toBase: 0.946352946 },
      { id: 'gal', label: 'Gallon (US)', short: 'gal', toBase: 3.785411784 },
    ],
  },
  speed: {
    id: 'speed',
    name: 'Speed',
    defaultFrom: 'kmh',
    defaultTo: 'mph',
    units: [
      { id: 'ms', label: 'Meters per second', short: 'm/s', toBase: 1 },
      { id: 'kmh', label: 'Kilometers per hour', short: 'km/h', toBase: 1 / 3.6 },
      { id: 'mph', label: 'Miles per hour', short: 'mph', toBase: 0.44704 },
      { id: 'kn', label: 'Knot', short: 'kn', toBase: 1852 / 3600 },
      { id: 'fts', label: 'Feet per second', short: 'ft/s', toBase: 0.3048 },
      { id: 'mach', label: 'Mach (sea level)', short: 'Ma', toBase: 340.29 },
    ],
  },
  temperature: {
    id: 'temperature',
    name: 'Temperature',
    defaultFrom: 'c',
    defaultTo: 'f',
    allowNegative: true,
    units: [
      { id: 'c', label: 'Celsius', short: '°C' },
      { id: 'f', label: 'Fahrenheit', short: '°F' },
      { id: 'k', label: 'Kelvin', short: 'K' },
    ],
  },
};

export function formatConvertedNumber(val: number): string {
  if (!Number.isFinite(val)) return '0';
  if (Object.is(val, -0) || Math.abs(val) < 1e-12) return '0';

  const abs = Math.abs(val);
  if (abs >= 1e12 || abs < 1e-7) {
    return val.toExponential(6).replace(/(\.\d*?[1-9])0+e/, '$1e').replace(/\.0+e/, 'e');
  }

  // Round cleanly to avoid IEEE-754 trailing dust like 3.0000000000000004
  const rounded = Number(val.toPrecision(10));
  const str = rounded.toString();
  const [intPart, fracPart] = str.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return fracPart !== undefined ? `${formattedInt}.${fracPart}` : formattedInt;
}

export function convertStandardValue(
  categoryId: StandardCategoryConfig['id'],
  rawValue: string,
  fromUnitId: string,
  toUnitId: string
): string {
  const num = parseFloat(rawValue);
  if (!Number.isFinite(num)) return '0';

  if (categoryId === 'temperature') {
    let celsius = num;
    if (fromUnitId === 'f') {
      celsius = ((num - 32) * 5) / 9;
    } else if (fromUnitId === 'k') {
      celsius = num - 273.15;
    }

    let target = celsius;
    if (toUnitId === 'f') {
      target = (celsius * 9) / 5 + 32;
    } else if (toUnitId === 'k') {
      target = celsius + 273.15;
    }
    return formatConvertedNumber(target);
  }

  const config = STANDARD_CATEGORIES[categoryId];
  const fromUnit = config.units.find((u) => u.id === fromUnitId);
  const toUnit = config.units.find((u) => u.id === toUnitId);
  if (!fromUnit?.toBase || !toUnit?.toBase) return '0';

  const baseValue = num * fromUnit.toBase;
  const converted = baseValue / toUnit.toBase;
  return formatConvertedNumber(converted);
}

// --- Numeral System (BIN / OCT / DEC / HEX) ---

export type NumeralBaseId = 'bin' | 'oct' | 'dec' | 'hex';

export interface NumeralBaseOption {
  id: NumeralBaseId;
  label: string;
  short: string;
  radix: number;
}

export const NUMERAL_BASES: NumeralBaseOption[] = [
  { id: 'bin', label: 'Binary', short: 'BIN', radix: 2 },
  { id: 'oct', label: 'Octal', short: 'OCT', radix: 8 },
  { id: 'dec', label: 'Decimal', short: 'DEC', radix: 10 },
  { id: 'hex', label: 'Hexadecimal', short: 'HEX', radix: 16 },
];

export function isValidDigitForBase(char: string, baseId: NumeralBaseId): boolean {
  const upper = char.toUpperCase();
  if (baseId === 'bin') return upper === '0' || upper === '1';
  if (baseId === 'oct') return upper >= '0' && upper <= '7';
  if (baseId === 'dec') return upper >= '0' && upper <= '9';
  return (upper >= '0' && upper <= '9') || (upper >= 'A' && upper <= 'F');
}

export function convertNumeralBase(
  rawValue: string,
  fromBase: NumeralBaseId,
  toBase: NumeralBaseId
): string {
  const cleaned = rawValue.trim().toUpperCase();
  if (!cleaned || cleaned === '0') return '0';

  const fromRadix = NUMERAL_BASES.find((b) => b.id === fromBase)?.radix ?? 10;
  const toRadix = NUMERAL_BASES.find((b) => b.id === toBase)?.radix ?? 10;

  try {
    let acc = 0n;
    const baseBig = BigInt(fromRadix);
    for (const ch of cleaned) {
      const digit = parseInt(ch, fromRadix);
      if (Number.isNaN(digit)) return '0';
      acc = acc * baseBig + BigInt(digit);
    }
    return acc.toString(toRadix).toUpperCase();
  } catch {
    return '0';
  }
}

// --- Discount Calculator ---

export interface DiscountResult {
  finalPrice: string;
  savedAmount: string;
  rawFinalPrice: number;
}

export function calculateDiscount(
  rawPrice: string,
  rawDiscountPct: string
): DiscountResult {
  const price = Math.max(0, parseFloat(rawPrice) || 0);
  const pct = Math.min(100, Math.max(0, parseFloat(rawDiscountPct) || 0));
  const saved = (price * pct) / 100;
  const finalPrice = Math.max(0, price - saved);
  return {
    finalPrice: formatConvertedNumber(Number(finalPrice.toFixed(2))),
    savedAmount: formatConvertedNumber(Number(saved.toFixed(2))),
    rawFinalPrice: finalPrice,
  };
}

// --- BMI Calculator ---

export type BmiCategoryLabel = 'Underweight' | 'Normal' | 'Overweight' | 'Obese';

export interface BmiResult {
  bmi: number;
  formattedBmi: string;
  category: BmiCategoryLabel;
  indicatorPercent: number;
}

export function calculateBmi(
  weightRaw: string,
  heightRaw: string,
  unitSystem: 'metric' | 'imperial'
): BmiResult | null {
  const w = parseFloat(weightRaw);
  const h = parseFloat(heightRaw);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
    return null;
  }

  let bmi = 0;
  if (unitSystem === 'metric') {
    const heightM = h / 100;
    bmi = w / (heightM * heightM);
  } else {
    bmi = (w / (h * h)) * 703;
  }

  if (!Number.isFinite(bmi) || bmi <= 0) return null;

  let category: BmiCategoryLabel = 'Normal';
  if (bmi < 18.5) category = 'Underweight';
  else if (bmi < 25) category = 'Normal';
  else if (bmi < 30) category = 'Overweight';
  else category = 'Obese';

  // Map BMI 12..40 onto 0..100% visual gauge
  const clamped = Math.min(40, Math.max(12, bmi));
  const indicatorPercent = ((clamped - 12) / (40 - 12)) * 100;

  return {
    bmi,
    formattedBmi: bmi.toFixed(1),
    category,
    indicatorPercent,
  };
}

// --- Currency Converter (Live API + Cached Offline Fallback) ---

export interface CurrencyOption {
  code: string;
  name: string;
  symbol: string;
}

export const CURRENCIES: CurrencyOption[] = [
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF' },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
  { code: 'BDT', name: 'Bangladeshi Taka', symbol: '৳' },
  { code: 'PKR', name: 'Pakistani Rupee', symbol: '₨' },
  { code: 'AED', name: 'UAE Dirham', symbol: 'د.إ' },
  { code: 'SAR', name: 'Saudi Riyal', symbol: '﷼' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$' },
  { code: 'MYR', name: 'Malaysian Ringgit', symbol: 'RM' },
  { code: 'KRW', name: 'South Korean Won', symbol: '₩' },
  { code: 'TRY', name: 'Turkish Lira', symbol: '₺' },
  { code: 'BRL', name: 'Brazilian Real', symbol: 'R$' },
  { code: 'MXN', name: 'Mexican Peso', symbol: 'MX$' },
  { code: 'ZAR', name: 'South African Rand', symbol: 'R' },
];

export const REFERENCE_USD_RATES: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 151.5,
  AUD: 1.53,
  CAD: 1.39,
  CHF: 0.88,
  CNY: 7.24,
  INR: 84.4,
  BDT: 119.5,
  PKR: 277.8,
  AED: 3.6725,
  SAR: 3.75,
  SGD: 1.34,
  MYR: 4.46,
  KRW: 1395,
  TRY: 34.4,
  BRL: 5.78,
  MXN: 20.3,
  ZAR: 18.1,
};

const RATES_CACHE_KEY = 'calc_currency_rates_v1';

export interface CachedRates {
  rates: Record<string, number>;
  updatedAt: number;
  isLive: boolean;
}

export function loadCachedRates(): CachedRates {
  try {
    const raw = localStorage.getItem(RATES_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CachedRates;
      if (parsed && parsed.rates && typeof parsed.rates.USD === 'number') {
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return {
    rates: REFERENCE_USD_RATES,
    updatedAt: 0,
    isLive: false,
  };
}

export async function fetchLiveRates(): Promise<CachedRates> {
  const response = await fetch('https://open.er-api.com/v6/latest/USD');
  if (!response.ok) {
    throw new Error('Failed to load exchange rates');
  }
  const data = (await response.json()) as {
    result?: string;
    rates?: Record<string, number>;
  };
  if (data.result !== 'success' || !data.rates) {
    throw new Error('Invalid exchange rate response');
  }
  const result: CachedRates = {
    rates: data.rates,
    updatedAt: Date.now(),
    isLive: true,
  };
  try {
    localStorage.setItem(RATES_CACHE_KEY, JSON.stringify(result));
  } catch {
    // Ignore storage errors
  }
  return result;
}

export function convertCurrencyValue(
  rawAmount: string,
  fromCode: string,
  toCode: string,
  rates: Record<string, number>
): string {
  const amount = parseFloat(rawAmount);
  if (!Number.isFinite(amount)) return '0';
  const fromRate = rates[fromCode] ?? REFERENCE_USD_RATES[fromCode] ?? 1;
  const toRate = rates[toCode] ?? REFERENCE_USD_RATES[toCode] ?? 1;
  const usdValue = amount / fromRate;
  const converted = usdValue * toRate;
  return formatConvertedNumber(Number(converted.toFixed(4)));
}
