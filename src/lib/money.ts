import { CURRENCIES, CurrencyCode } from '../types/finance';

/**
 * Money is strictly stored as integer minor units (paise/cents).
 * 100 minor units = 1 major unit (e.g., ₹250.50 = 25050).
 */

export function parseAmountToMinor(raw: string | number): number | null {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw <= 0) return null;
    return Math.round(raw * 100);
  }
  const cleaned = raw.trim().replace(/,/g, '');
  if (!cleaned) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    // Reject negative, scientific notation, letters, or >2 decimal places
    return null;
  }
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num * 100);
}

export function parseNonNegativeAmountToMinor(raw: string | number): number | null {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0) return null;
    return Math.round(raw * 100);
  }
  const cleaned = raw.trim().replace(/,/g, '');
  if (cleaned === '') return 0;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num * 100);
}

export function minorToInputString(minor: number): string {
  if (!Number.isFinite(minor)) return '';
  const abs = Math.abs(minor);
  const whole = Math.floor(abs / 100);
  const frac = abs % 100;
  if (frac === 0) return String(whole);
  return `${whole}.${String(frac).padStart(2, '0')}`;
}

export function minorToCsvString(minor: number): string {
  const sign = minor < 0 ? '-' : '';
  const abs = Math.abs(minor);
  const whole = Math.floor(abs / 100);
  const frac = abs % 100;
  return `${sign}${whole}.${String(frac).padStart(2, '0')}`;
}

export function formatMoney(
  minor: number,
  currency: CurrencyCode = 'INR',
  options?: { compact?: boolean; showSign?: boolean; hideZeroDecimals?: boolean }
): string {
  const meta = CURRENCIES[currency] ?? CURRENCIES.INR;
  const isNegative = minor < 0;
  const absMinor = Math.abs(Math.round(minor));
  const major = absMinor / 100;
  const hasDecimals = absMinor % 100 !== 0;

  let formattedNum: string;
  if (options?.compact && major >= 100000 && currency === 'INR') {
    formattedNum = `${(major / 100000).toFixed(major >= 1000000 ? 1 : 2).replace(/\.0$/, '')}L`;
  } else if (options?.compact && major >= 1000) {
    if (currency === 'INR' && major >= 1000 && major < 100000) {
      formattedNum = `${(major / 1000).toFixed(1).replace(/\.0$/, '')}k`;
    } else if (major >= 1000000) {
      formattedNum = `${(major / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
    } else {
      formattedNum = `${(major / 1000).toFixed(1).replace(/\.0$/, '')}k`;
    }
  } else {
    const useDecimals = options?.hideZeroDecimals ? hasDecimals : hasDecimals;
    formattedNum = new Intl.NumberFormat(meta.locale, {
      minimumFractionDigits: useDecimals ? 2 : 0,
      maximumFractionDigits: useDecimals ? 2 : 0,
    }).format(major);
  }

  const sign = isNegative ? '−' : options?.showSign && absMinor > 0 ? '+' : '';
  return `${sign}${meta.symbol}${formattedNum}`;
}

export function formatMoneyExact(minor: number, currency: CurrencyCode = 'INR'): string {
  const meta = CURRENCIES[currency] ?? CURRENCIES.INR;
  const isNegative = minor < 0;
  const absMajor = Math.abs(Math.round(minor)) / 100;
  const formatted = new Intl.NumberFormat(meta.locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(absMajor);
  return `${isNegative ? '−' : ''}${meta.symbol}${formatted}`;
}
