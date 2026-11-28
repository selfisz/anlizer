const LOCALE = 'pl-PL';

const decimalFormatters = new Map<string, Intl.NumberFormat>();

const formatterFor = (min: number, max: number): Intl.NumberFormat => {
  const key = `${min}-${max}`;
  let formatter = decimalFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(LOCALE, {
      minimumFractionDigits: min,
      maximumFractionDigits: max,
      useGrouping: true,
    });
    decimalFormatters.set(key, formatter);
  }
  return formatter;
};

/** Intl w pl-PL używa wąskiej spacji nierozdzielającej — zamieniamy na zwykłą spację nierozdzielającą. */
const normalizeSpaces = (value: string): string => value.replace(/\u202f/g, '\u00a0');

export const formatNumber = (value: number, decimals = 2): string => {
  if (!Number.isFinite(value)) return '—';
  return normalizeSpaces(formatterFor(decimals, decimals).format(value));
};

export const formatCurrency = (value: number, decimals = 2): string => {
  if (!Number.isFinite(value)) return '—';
  return `${formatNumber(value, decimals)}\u00a0zł`;
};

export const formatInteger = (value: number): string => {
  if (!Number.isFinite(value)) return '—';
  return normalizeSpaces(formatterFor(0, 0).format(Math.round(value)));
};

export const formatPercent = (value: number, decimals = 2): string => {
  if (!Number.isFinite(value)) return '—';
  return `${formatNumber(value, decimals)}\u00a0%`;
};

export const formatSignedPercent = (value: number | null, decimals = 1): string => {
  if (value === null || !Number.isFinite(value)) return '—';
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  return `${sign}${formatNumber(Math.abs(value), decimals)}\u00a0%`;
};

export const formatSignedNumber = (value: number, decimals = 2): string => {
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  return `${sign}${formatNumber(Math.abs(value), decimals)}`;
};

/** Zwięzły zapis kwot na osiach wykresów: 1,31 mln zł, 686 tys. zł. */
export const formatCompactCurrency = (value: number): string => {
  if (!Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${formatNumber(value / 1_000_000, 2)}\u00a0mln`;
  if (abs >= 1_000) return `${formatNumber(value / 1_000, 0)}\u00a0tys.`;
  return formatNumber(value, 0);
};

export const formatCompactWithUnit = (value: number): string => `${formatCompactCurrency(value)}\u00a0zł`;

/** Parsowanie liczby z formatu polskiego („1 234,56”) i z formatu z kropką. */
export const parsePlNumber = (raw: string): number | null => {
  if (typeof raw !== 'string') return null;
  const cleaned = raw
    .replace(/\u00a0|\u202f|\s/g, '')
    .replace(/zł/gi, '')
    .replace(/PLN/gi, '')
    .trim();
  if (cleaned === '') return null;
  const hasComma = cleaned.includes(',');
  const normalized = hasComma ? cleaned.replace(/\./g, '').replace(',', '.') : cleaned;
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
};
