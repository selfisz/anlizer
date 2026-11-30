import { useMemo, useState } from 'react';
import { Focus, ListOrdered } from 'lucide-react';
import clsx from 'clsx';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { MonthlyTrendChart } from '@/components/charts/MonthlyTrendChart';
import { RefundRateChart } from '@/components/charts/RefundRateChart';
import { StructureChart } from '@/components/charts/StructureChart';
import { EMPLOYEE_REGION_LABELS, regionKey, type EmployeeActivityReport } from '@/data/employees';
import { REGION_COLORS } from '@/data/seed';
import type { Analysis } from '@/lib/analysis';
import { formatInteger, formatPercent } from '@/lib/format';
import { buildWeekDecision } from '@/lib/weekDecision';
import type { ThresholdConfig } from '@/types';

interface WeekDecisionModeProps {
  analysis: Analysis;
  activityReports: EmployeeActivityReport[];
  thresholds: ThresholdConfig;
}

const TONE_BORDER = {
  good: 'border-emerald-500/30 bg-emerald-500/8',
  warn: 'border-amber-500/35 bg-amber-500/10',
  bad: 'border-rose-500/35 bg-rose-500/10',
  neutral: 'border-line bg-surface-muted/50',
} as const;

/**
 * §5.4 — tryb „decyzja tygodnia”: 1 insight P0 + 1 wykres + ranking kasowy.
 */
export const WeekDecisionMode = ({
  analysis,
  activityReports,
  thresholds,
}: WeekDecisionModeProps) => {
  const [open, setOpen] = useState(true);
  const pack = useMemo(
    () => buildWeekDecision(analysis, activityReports),
    [analysis, activityReports],
  );

  if (!pack) return null;

  return (
    <Card className="ring-1 ring-brand-500/20">
      <CardHeader
        title="Decyzja tygodnia"
        subtitle={pack.whyThisWeek}
        icon={<Focus size={16} />}
        actions={
          <button
            type="button"
            className="text-xs font-medium text-brand-600 dark:text-brand-300"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? 'Zwiń' : 'Rozwiń'}
          </button>
        }
      />
      {open ? (
        <div className="space-y-4 px-4 pb-4 sm:px-5">
          <article className={clsx('rounded-2xl border p-4', TONE_BORDER[pack.insight.tone])}>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge tone={pack.insight.tone === 'bad' ? 'negative' : pack.insight.tone === 'warn' ? 'warn' : 'brand'}>
                P0
              </Badge>
              <span className="text-[11px] uppercase tracking-wide text-ink-faint">
                {pack.insight.kind}
              </span>
            </div>
            <p className="text-sm font-semibold leading-snug text-ink">{pack.insight.title}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{pack.insight.body}</p>
          </article>

          <div>
            <p className="mb-2 text-xs font-medium text-ink-muted">{pack.chartLabel}</p>
            {pack.chartHint === 'refundRate' ? (
              <RefundRateChart
                data={analysis.monthly}
                regions={analysis.regions}
                thresholds={thresholds}
              />
            ) : null}
            {pack.chartHint === 'monthlyTrend' ? (
              <MonthlyTrendChart
                data={analysis.pivot}
                metric="commission"
                regions={analysis.regions}
              />
            ) : null}
            {pack.chartHint === 'structure' ? (
              <StructureChart data={analysis.monthly} />
            ) : null}
          </div>

          <div>
            <div className="mb-2 flex items-center gap-2">
              <ListOrdered size={14} className="text-ink-muted" />
              <p className="text-xs font-medium text-ink">Ranking koszyka kasowego (udział)</p>
            </div>
            <ol className="divide-y divide-line overflow-hidden rounded-xl border border-line">
              {pack.cashRanking.map((row, i) => (
                <li
                  key={row.code}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm"
                >
                  <span className="flex items-center gap-2">
                    <span className="tabular w-5 text-xs text-ink-faint">{i + 1}.</span>
                    {row.region ? (
                      <span
                        className="inline-block h-2 w-2 rounded-full"
                        style={{ backgroundColor: REGION_COLORS[row.region] }}
                        title={EMPLOYEE_REGION_LABELS[regionKey(row.region)]}
                      />
                    ) : null}
                    <span className="font-semibold text-ink">{row.code}</span>
                  </span>
                  <span className="tabular text-xs text-ink-muted">
                    {formatPercent(row.cashShare, 1)} · {formatInteger(row.cash)} kasowych
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      ) : null}
    </Card>
  );
};
