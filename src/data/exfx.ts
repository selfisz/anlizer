import type { MonthEntry, RegionId } from '@/types';
import { SEED_YEAR } from '@/data/seed';

/**
 * EXFX (nieruchomości) — poza składem rejonu, ale kwoty siedzą w seriach RI/RII.
 * Źródło: notatki ZDP (zdjęcia Notepad), zdigitalizowane w Project store
 * `internal/exfx/exfx-zdp-2026.md`.
 *
 * Jedna linia ZDP = jeden przelew. Na jednej linii mogą być dwa rodzaje kwot
 * (np. BEZPROWIZYJNIE + ZWROT).
 */

export type ExfxKind = 'PROWIZYJNIE' | 'BEZPROWIZYJNIE' | 'ZWROT';

export interface ExfxAmount {
  kind: ExfxKind;
  amount: number;
}

export interface ExfxZdpLine {
  region: RegionId;
  year: number;
  month: number;
  /** Numer linii ZDP w miesiącu (1-based, jak w notatkach). */
  zdp: number;
  amounts: ExfxAmount[];
}

/** Wszystkie linie EXFX w zbiorach rejonów za 2026. */
export const EXFX_ZDP_LINES: ExfxZdpLine[] = [
  // —— Rejon II ——
  {
    region: 'R2',
    year: SEED_YEAR,
    month: 9,
    zdp: 1,
    amounts: [{ kind: 'ZWROT', amount: 29800 }],
  },
  {
    region: 'R2',
    year: SEED_YEAR,
    month: 9,
    zdp: 2,
    amounts: [{ kind: 'ZWROT', amount: 29800 }],
  },
  {
    region: 'R2',
    year: SEED_YEAR,
    month: 9,
    zdp: 3,
    amounts: [{ kind: 'ZWROT', amount: 29800 }],
  },
  {
    region: 'R2',
    year: SEED_YEAR,
    month: 9,
    zdp: 4,
    amounts: [{ kind: 'ZWROT', amount: 29800 }],
  },
  {
    region: 'R2',
    year: SEED_YEAR,
    month: 8,
    zdp: 1,
    amounts: [{ kind: 'BEZPROWIZYJNIE', amount: 900 }],
  },
  {
    region: 'R2',
    year: SEED_YEAR,
    month: 6,
    zdp: 1,
    amounts: [{ kind: 'ZWROT', amount: 2000 }],
  },
  {
    region: 'R2',
    year: SEED_YEAR,
    month: 6,
    zdp: 2,
    amounts: [{ kind: 'ZWROT', amount: 2000 }],
  },
  {
    region: 'R2',
    year: SEED_YEAR,
    month: 6,
    zdp: 3,
    amounts: [
      { kind: 'BEZPROWIZYJNIE', amount: 1224.44 },
      { kind: 'ZWROT', amount: 775.56 },
    ],
  },
  {
    region: 'R2',
    year: SEED_YEAR,
    month: 6,
    zdp: 4,
    amounts: [{ kind: 'ZWROT', amount: 200 }],
  },

  // —— Rejon I ——
  {
    region: 'R1',
    year: SEED_YEAR,
    month: 9,
    zdp: 1,
    amounts: [{ kind: 'PROWIZYJNIE', amount: 1354.97 }],
  },
  {
    region: 'R1',
    year: SEED_YEAR,
    month: 9,
    zdp: 2,
    amounts: [{ kind: 'ZWROT', amount: 500 }],
  },
  {
    region: 'R1',
    year: SEED_YEAR,
    month: 6,
    zdp: 1,
    amounts: [{ kind: 'ZWROT', amount: 1500 }],
  },
  {
    region: 'R1',
    year: SEED_YEAR,
    month: 6,
    zdp: 2,
    amounts: [{ kind: 'ZWROT', amount: 200 }],
  },
  {
    region: 'R1',
    year: SEED_YEAR,
    month: 6,
    zdp: 3,
    amounts: [{ kind: 'ZWROT', amount: 200 }],
  },
];

export interface ExfxMonthTotals {
  region: RegionId;
  year: number;
  month: number;
  commission: number;
  noCommission: number;
  refunds: number;
  /** Liczba linii ZDP EXFX w miesiącu. */
  transfers: number;
  /** Suma wszystkich kwot EXFX (prowizyjne + bezprowizyjne + zwroty). */
  amountTotal: number;
}

const emptyTotals = (region: RegionId, year: number, month: number): ExfxMonthTotals => ({
  region,
  year,
  month,
  commission: 0,
  noCommission: 0,
  refunds: 0,
  transfers: 0,
  amountTotal: 0,
});

const addAmount = (bucket: ExfxMonthTotals, amount: ExfxAmount): void => {
  if (amount.kind === 'PROWIZYJNIE') bucket.commission += amount.amount;
  else if (amount.kind === 'BEZPROWIZYJNIE') bucket.noCommission += amount.amount;
  else bucket.refunds += amount.amount;
  bucket.amountTotal += amount.amount;
};

/** Agregacja EXFX po rejonie i miesiącu. */
export const exfxMonthTotals = (
  lines: ExfxZdpLine[] = EXFX_ZDP_LINES,
): ExfxMonthTotals[] => {
  const map = new Map<string, ExfxMonthTotals>();
  for (const line of lines) {
    const key = `${line.region}-${line.year}-${line.month}`;
    const bucket = map.get(key) ?? emptyTotals(line.region, line.year, line.month);
    bucket.transfers += 1;
    for (const amount of line.amounts) addAmount(bucket, amount);
    map.set(key, bucket);
  }
  return [...map.values()].sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    if (a.month !== b.month) return a.month - b.month;
    return a.region < b.region ? -1 : 1;
  });
};

export const exfxTotalsFor = (
  region: RegionId,
  year: number,
  month: number,
  lines: ExfxZdpLine[] = EXFX_ZDP_LINES,
): ExfxMonthTotals => {
  const found = exfxMonthTotals(lines).find(
    (row) => row.region === region && row.year === year && row.month === month,
  );
  return found ?? emptyTotals(region, year, month);
};

export interface ExfxPeriodContribution {
  region: RegionId | 'ALL';
  commission: number;
  noCommission: number;
  refunds: number;
  transfers: number;
  amountTotal: number;
  monthsWithExfx: number;
}

/** Wkład EXFX w wybranym zakresie miesięcy (jeden rejon lub suma obu). */
export const exfxContributionInPeriod = (
  year: number,
  monthFrom: number,
  monthTo: number,
  region: RegionId | 'ALL' = 'ALL',
  lines: ExfxZdpLine[] = EXFX_ZDP_LINES,
): ExfxPeriodContribution => {
  const rows = exfxMonthTotals(lines).filter(
    (row) =>
      row.year === year &&
      row.month >= monthFrom &&
      row.month <= monthTo &&
      (region === 'ALL' || row.region === region),
  );
  const result: ExfxPeriodContribution = {
    region,
    commission: 0,
    noCommission: 0,
    refunds: 0,
    transfers: 0,
    amountTotal: 0,
    monthsWithExfx: rows.length,
  };
  for (const row of rows) {
    result.commission += row.commission;
    result.noCommission += row.noCommission;
    result.refunds += row.refunds;
    result.transfers += row.transfers;
    result.amountTotal += row.amountTotal;
  }
  return result;
};

const roundCents = (value: number): number => Math.round(value * 100) / 100;

/**
 * Gdy `includeExfx` = false, odejmuje kwoty i liczbę ZDP EXFX od serii miesięcznych.
 * Gdy true — zwraca kopię bez zmian (serie źródłowe zawierają EXFX).
 */
export const applyExfxVisibility = (
  entries: MonthEntry[],
  includeExfx: boolean,
  lines: ExfxZdpLine[] = EXFX_ZDP_LINES,
): MonthEntry[] => {
  if (includeExfx) return entries.map((entry) => ({ ...entry }));

  const byKey = new Map(
    exfxMonthTotals(lines).map((row) => [`${row.region}-${row.year}-${row.month}`, row]),
  );

  return entries.map((entry) => {
    const exfx = byKey.get(`${entry.region}-${entry.year}-${entry.month}`);
    if (!exfx) return { ...entry };

    const commission = roundCents(Math.max(0, entry.commission - exfx.commission));
    const noCommission = roundCents(Math.max(0, entry.noCommission - exfx.noCommission));
    const refunds = roundCents(Math.max(0, entry.refunds - exfx.refunds));
    const transfers = Math.max(0, entry.transfers - exfx.transfers);
    const total = roundCents(commission + noCommission);
    const grandTotal = roundCents(total + refunds);

    return {
      ...entry,
      commission,
      noCommission,
      refunds,
      transfers,
      // Po odjęciu EXFX deklarowane sumy źródłowe już nie obowiązują —
      // spójność liczona z commission + noCommission / refunds.
      declaredTotal: total,
      declaredGrandTotal: grandTotal,
    };
  });
};
