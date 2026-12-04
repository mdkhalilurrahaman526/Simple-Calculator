export interface DecimalValue {
  coeff: bigint;
  exp: number;
}

const MAX_RESULT_DIGITS = 14;
const DIV_EXTRA_PRECISION = 20;

function pow10(n: number): bigint {
  return 10n ** BigInt(n);
}

function normalizeDecimal(coeff: bigint, exp: number): DecimalValue {
  if (coeff === 0n) {
    return { coeff: 0n, exp: 0 };
  }
  let c = coeff;
  let e = exp;
  while (c % 10n === 0n) {
    c /= 10n;
    e += 1;
  }
  return { coeff: c, exp: e };
}

export function parseDecimal(raw: string): DecimalValue {
  const cleaned = raw.trim().replace(/,/g, '');
  if (!cleaned || cleaned === '-' || cleaned === '-0') {
    return { coeff: 0n, exp: 0 };
  }

  const match = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(cleaned);
  if (!match) {
    return { coeff: 0n, exp: 0 };
  }

  const sign = match[1] === '-' ? -1n : 1n;
  const intPart = match[2] || '0';
  const fracPart = match[3] || '';
  const expPart = match[4] ? parseInt(match[4], 10) : 0;

  const digits = intPart + fracPart;
  if (/^0+$/.test(digits)) {
    return { coeff: 0n, exp: 0 };
  }

  const coeff = sign * BigInt(digits);
  const exp = expPart - fracPart.length;
  return normalizeDecimal(coeff, exp);
}

export function addDecimal(a: DecimalValue, b: DecimalValue): DecimalValue {
  if (a.coeff === 0n) return b;
  if (b.coeff === 0n) return a;

  if (a.exp === b.exp) {
    return normalizeDecimal(a.coeff + b.coeff, a.exp);
  }
  if (a.exp > b.exp) {
    const scaledA = a.coeff * pow10(a.exp - b.exp);
    return normalizeDecimal(scaledA + b.coeff, b.exp);
  }
  const scaledB = b.coeff * pow10(b.exp - a.exp);
  return normalizeDecimal(a.coeff + scaledB, a.exp);
}

export function negateDecimal(a: DecimalValue): DecimalValue {
  if (a.coeff === 0n) return { coeff: 0n, exp: 0 };
  return { coeff: -a.coeff, exp: a.exp };
}

export function subDecimal(a: DecimalValue, b: DecimalValue): DecimalValue {
  return addDecimal(a, negateDecimal(b));
}

export function mulDecimal(a: DecimalValue, b: DecimalValue): DecimalValue {
  if (a.coeff === 0n || b.coeff === 0n) {
    return { coeff: 0n, exp: 0 };
  }
  return normalizeDecimal(a.coeff * b.coeff, a.exp + b.exp);
}

export function divDecimal(
  a: DecimalValue,
  b: DecimalValue
): { ok: true; value: DecimalValue } | { ok: false; error: string } {
  if (b.coeff === 0n) {
    return { ok: false, error: 'Cannot divide by 0' };
  }
  if (a.coeff === 0n) {
    return { ok: true, value: { coeff: 0n, exp: 0 } };
  }

  const negative = (a.coeff < 0n) !== (b.coeff < 0n);
  const absA = a.coeff < 0n ? -a.coeff : a.coeff;
  const absB = b.coeff < 0n ? -b.coeff : b.coeff;

  const scale = DIV_EXTRA_PRECISION + absB.toString().length;
  const scaledNum = absA * pow10(scale);
  let quotient = scaledNum / absB;
  const remainder = scaledNum % absB;

  // Half-away-from-zero rounding
  if (remainder * 2n >= absB) {
    quotient += 1n;
  }

  const signedQuotient = negative ? -quotient : quotient;
  const rawExp = a.exp - b.exp - scale;
  const normalized = normalizeDecimal(signedQuotient, rawExp);

  // Round to MAX_RESULT_DIGITS significant figures so repeating decimals stay clean
  return { ok: true, value: roundSignificant(normalized, MAX_RESULT_DIGITS) };
}

export function roundSignificant(val: DecimalValue, sigDigits: number): DecimalValue {
  if (val.coeff === 0n) return val;
  const negative = val.coeff < 0n;
  const absStr = (negative ? -val.coeff : val.coeff).toString();
  if (absStr.length <= sigDigits) {
    return val;
  }

  const dropCount = absStr.length - sigDigits;
  const divisor = pow10(dropCount);
  const absCoeff = negative ? -val.coeff : val.coeff;
  let rounded = absCoeff / divisor;
  const rem = absCoeff % divisor;
  if (rem * 2n >= divisor) {
    rounded += 1n;
  }
  return normalizeDecimal(negative ? -rounded : rounded, val.exp + dropCount);
}

export function decimalToRawString(val: DecimalValue): string {
  if (val.coeff === 0n) return '0';

  const rounded = roundSignificant(val, MAX_RESULT_DIGITS);
  const negative = rounded.coeff < 0n;
  const digits = (negative ? -rounded.coeff : rounded.coeff).toString();
  const sign = negative ? '-' : '';

  // Scientific notation bounds: magnitude >= 1e14 or < 1e-9
  const magnitudeExp = rounded.exp + digits.length - 1;
  if (magnitudeExp >= MAX_RESULT_DIGITS || magnitudeExp < -9) {
    const lead = digits[0];
    const rest = digits.slice(1).replace(/0+$/, '');
    const mantissa = rest ? `${lead}.${rest}` : lead;
    const expStr = magnitudeExp >= 0 ? `+${magnitudeExp}` : `${magnitudeExp}`;
    return `${sign}${mantissa}e${expStr}`;
  }

  if (rounded.exp >= 0) {
    return `${sign}${digits}${'0'.repeat(rounded.exp)}`;
  }

  const fracLen = -rounded.exp;
  if (digits.length <= fracLen) {
    const zeros = '0'.repeat(fracLen - digits.length);
    return `${sign}0.${zeros}${digits}`;
  }

  const splitIdx = digits.length - fracLen;
  return `${sign}${digits.slice(0, splitIdx)}.${digits.slice(splitIdx)}`;
}

/**
 * Formats a raw numeric string (either mid-entry like "-1234.50" or computed like "1e+15")
 * with thousand separators for display while preserving decimal typing states.
 */
export function formatDisplayNumber(raw: string): string {
  if (!raw) return '0';
  if (raw === '-0') return '−0';

  const isNegative = raw.startsWith('-');
  const unsigned = isNegative ? raw.slice(1) : raw;
  const signPrefix = isNegative ? '−' : '';

  if (unsigned.includes('e') || unsigned.includes('E')) {
    return `${signPrefix}${unsigned}`;
  }

  const dotIndex = unsigned.indexOf('.');
  if (dotIndex === -1) {
    const formattedInt = unsigned.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return `${signPrefix}${formattedInt}`;
  }

  const intPart = unsigned.slice(0, dotIndex) || '0';
  const fracPart = unsigned.slice(dotIndex + 1);
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${signPrefix}${formattedInt}.${fracPart}`;
}

/**
 * Formats an operand inside the expression preview line, wrapping negative numbers
 * in parentheses when preceded by an operator for clear mathematical readability.
 */
export function formatExpressionOperand(raw: string, wrapNegative: boolean): string {
  const formatted = formatDisplayNumber(raw);
  if (wrapNegative && raw.startsWith('-')) {
    return `(${formatted})`;
  }
  return formatted;
}
