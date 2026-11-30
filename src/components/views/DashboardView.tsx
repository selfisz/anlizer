import { useMemo, useState } from 'react';
import { CheckCircle2, ChevronDown } from 'lucide-react';
import { ActivityValueStub } from '@/components/ActivityValueStub';
import { AlertsPanel } from '@/components/AlertsPanel';
import { BoardPackExport } from '@/components/BoardPackExport';
import { CashImpactStrip } from '@/components/CashImpactStrip';
import { CommissionPerActivityStrip } from '@/components/CommissionPerActivityStrip';
import { CompositionDiffTable } from '@/components/CompositionDiffTable';
import { ExfxContributionStrip } from '@/components/ExfxContributionStrip';
import { ExfxSideBySideStrip } from '@/components/ExfxSideBySideStrip';
import { InsightsPanel } from '@/components/InsightsPanel';
import { KpiPerspectivesStrip } from '@/components/KpiPerspectivesStrip';
import { MonthDuelStrip } from '@/components/MonthDuelStrip';
import { OperationalLoadStrip } from '@/components/OperationalLoadStrip';
import { RegionAveragesStrip } from '@/components/RegionAveragesStrip';
import { RegionDuelBoard } from '@/components/RegionDuelBoard';
import { RefundsQ3Panel } from '@/components/RefundsQ3Panel';
import { WeekDecisionMode } from '@/components/WeekDecisionMode';
import { YearCoverageStrip } from '@/components/YearCoverageStrip';
import { ZdpSplitStrip } from '@/components/ZdpSplitStrip';
import { AnomalyHeatmap } from '@/components/charts/AnomalyHeatmap';
import { MonthlyTrendChart } from '@/components/charts/MonthlyTrendChart';
import { PaymentsVsRefundsChart } from '@/components/charts/PaymentsVsRefundsChart';
import { QuarterChart, buildQuarterPoints } from '@/components/charts/QuarterChart';
import { RefundRateChart } from '@/components/charts/RefundRateChart';
import { RegionShareChart } from '@/components/charts/RegionShareChart';
import { ScatterCorrelationChart } from '@/components/charts/ScatterCorrelationChart';
import { StructureChart } from '@/components/charts/StructureChart';
import { VolumeValueChart } from '@/components/charts/VolumeValueChart';
import { YtdChart } from '@/components/charts/YtdChart';
import type { EmployeeActivityReport } from '@/data/employees';
import { buildInsightReport } from '@/lib/insights';
import type { Analysis } from '@/lib/analysis';
import { detectLayerMismatch, layerMismatchToAlert } from '@/lib/layerMismatch';
import type { AlertItem, MetricKey, MonthEntry, RefundRecord, ThresholdConfig } from '@/types';

interface DashboardViewProps {
  analysis: Analysis;
  metric: MetricKey;
  thresholds: ThresholdConfig;
  showRegionSplit: boolean;
  includeExfx: boolean;
  year: number;
  monthFrom: number;
  monthTo: number;
  periodLabel: string;
  /** Serie źródłowe (z EXFX) — do porównania side-by-side. */
  sourceEntries: MonthEntry[];
  activityReports: EmployeeActivityReport[];
  refunds: RefundRecord[];
  onOpenAlertInTable?: (alert: AlertItem) => void;
}

export const DashboardView = ({
  analysis,
  metric,
  thresholds,
  showRegionSplit,
  includeExfx,
  year,
  monthFrom,
  monthTo,
  periodLabel,
  sourceEntries,
  activityReports,
  refunds,
  onOpenAlertInTable,
}: DashboardViewProps) => {
  const { monthly, byRegion, consistency } = analysis;
  const [moreOpen, setMoreOpen] = useState(false);
  const [perMonth, setPerMonth] = useState(false);
  const quarterPoints = buildQuarterPoints(analysis.quarters);
  const insights = useMemo(() => buildInsightReport(analysis), [analysis]);

  const mergedAlerts = useMemo(() => {
    const layer = showRegionSplit
      ? detectLayerMismatch(byRegion.R1, byRegion.R2, activityReports)
      : null;
    const extra = layer ? [layerMismatchToAlert(layer)] : [];
    const severityRank = { alert: 0, warn: 1 } as const;
    return [...extra, ...analysis.alerts].sort(
      (a, b) => severityRank[a.severity] - severityRank[b.severity],
    );
  }, [analysis.alerts, activityReports, byRegion.R1, byRegion.R2, showRegionSplit]);

  return (
    <div className="space-y-5">
      <div
        className={
          consistency.allPassed
            ? 'flex items-center gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/8 px-4 py-2.5'
            : 'flex items-center gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5'
        }
      >
        <CheckCircle2
          size={16}
          className={consistency.allPassed ? 'shrink-0 text-emerald-600 dark:text-emerald-400' : 'shrink-0 text-rose-500'}
        />
        <p className="text-xs text-ink-muted">
          Kontrola spójności:{' '}
          <span className="font-semibold text-ink">
            {consistency.passed}/{consistency.checks}
          </span>{' '}
          · RAZEM i RAZEM WSZYSTKO zgadzają się w każdym miesiącu.
        </p>
      </div>

      {!analysis.isEmpty ? (
        <WeekDecisionMode
          analysis={analysis}
          activityReports={activityReports}
          thresholds={thresholds}
        />
      ) : null}

      {!analysis.isEmpty ? <InsightsPanel report={insights} /> : null}

      {showRegionSplit ? (
        <>
          {includeExfx ? (
            <div
              className="rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3"
              role="status"
            >
              <p className="text-sm font-semibold text-ink">Ocena składu rejonu = bez EXFX</p>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                Widok „z EXFX” zawiera kwoty nieruchomości poza składem (zwłaszcza zwroty R II we
                wrześniu). Do oceny składu (HAZO/BKTE/… vs BYWT/…) przełącz na „bez EXFX” w filtrach —
                to jest domyślny widok zarządczy.
              </p>
            </div>
          ) : null}
          <RegionDuelBoard r1={byRegion.R1} r2={byRegion.R2} />
          <KpiPerspectivesStrip r1={byRegion.R1} r2={byRegion.R2} />
          <CommissionPerActivityStrip
            r1={byRegion.R1}
            r2={byRegion.R2}
            monthFrom={monthFrom}
            monthTo={monthTo}
            year={year}
            activityReports={activityReports}
          />
          <BoardPackExport
            analysis={analysis}
            periodLabel={periodLabel}
            includeExfx={includeExfx}
            sourceEntries={sourceEntries}
            year={year}
          />
          <YearCoverageStrip entries={sourceEntries} year={year} />
          <ExfxContributionStrip
            year={year}
            monthFrom={monthFrom}
            monthTo={monthTo}
            subtracted={!includeExfx}
          />
          <ExfxSideBySideStrip
            sourceEntries={sourceEntries}
            year={year}
            monthFrom={monthFrom}
            monthTo={monthTo}
          />
          <CompositionDiffTable
            sourceEntries={sourceEntries}
            year={year}
            monthFrom={monthFrom}
            monthTo={monthTo}
          />
          <ZdpSplitStrip
            year={year}
            monthFrom={monthFrom}
            monthTo={monthTo}
            r1={byRegion.R1}
            r2={byRegion.R2}
            includeExfx={includeExfx}
          />
          <RegionAveragesStrip
            r1={byRegion.R1}
            r2={byRegion.R2}
            monthFrom={monthFrom}
            monthTo={monthTo}
            year={year}
            activityReports={activityReports}
          />
          <CashImpactStrip
            r1={byRegion.R1}
            r2={byRegion.R2}
            monthFrom={monthFrom}
            monthTo={monthTo}
            year={year}
            activityReports={activityReports}
          />
          <ActivityValueStub reports={activityReports} byRegion={byRegion} />
          <OperationalLoadStrip
            sourceEntries={sourceEntries}
            activityReports={activityReports}
            year={year}
            monthFrom={monthFrom}
            monthTo={monthTo}
          />
          <RefundsQ3Panel sourceEntries={sourceEntries} refunds={refunds} year={year} />
          <MonthDuelStrip rows={analysis.rows} />
        </>
      ) : (
        <div className="card card-pad">
          <p className="text-sm font-medium text-ink">Wybrany jest jeden rejon</p>
          <p className="mt-1 text-sm text-ink-muted">
            Ustaw filtr na „Oba rejony”, żeby zobaczyć pełne porównanie I vs II na jednym ekranie.
          </p>
        </div>
      )}

      <section className="space-y-3">
        <div>
          <h3 className="font-display text-base font-semibold text-ink">Dowody w liczbach</h3>
          <p className="mt-1 text-sm text-ink-muted">
            Tylko kluczowe wykresy pod wnioski: trend prowizyjnych i zachowanie zwrotów.
          </p>
        </div>
        <MonthlyTrendChart data={analysis.pivot} metric={metric} regions={analysis.regions} />
        <div className="grid gap-5 xl:grid-cols-2">
          <RefundRateChart data={monthly} regions={analysis.regions} thresholds={thresholds} />
          <AlertsPanel alerts={mergedAlerts} onOpenInTable={onOpenAlertInTable} />
        </div>
      </section>

      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <button
          type="button"
          className="no-tap-highlight flex min-h-12 w-full items-center justify-between gap-3 px-4 py-3 text-left sm:px-5"
          onClick={() => setMoreOpen((open) => !open)}
          aria-expanded={moreOpen}
        >
          <div>
            <p className="text-sm font-semibold text-ink">Więcej wykresów diagnostycznych</p>
            <p className="text-xs text-ink-muted">struktura, YTD, kwartały, korelacja, mapa anomalii</p>
          </div>
          <ChevronDown
            size={18}
            className={`shrink-0 text-ink-muted transition-transform duration-300 ${moreOpen ? 'rotate-180' : ''}`}
          />
        </button>
        {moreOpen ? (
          <div className="animate-fade-up space-y-5 border-t border-line p-4 sm:p-5">
            <div className="grid gap-5 xl:grid-cols-2">
              <PaymentsVsRefundsChart data={monthly} />
              {showRegionSplit ? <RegionShareChart data={analysis.monthly} /> : <YtdChart data={analysis.monthly} regions={analysis.regions} />}
            </div>
            <div className="grid gap-5 xl:grid-cols-2">
              <StructureChart data={analysis.monthly} />
              <VolumeValueChart data={analysis.monthly} />
            </div>
            <div className="grid gap-5 xl:grid-cols-2">
              <YtdChart data={analysis.monthly} regions={analysis.regions} />
              <QuarterChart
                data={quarterPoints}
                regions={analysis.regions}
                perMonth={perMonth}
                onTogglePerMonth={() => setPerMonth((current) => !current)}
              />
            </div>
            <ScatterCorrelationChart series={analysis.scatter} />
            <AnomalyHeatmap rows={analysis.heatmap} />
          </div>
        ) : null}
      </div>
    </div>
  );
};
