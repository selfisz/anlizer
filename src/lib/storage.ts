import type { MonthEntry, RefundRecord, ThemePreference, ThresholdConfig } from '@/types';
import type { EmployeeActivityReport } from '@/data/employees';
import { EMPLOYEE_REPORTS } from '@/data/employees';
import { createSeedRefunds } from '@/data/refunds';
import { createSeedData } from '@/data/seed';
import { DEFAULT_THRESHOLDS } from './thresholds';

const PREFIX = 'analiza-rejonow';

export const STORAGE_KEYS = {
  data: `${PREFIX}:data`,
  theme: `${PREFIX}:theme`,
  thresholds: `${PREFIX}:thresholds`,
  iosTipDismissed: `${PREFIX}:ios-tip-dismissed`,
  /** Jednorazowa migracja: listopad 2026 → incomplete (P0.4 audyt). */
  nov2026IncompleteMigrated: `${PREFIX}:nov2026-incomplete-migrated`,
  activities: `${PREFIX}:activities`,
  refunds: `${PREFIX}:refunds`,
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

/** Jednorazowo oznacza listopad 2026 jako niepełny w zapisanych seedach (bez nadpisywania świadomej edycji po migracji). */
const migrateNovemberIncompleteOnce = (entries: MonthEntry[]): MonthEntry[] => {
  try {
    if (window.localStorage.getItem(STORAGE_KEYS.nov2026IncompleteMigrated) === '1') {
      return entries;
    }
  } catch {
    /* brak localStorage — tylko dane w pamięci */
  }

  const next = entries.map((entry) => {
    if (entry.year === 2026 && entry.month === 11 && !entry.incomplete) {
      return { ...entry, incomplete: true };
    }
    return entry;
  });

  try {
    window.localStorage.setItem(STORAGE_KEYS.nov2026IncompleteMigrated, '1');
  } catch {
    /* nic do zrobienia */
  }
  return next;
};

export const loadEntries = (): MonthEntry[] => {
  const stored = readJson<unknown>(STORAGE_KEYS.data);
  if (!Array.isArray(stored)) return createSeedData();
  const valid = stored.filter(isValidEntry);
  if (valid.length === 0) return createSeedData();
  return migrateNovemberIncompleteOnce(valid);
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

const isValidActivityReport = (value: unknown): value is EmployeeActivityReport => {
  if (typeof value !== 'object' || value === null) return false;
  const row = value as Partial<EmployeeActivityReport>;
  return (
    typeof row.code === 'string' &&
    (row.region === 'R1' || row.region === 'R2' || row.region === null) &&
    typeof row.periodFrom === 'string' &&
    typeof row.periodTo === 'string' &&
    typeof row.total === 'number' &&
    Array.isArray(row.activities)
  );
};

export const loadActivityReports = (): EmployeeActivityReport[] => {
  const stored = readJson<unknown>(STORAGE_KEYS.activities);
  if (!Array.isArray(stored)) return EMPLOYEE_REPORTS.map((r) => ({ ...r, activities: r.activities.map((a) => ({ ...a })) }));
  const valid = stored.filter(isValidActivityReport);
  return valid.length > 0
    ? valid
    : EMPLOYEE_REPORTS.map((r) => ({ ...r, activities: r.activities.map((a) => ({ ...a })) }));
};

export const saveActivityReports = (reports: EmployeeActivityReport[]): void =>
  writeJson(STORAGE_KEYS.activities, reports);

export const clearActivityReports = (): void => {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.activities);
  } catch {
    /* nic */
  }
};

const isValidRefund = (value: unknown): value is RefundRecord => {
  if (typeof value !== 'object' || value === null) return false;
  const row = value as Partial<RefundRecord>;
  return (
    typeof row.id === 'string' &&
    (row.region === 'R1' || row.region === 'R2') &&
    typeof row.year === 'number' &&
    typeof row.month === 'number' &&
    typeof row.amount === 'number' &&
    typeof row.exfx === 'boolean'
  );
};

export const loadRefunds = (): RefundRecord[] => {
  const stored = readJson<unknown>(STORAGE_KEYS.refunds);
  if (!Array.isArray(stored)) return createSeedRefunds();
  const valid = stored.filter(isValidRefund);
  return valid.length > 0 ? valid : createSeedRefunds();
};

export const saveRefunds = (records: RefundRecord[]): void => writeJson(STORAGE_KEYS.refunds, records);

export const clearRefunds = (): void => {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.refunds);
  } catch {
    /* nic */
  }
};
