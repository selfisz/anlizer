import { employeesByCashShareDesc, type EmployeeActivityReport } from '@/data/employees';
import { buildInsightReport, type InsightItem, type InsightReport } from '@/lib/insights';
import type { Analysis } from '@/lib/analysis';

export type WeekDecisionChartHint = 'refundRate' | 'monthlyTrend' | 'structure';

export interface WeekDecisionPack {
  insight: InsightItem;
  chartHint: WeekDecisionChartHint;
  chartLabel: string;
  cashRanking: Array<{
    code: string;
    region: EmployeeActivityReport['region'];
    cash: number;
    cashShare: number;
    total: number;
  }>;
  headline: string;
  whyThisWeek: string;
}

const toneScore = (item: InsightItem): number => {
  if (item.tone === 'bad') return 0;
  if (item.tone === 'warn') return 1;
  if (item.tone === 'neutral') return 2;
  return 3;
};

/** Wybiera jeden insight P0: najpierw action/warn|bad, potem verdict bad, potem najwyższy priority. */
export const pickP0Insight = (report: InsightReport): InsightItem | null => {
  const pool = [...report.actions, ...report.verdicts, ...report.watches];
  if (pool.length === 0) return null;
  return [...pool].sort(
    (a, b) =>
      toneScore(a) - toneScore(b) ||
      (a.kind === 'action' ? 0 : 1) - (b.kind === 'action' ? 0 : 1) ||
      a.priority - b.priority,
  )[0];
};

const chartForInsight = (insight: InsightItem): { hint: WeekDecisionChartHint; label: string } => {
  const id = insight.id.toLowerCase();
  const title = insight.title.toLowerCase();
  if (id.includes('refund') || title.includes('zwrot')) {
    return { hint: 'refundRate', label: 'Stopa zwrotów — dowód w czasie' };
  }
  if (id.includes('quality') || title.includes('prowizyj') || title.includes('jakość')) {
    return { hint: 'structure', label: 'Struktura prowizyjne / bezprowizyjne / zwroty' };
  }
  return { hint: 'monthlyTrend', label: 'Trend prowizyjnych miesiąc do miesiąca' };
};

/**
 * Tryb „decyzja tygodnia”: jeden insight P0 + wskazówka wykresu + ranking kasowy (top N).
 * Bez scrollowania całej diagnostyki.
 */
export const buildWeekDecision = (
  analysis: Analysis,
  activityReports: EmployeeActivityReport[],
  topN = 5,
): WeekDecisionPack | null => {
  if (analysis.isEmpty) return null;
  const report = buildInsightReport(analysis);
  const insight = pickP0Insight(report);
  if (!insight) return null;

  const { hint, label } = chartForInsight(insight);
  const cashRanking = employeesByCashShareDesc(
    activityReports.filter((r) => r.region === 'R1' || r.region === 'R2'),
  )
    .slice(0, topN)
    .map((row) => ({
      code: row.code,
      region: row.region,
      cash: row.cash,
      cashShare: row.cashShare,
      total: row.total,
    }));

  return {
    insight,
    chartHint: hint,
    chartLabel: label,
    cashRanking,
    headline: report.headline,
    whyThisWeek:
      'Jeden problem na stół: insight P0, jeden wykres dowodowy i ranking koszyka kasowego — bez diagnostyki.',
  };
};
