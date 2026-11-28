import type { MonthEntry, ThemePreference, ThresholdConfig } from '@/types';
import { createSeedData } from '@/data/seed';
import { DEFAULT_THRESHOLDS } from './thresholds';

const PREFIX = 'analiza-rejonow';

export const STORAGE_KEYS = {
  data: `${PREFIX}:data`,
  theme: `${PREFIX}:theme`,
  thresholds: `${PREFIX}:thresholds`,
  iosTipDismissed: `${PREFIX}:ios-tip-dismissed`,
} as const;

const readJson = <T,>(key: string): T | null => {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
};

const writeJson = (key: string, value: unknown): void => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* prywatny tryb przeglądarki lub przepełniony magazyn — pracujemy dalej na danych w pamięci */
  }
};

const isValidEntry = (value: unknown): value is MonthEntry => {
  if (typeof value !== 'object' || value === null) return false;
  const entry = value as Partial<MonthEntry>;
  return (
    typeof entry.id === 'string' &&
    (entry.region === 'R1' || entry.region === 'R2') &&
    typeof entry.year === 'number' &&
    typeof entry.month === 'number' &&
    entry.month >= 1 &&
    entry.month <= 12 &&
    typeof entry.commission === 'number' &&
    typeof entry.noCommission === 'number' &&
    typeof entry.refunds === 'number' &&
    typeof entry.transfers === 'number'
  );
};

export const loadEntries = (): MonthEntry[] => {
  const stored = readJson<unknown>(STORAGE_KEYS.data);
  if (!Array.isArray(stored)) return createSeedData();
  const valid = stored.filter(isValidEntry);
  return valid.length > 0 ? valid : createSeedData();
};

export const saveEntries = (entries: MonthEntry[]): void => writeJson(STORAGE_KEYS.data, entries);

export const clearEntries = (): void => {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.data);
  } catch {
    /* nic do zrobienia */
  }
};

export const loadThemePreference = (): ThemePreference => {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEYS.theme);
    if (stored === 'dark' || stored === 'light' || stored === 'system') return stored;
    return 'system';
  } catch {
    return 'system';
  }
};

export const saveThemePreference = (theme: ThemePreference): void => {
  try {
    window.localStorage.setItem(STORAGE_KEYS.theme, theme);
  } catch {
    /* nic do zrobienia */
  }
};

export const isIosTipDismissed = (): boolean => {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.iosTipDismissed) === '1';
  } catch {
    return false;
  }
};

export const dismissIosTip = (): void => {
  try {
    window.localStorage.setItem(STORAGE_KEYS.iosTipDismissed, '1');
  } catch {
    /* nic do zrobienia */
  }
};

export const loadThresholds = (): ThresholdConfig => {
  const stored = readJson<Partial<ThresholdConfig>>(STORAGE_KEYS.thresholds);
  if (!stored) return DEFAULT_THRESHOLDS;
  return {
    R1: { ...DEFAULT_THRESHOLDS.R1, ...stored.R1 },
    R2: { ...DEFAULT_THRESHOLDS.R2, ...stored.R2 },
  };
};

export const saveThresholds = (thresholds: ThresholdConfig): void => writeJson(STORAGE_KEYS.thresholds, thresholds);
