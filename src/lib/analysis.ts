import type { AggregateMetrics, AlertItem, MetricKey, MonthMetrics, RegionFilter, RegionId } from '@/types';
import { aggregate, applyPeriodContext, consistencyReport, filterRows, quarterlySummary } from './metrics';
import type { PeriodFilter, QuarterSummary } from './metrics';
import {
  activeRegions,
  buildHeatmap,
  buildMetricPivot,
  buildMonthlySeries,
  buildScatterSeries,
} from './series';
import type { HeatmapRow, MetricPivotPoint, MonthlyPoint, ScatterSeries } from './series';
import { buildAlerts } from './thresholds';
import type { ThresholdConfig } from '@/types';

export interface Analysis {
  rows: MonthMetrics[];
  monthly: MonthlyPoint[];
  pivot: MetricPivotPoint[];
  totals: AggregateMetrics;
  byRegion: Record<RegionId, AggregateMetrics>;
  quarters: Record<RegionId, QuarterSummary[]>;
  heatmap: HeatmapRow[];
  scatter: ScatterSeries[];
  alerts: AlertItem[];
  regions: RegionId[];
  consistency: ReturnType<typeof consistencyReport>;
  isEmpty: boolean;
}

export const buildAnalysis = (
  allRows: MonthMetrics[],
  filter: PeriodFilter & { metric: MetricKey; region: RegionFilter },
  thresholds: ThresholdConfig,
): Analysis => {
  const rows = applyPeriodContext(filterRows(allRows, filter));
  const regions = activeRegions(filter.region);
  const r1Rows = rows.filter((row) => row.region === 'R1');
  const r2Rows = rows.filter((row) => row.region === 'R2');

  return {
    rows,
    monthly: buildMonthlySeries(rows),
    pivot: buildMetricPivot(rows, filter.metric),
    totals: aggregate(rows, filter.region),
    byRegion: {
      R1: aggregate(r1Rows, 'R1'),
      R2: aggregate(r2Rows, 'R2'),
    },
    quarters: {
      R1: quarterlySummary(r1Rows),
      R2: quarterlySummary(r2Rows),
    },
    heatmap: buildHeatmap(rows),
    scatter: buildScatterSeries(rows, regions),
    alerts: buildAlerts(rows, thresholds, allRows),
    regions,
    consistency: consistencyReport(rows),
    isEmpty: rows.length === 0,
  };
};

/** Dynamika ostatniego punktu szeregu — pomijana, gdy którykolwiek z dwóch miesięcy jest niepełny. */
export const seriesMoM = (points: MonthlyPoint[], pick: (point: MonthlyPoint) => number): number | null => {
  if (points.length < 2) return null;
  const last = points[points.length - 1];
  const previous = points[points.length - 2];
  if (last.incomplete || previous.incomplete) return null;
  const previousValue = pick(previous);
  if (previousValue === 0) return null;
  return ((pick(last) - previousValue) / previousValue) * 100;
};
