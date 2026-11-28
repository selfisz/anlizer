import { MONTH_SHORT } from '@/data/seed';
import type { MetricDefinition, MetricKey, MonthMetrics, RegionFilter, RegionId } from '@/types';
import { linearRegression, mean, safeDivide, stdDev, sum } from './stats';

export const METRIC_DEFINITIONS: MetricDefinition[] = [
  { key: 'total', label: 'Wpłaty RAZEM', shortLabel: 'RAZEM', unit: 'PLN', description: 'PROWIZYJNE + BEZPROWIZYJNE' },
  {
    key: 'grandTotal',
    label: 'RAZEM WSZYSTKO',
    shortLabel: 'RW',
    unit: 'PLN',
    description: 'RAZEM + ZWROTY — skala obsłużonego obrotu',
  },
  { key: 'net', label: 'Wartość netto', shortLabel: 'Netto', unit: 'PLN', description: 'RAZEM − ZWROTY' },
  { key: 'commission', label: 'Prowizyjne', shortLabel: 'Prow.', unit: 'PLN', description: 'Wpłaty objęte prowizją' },
  {
    key: 'noCommission',
    label: 'Bezprowizyjne',
    shortLabel: 'Bezprow.',
    unit: 'PLN',
    description: 'Wpłaty zwolnione z prowizji',
  },
  { key: 'refunds', label: 'Zwroty', shortLabel: 'Zwroty', unit: 'PLN', description: 'Kwota zwrotów w miesiącu' },
  { key: 'transfers', label: 'Liczba przelewów', shortLabel: 'ZDP', unit: 'szt.', description: 'ZDP' },
  {
    key: 'avgTransfer',
    label: 'Średnia wartość przelewu',
    shortLabel: 'Śr. przelew',
    unit: 'PLN',
    description: 'RAZEM / ZDP',
  },
  { key: 'refundRate', label: 'Stopa zwrotów', shortLabel: 'Stopa zwr.', unit: '%', description: 'ZWROTY / RAZEM' },
];

export const metricDefinition = (key: MetricKey): MetricDefinition =>
  METRIC_DEFINITIONS.find((definition) => definition.key === key) ?? METRIC_DEFINITIONS[0];

/** Agregacja wskaźnika po wierszach — wskaźniki ilorazowe liczone z sum, nie jako średnia ze średnich. */
export const aggregateMetric = (rows: MonthMetrics[], key: MetricKey): number => {
  if (rows.length === 0) return 0;
  const total = sum(rows.map((row) => row.total));
  switch (key) {
    case 'avgTransfer':
      return safeDivide(total, sum(rows.map((row) => row.transfers)));
    case 'refundRate':
      return safeDivide(sum(rows.map((row) => row.refunds)), total) * 100;
    default:
      return sum(rows.map((row) => row[key]));
  }
};

export interface MetricPivotPoint {
  month: number;
  label: string;
  incomplete: boolean;
  R1: number | null;
  R2: number | null;
  ALL: number;
}

/** Szereg miesięczny wybranego wskaźnika z rozbiciem na rejony — pod przełącznik metryki. */
export const buildMetricPivot = (rows: MonthMetrics[], key: MetricKey): MetricPivotPoint[] => {
  const months = [...new Set(rows.map((row) => row.month))].sort((a, b) => a - b);
  return months.map((month) => {
    const monthRows = rows.filter((row) => row.month === month);
    const r1Rows = monthRows.filter((row) => row.region === 'R1');
    const r2Rows = monthRows.filter((row) => row.region === 'R2');
    return {
      month,
      label: MONTH_SHORT[month - 1],
      incomplete: monthRows.some((row) => row.incomplete),
      R1: r1Rows.length > 0 ? aggregateMetric(r1Rows, key) : null,
      R2: r2Rows.length > 0 ? aggregateMetric(r2Rows, key) : null,
      ALL: aggregateMetric(monthRows, key),
    };
  });
};

export interface MonthlyPoint {
  month: number;
  label: string;
  incomplete: boolean;
  commission: number;
  noCommission: number;
  total: number;
  refunds: number;
  grandTotal: number;
  net: number;
  transfers: number;
  avgTransfer: number;
  refundRate: number;
  noCommissionShare: number;
  totalPerWorkingDay: number;
  r1Total: number;
  r2Total: number;
  r1RefundRate: number | null;
  r2RefundRate: number | null;
  r1Ytd: number;
  r2Ytd: number;
  ytd: number;
  shareR1: number;
  shareR2: number;
  shareOfPeriod: number;
}

const emptyAccumulator = () => ({
  commission: 0,
  noCommission: 0,
  refunds: 0,
  transfers: 0,
  r1Total: 0,
  r2Total: 0,
  r1Refunds: 0,
  r2Refunds: 0,
  incomplete: false,
  workingDays: 0,
});

/** Buduje szereg miesięczny dla wybranego zakresu: agregat oraz rozbicie na rejony. */
export const buildMonthlySeries = (rows: MonthMetrics[]): MonthlyPoint[] => {
  const byMonth = new Map<number, ReturnType<typeof emptyAccumulator>>();

  for (const row of rows) {
    const bucket = byMonth.get(row.month) ?? emptyAccumulator();
    bucket.commission += row.commission;
    bucket.noCommission += row.noCommission;
    bucket.refunds += row.refunds;
    bucket.transfers += row.transfers;
    bucket.incomplete = bucket.incomplete || Boolean(row.incomplete);
    bucket.workingDays = Math.max(bucket.workingDays, row.workingDays);
    if (row.region === 'R1') {
      bucket.r1Total += row.total;
      bucket.r1Refunds += row.refunds;
    } else {
      bucket.r2Total += row.total;
      bucket.r2Refunds += row.refunds;
    }
    byMonth.set(row.month, bucket);
  }

  const months = [...byMonth.keys()].sort((a, b) => a - b);
  const periodTotal = sum(months.map((month) => {
    const bucket = byMonth.get(month)!;
    return bucket.commission + bucket.noCommission;
  }));

  let cumulative = 0;
  let cumulativeR1 = 0;
  let cumulativeR2 = 0;

  return months.map((month) => {
    const bucket = byMonth.get(month)!;
    const total = bucket.commission + bucket.noCommission;
    const grandTotal = total + bucket.refunds;
    cumulative += total;
    cumulativeR1 += bucket.r1Total;
    cumulativeR2 += bucket.r2Total;
    const regionSum = bucket.r1Total + bucket.r2Total;

    return {
      month,
      label: MONTH_SHORT[month - 1],
      incomplete: bucket.incomplete,
      commission: bucket.commission,
      noCommission: bucket.noCommission,
      total,
      refunds: bucket.refunds,
      grandTotal,
      net: total - bucket.refunds,
      transfers: bucket.transfers,
      avgTransfer: safeDivide(total, bucket.transfers),
      refundRate: safeDivide(bucket.refunds, total) * 100,
      noCommissionShare: safeDivide(bucket.noCommission, total) * 100,
      totalPerWorkingDay: safeDivide(total, bucket.workingDays),
      r1Total: bucket.r1Total,
      r2Total: bucket.r2Total,
      r1RefundRate: bucket.r1Total === 0 ? null : (bucket.r1Refunds / bucket.r1Total) * 100,
      r2RefundRate: bucket.r2Total === 0 ? null : (bucket.r2Refunds / bucket.r2Total) * 100,
      r1Ytd: cumulativeR1,
      r2Ytd: cumulativeR2,
      ytd: cumulative,
      shareR1: safeDivide(bucket.r1Total, regionSum) * 100,
      shareR2: safeDivide(bucket.r2Total, regionSum) * 100,
      shareOfPeriod: safeDivide(total, periodTotal) * 100,
    };
  });
};

export interface ScatterSeries {
  region: RegionId;
  points: Array<{ transfers: number; total: number; label: string }>;
  line: Array<{ transfers: number; fit: number }>;
  r2: number;
  slope: number;
}

export const buildScatterSeries = (rows: MonthMetrics[], regions: RegionId[]): ScatterSeries[] =>
  regions.map((region) => {
    const regionRows = rows.filter((row) => row.region === region).sort((a, b) => a.transfers - b.transfers);
    const xs = regionRows.map((row) => row.transfers);
    const ys = regionRows.map((row) => row.total);
    const fit = linearRegression(xs, ys);
    const minX = xs.length > 0 ? Math.min(...xs) : 0;
    const maxX = xs.length > 0 ? Math.max(...xs) : 0;

    return {
      region,
      points: regionRows.map((row) => ({ transfers: row.transfers, total: row.total, label: row.monthLabel })),
      line: [
        { transfers: minX, fit: fit.intercept + fit.slope * minX },
        { transfers: maxX, fit: fit.intercept + fit.slope * maxX },
      ],
      r2: fit.r2,
      slope: fit.slope,
    };
  });

export const HEATMAP_METRICS = [
  { key: 'total', label: 'RAZEM' },
  { key: 'refunds', label: 'ZWROTY' },
  { key: 'refundRate', label: 'Stopa zwrotów' },
  { key: 'transfers', label: 'ZDP' },
  { key: 'avgTransfer', label: 'Śr. przelew' },
  { key: 'noCommissionShare', label: 'Udział bezprow.' },
] as const;

export type HeatmapMetricKey = (typeof HEATMAP_METRICS)[number]['key'];

export interface HeatmapCell {
  month: number;
  label: string;
  z: number;
  value: number;
}

export interface HeatmapRow {
  key: HeatmapMetricKey;
  label: string;
  cells: HeatmapCell[];
}

/** Mapa cieplna anomalii — kolorowanie po wyniku standaryzowanym w obrębie wybranego zakresu. */
export const buildHeatmap = (rows: MonthMetrics[]): HeatmapRow[] => {
  const months = [...new Set(rows.map((row) => row.month))].sort((a, b) => a - b);

  return HEATMAP_METRICS.map(({ key, label }) => {
    const values = months.map((month) => {
      const monthRows = rows.filter((row) => row.month === month);
      if (key === 'refundRate') {
        const total = sum(monthRows.map((row) => row.total));
        return safeDivide(sum(monthRows.map((row) => row.refunds)), total) * 100;
      }
      if (key === 'avgTransfer') {
        const transfers = sum(monthRows.map((row) => row.transfers));
        return safeDivide(sum(monthRows.map((row) => row.total)), transfers);
      }
      if (key === 'noCommissionShare') {
        const total = sum(monthRows.map((row) => row.total));
        return safeDivide(sum(monthRows.map((row) => row.noCommission)), total) * 100;
      }
      return sum(monthRows.map((row) => row[key]));
    });

    const avg = mean(values);
    const sd = stdDev(values);

    return {
      key,
      label,
      cells: months.map((month, index) => ({
        month,
        label: MONTH_SHORT[month - 1],
        value: values[index],
        z: sd === 0 ? 0 : (values[index] - avg) / sd,
      })),
    };
  });
};

export const activeRegions = (filter: RegionFilter): RegionId[] => (filter === 'ALL' ? ['R1', 'R2'] : [filter]);
