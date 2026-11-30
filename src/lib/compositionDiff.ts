import { applyExfxVisibility } from '@/data/exfx';
import { MONTH_NAMES, MONTH_SHORT } from '@/data/seed';
import { enrichEntries, filterRows } from '@/lib/metrics';
import type { MonthEntry, MonthMetrics, RegionId } from '@/types';

/** Jedna komórka różnicy: z EXFX − bez EXFX (wkład linii EXFX w serii). */
export interface CompositionDiffCell {
  commission: number;
  noCommission: number;
  refunds: number;
  total: number;
  grandTotal: number;
  transfers: number;
  refundRateWith: number;
  refundRateWithout: number;
  refundRateDeltaPp: number;
}

export interface CompositionDiffMonthRow {
  year: number;
  month: number;
  monthLabel: string;
  monthShort: string;
  R1: CompositionDiffCell | null;
  R2: CompositionDiffCell | null;
}

export interface CompositionDiffReport {
  year: number;
  monthFrom: number;
  monthTo: number;
  rows: CompositionDiffMonthRow[];
  /** Suma |delta| zwrotów — skala distorsji w okresie. */
  totalRefundsDelta: { R1: number; R2: number };
  /** Suma delta ZDP (przelewów EXFX). */
  totalTransfersDelta: { R1: number; R2: number };
}

const emptyCell = (): CompositionDiffCell => ({
  commission: 0,
  noCommission: 0,
  refunds: 0,
  total: 0,
  grandTotal: 0,
  transfers: 0,
  refundRateWith: 0,
  refundRateWithout: 0,
  refundRateDeltaPp: 0,
});

const cellFrom = (withRow: MonthMetrics | undefined, withoutRow: MonthMetrics | undefined): CompositionDiffCell | null => {
  if (!withRow && !withoutRow) return null;
  const w = withRow;
  const o = withoutRow;
  if (!w || !o) {
    // Brak pary — nie powinno wystąpić przy tym samym zakresie seedów.
    return emptyCell();
  }
  return {
    commission: w.commission - o.commission,
    noCommission: w.noCommission - o.noCommission,
    refunds: w.refunds - o.refunds,
    total: w.total - o.total,
    grandTotal: w.grandTotal - o.grandTotal,
    transfers: w.transfers - o.transfers,
    refundRateWith: w.refundRate,
    refundRateWithout: o.refundRate,
    refundRateDeltaPp: w.refundRate - o.refundRate,
  };
};

/**
 * Raport „Bez EXFX — skład rejonu”: różnice miesiąc × rejon (z EXFX − bez EXFX).
 * KPI jak w duelu, ale jako tabela distorsji — nie zastępuje trybu bez EXFX.
 */
export const buildCompositionDiff = (
  sourceEntries: MonthEntry[],
  year: number,
  monthFrom: number,
  monthTo: number,
): CompositionDiffReport => {
  const period = { year, monthFrom, monthTo, region: 'ALL' as const };
  const withRows = filterRows(enrichEntries(applyExfxVisibility(sourceEntries, true)), period);
  const withoutRows = filterRows(enrichEntries(applyExfxVisibility(sourceEntries, false)), period);

  const key = (region: RegionId, month: number) => `${region}-${month}`;
  const withMap = new Map(withRows.map((r) => [key(r.region, r.month), r]));
  const withoutMap = new Map(withoutRows.map((r) => [key(r.region, r.month), r]));

  const months = new Set<number>();
  for (const r of withRows) months.add(r.month);
  for (const r of withoutRows) months.add(r.month);

  const sortedMonths = [...months].sort((a, b) => a - b);
  const rows: CompositionDiffMonthRow[] = sortedMonths.map((month) => ({
    year,
    month,
    monthLabel: MONTH_NAMES[month - 1],
    monthShort: MONTH_SHORT[month - 1],
    R1: cellFrom(withMap.get(key('R1', month)), withoutMap.get(key('R1', month))),
    R2: cellFrom(withMap.get(key('R2', month)), withoutMap.get(key('R2', month))),
  }));

  const sumDelta = (region: RegionId, pick: (c: CompositionDiffCell) => number): number =>
    rows.reduce((acc, row) => {
      const cell = row[region];
      return acc + (cell ? pick(cell) : 0);
    }, 0);

  return {
    year,
    monthFrom,
    monthTo,
    rows,
    totalRefundsDelta: {
      R1: sumDelta('R1', (c) => c.refunds),
      R2: sumDelta('R2', (c) => c.refunds),
    },
    totalTransfersDelta: {
      R1: sumDelta('R1', (c) => c.transfers),
      R2: sumDelta('R2', (c) => c.transfers),
    },
  };
};
