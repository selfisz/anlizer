import { MONTH_NAMES, MONTH_SHORT } from '@/data/seed';
import type { AggregateMetrics, MonthEntry, MonthMetrics, RegionFilter, RegionId } from '@/types';
import { workingDaysInMonth } from './calendar';
import { coefficientOfVariation, equalWithinCent, linearRegression, mean, median, pearson, safeDivide, stdDev, sum } from './stats';

export const sortEntries = (entries: MonthEntry[]): MonthEntry[] =>
  [...entries].sort((a, b) => {
    if (a.region !== b.region) return a.region < b.region ? -1 : 1;
    if (a.year !== b.year) return a.year - b.year;
    return a.month - b.month;
  });

const quarterOf = (month: number): 1 | 2 | 3 | 4 => (Math.floor((month - 1) / 3) + 1) as 1 | 2 | 3 | 4;

const percentChange = (current: number, previous: number): number | null => {
  if (previous === 0) return null;
  return ((current - previous) / previous) * 100;
};

/**
 * Wzbogaca surowe wiersze o wskaźniki pochodne. Dynamika m/m liczona jest względem
 * faktycznie poprzedzającego miesiąca w tym samym rejonie i pomijana, gdy którykolwiek
 * z dwóch miesięcy jest oznaczony jako niepełny (sekcja 10.3 raportu).
 */
export const enrichEntries = (entries: MonthEntry[]): MonthMetrics[] => {
  const sorted = sortEntries(entries);
  const byRegion = new Map<RegionId, MonthEntry[]>();
  for (const entry of sorted) {
    const list = byRegion.get(entry.region) ?? [];
    list.push(entry);
    byRegion.set(entry.region, list);
  }

  const result: MonthMetrics[] = [];

  for (const [, list] of byRegion) {
    const regionTotal = sum(list.map((entry) => entry.commission + entry.noCommission));
    let cumulative = 0;

    list.forEach((entry, index) => {
      const total = entry.commission + entry.noCommission;
      const grandTotal = total + entry.refunds;
      const workingDays = workingDaysInMonth(entry.year, entry.month);
      const previous = list[index - 1];
      const comparable = previous !== undefined && !entry.incomplete && !previous.incomplete;
      const previousTotal = previous ? previous.commission + previous.noCommission : 0;
      cumulative += total;

      result.push({
        ...entry,
        total,
        grandTotal,
        net: total - entry.refunds,
        avgTransfer: safeDivide(total, entry.transfers),
        avgTransferAll: safeDivide(grandTotal, entry.transfers),
        refundRate: safeDivide(entry.refunds, total) * 100,
        refundsPerTransfer: safeDivide(entry.refunds, entry.transfers),
        noCommissionShare: safeDivide(entry.noCommission, total) * 100,
        workingDays,
        totalPerWorkingDay: safeDivide(total, workingDays),
        transfersPerWorkingDay: safeDivide(entry.transfers, workingDays),
        quarter: quarterOf(entry.month),
        monthLabel: MONTH_NAMES[entry.month - 1],
        monthShort: MONTH_SHORT[entry.month - 1],
        ytdTotal: cumulative,
        shareOfPeriod: safeDivide(total, regionTotal) * 100,
        totalMoM: comparable ? percentChange(total, previousTotal) : null,
        transfersMoM: comparable ? percentChange(entry.transfers, previous.transfers) : null,
        grandTotalMoM: comparable ? percentChange(grandTotal, previousTotal + previous.refunds) : null,
        consistent:
          (entry.declaredTotal === undefined || equalWithinCent(entry.declaredTotal, total)) &&
          (entry.declaredGrandTotal === undefined || equalWithinCent(entry.declaredGrandTotal, grandTotal)),
      });
    });
  }

  return result.sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    if (a.month !== b.month) return a.month - b.month;
    return a.region < b.region ? -1 : 1;
  });
};

/** Przelicza sumy narastające i udziały w okresie w obrębie aktualnie wybranego zakresu. */
export const applyPeriodContext = (rows: MonthMetrics[]): MonthMetrics[] => {
  const byRegion = new Map<RegionId, MonthMetrics[]>();
  for (const row of rows) {
    const list = byRegion.get(row.region) ?? [];
    list.push(row);
    byRegion.set(row.region, list);
  }

  const adjusted = new Map<string, MonthMetrics>();
  for (const [, list] of byRegion) {
    const ordered = [...list].sort((a, b) => (a.year !== b.year ? a.year - b.year : a.month - b.month));
    const regionTotal = sum(ordered.map((row) => row.total));
    let cumulative = 0;
    for (const row of ordered) {
      cumulative += row.total;
      adjusted.set(row.id, {
        ...row,
        ytdTotal: cumulative,
        shareOfPeriod: safeDivide(row.total, regionTotal) * 100,
      });
    }
  }

  return rows.map((row) => adjusted.get(row.id) ?? row);
};

export interface PeriodFilter {
  region: RegionFilter;
  monthFrom: number;
  monthTo: number;
  year: number;
}

export const filterRows = (rows: MonthMetrics[], filter: PeriodFilter): MonthMetrics[] =>
  rows.filter(
    (row) =>
      row.year === filter.year &&
      row.month >= filter.monthFrom &&
      row.month <= filter.monthTo &&
      (filter.region === 'ALL' || row.region === filter.region),
  );

export const aggregate = (rows: MonthMetrics[], region: RegionFilter): AggregateMetrics => {
  const monthlyTotals = new Map<number, number>();
  for (const row of rows) {
    monthlyTotals.set(row.month, (monthlyTotals.get(row.month) ?? 0) + row.total);
  }
  const totalsSeries = [...monthlyTotals.entries()].sort((a, b) => a[0] - b[0]).map(([, value]) => value);

  const commission = sum(rows.map((row) => row.commission));
  const noCommission = sum(rows.map((row) => row.noCommission));
  const refunds = sum(rows.map((row) => row.refunds));
  const transfers = sum(rows.map((row) => row.transfers));
  const total = commission + noCommission;
  const grandTotal = total + refunds;

  const transferSeries: number[] = [];
  const totalSeries: number[] = [];
  const monthlyTransfers = new Map<number, number>();
  for (const row of rows) {
    monthlyTransfers.set(row.month, (monthlyTransfers.get(row.month) ?? 0) + row.transfers);
  }
  for (const month of [...monthlyTotals.keys()].sort((a, b) => a - b)) {
    totalSeries.push(monthlyTotals.get(month) ?? 0);
    transferSeries.push(monthlyTransfers.get(month) ?? 0);
  }

  const orderedMonths = [...monthlyTotals.keys()].sort((a, b) => a - b);
  const lastMonth = orderedMonths.at(-1);
  const prevMonth = orderedMonths.at(-2);
  const lastRows = rows.filter((row) => row.month === lastMonth);
  const lastIncomplete = lastRows.some((row) => row.incomplete);
  const prevRows = rows.filter((row) => row.month === prevMonth);
  const prevIncomplete = prevRows.some((row) => row.incomplete);

  const lastTotal = sum(lastRows.map((row) => row.total));
  const prevTotal = sum(prevRows.map((row) => row.total));
  const lastRefunds = sum(lastRows.map((row) => row.refunds));

  const fit = linearRegression(transferSeries, totalSeries);

  return {
    region,
    months: monthlyTotals.size,
    commission,
    noCommission,
    total,
    refunds,
    grandTotal,
    net: total - refunds,
    transfers,
    avgTransfer: safeDivide(total, transfers),
    avgTransferAll: safeDivide(grandTotal, transfers),
    refundRate: safeDivide(refunds, total) * 100,
    refundsPerTransfer: safeDivide(refunds, transfers),
    noCommissionShare: safeDivide(noCommission, total) * 100,
    avgMonthlyTotal: mean(totalsSeries),
    medianTotal: median(totalsSeries),
    stdDevTotal: stdDev(totalsSeries),
    coefVariation: coefficientOfVariation(totalsSeries),
    correlationTransfersTotal: pearson(transferSeries, totalSeries),
    r2TransfersTotal: fit.r2,
    lastMonthTotalMoM:
      prevMonth === undefined || lastIncomplete || prevIncomplete || prevTotal === 0
        ? null
        : ((lastTotal - prevTotal) / prevTotal) * 100,
    lastMonthRefundRate: lastMonth === undefined ? null : safeDivide(lastRefunds, lastTotal) * 100,
    lastMonthLabel: lastMonth === undefined ? null : MONTH_NAMES[lastMonth - 1],
  };
};

export interface QuarterSummary {
  quarter: 1 | 2 | 3 | 4;
  label: string;
  months: number;
  total: number;
  grandTotal: number;
  refunds: number;
  transfers: number;
  avgMonthly: number;
  avgTransfer: number;
  refundRate: number;
  shareOfPeriod: number;
  complete: boolean;
}

export const quarterlySummary = (rows: MonthMetrics[], expectedMonthsPerQuarter = 3): QuarterSummary[] => {
  const periodTotal = sum(rows.map((row) => row.total));
  const buckets = new Map<number, MonthMetrics[]>();
  for (const row of rows) {
    const list = buckets.get(row.quarter) ?? [];
    list.push(row);
    buckets.set(row.quarter, list);
  }

  return [...buckets.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([quarter, list]) => {
      const distinctMonths = new Set(list.map((row) => row.month)).size;
      const total = sum(list.map((row) => row.total));
      const refunds = sum(list.map((row) => row.refunds));
      const transfers = sum(list.map((row) => row.transfers));
      return {
        quarter: quarter as 1 | 2 | 3 | 4,
        label: `Q${quarter}`,
        months: distinctMonths,
        total,
        grandTotal: total + refunds,
        refunds,
        transfers,
        avgMonthly: safeDivide(total, distinctMonths),
        avgTransfer: safeDivide(total, transfers),
        refundRate: safeDivide(refunds, total) * 100,
        shareOfPeriod: safeDivide(total, periodTotal) * 100,
        complete: distinctMonths >= expectedMonthsPerQuarter,
      };
    });
};

export const consistencyReport = (rows: MonthMetrics[]) => {
  const checks = rows.length * 2;
  const failed = rows.filter((row) => !row.consistent).length * 2;
  return {
    checks,
    passed: checks - failed,
    allPassed: failed === 0,
  };
};
