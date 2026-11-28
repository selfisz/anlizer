import {
  ArrowLeftRight,
  BadgePercent,
  Banknote,
  CheckCircle2,
  Coins,
  Percent,
  Receipt,
  Undo2,
  Wallet,
} from 'lucide-react';
import { AlertsPanel } from '@/components/AlertsPanel';
import { KpiCard } from '@/components/KpiCard';
import { RegionComparison } from '@/components/RegionComparison';
import { MonthlyTrendChart } from '@/components/charts/MonthlyTrendChart';
import { PaymentsVsRefundsChart } from '@/components/charts/PaymentsVsRefundsChart';
import { RefundRateChart } from '@/components/charts/RefundRateChart';
import { formatCurrency, formatInteger, formatPercent } from '@/lib/format';
import { seriesMoM } from '@/lib/analysis';
import type { Analysis } from '@/lib/analysis';
import type { MetricKey, ThresholdConfig } from '@/types';

interface DashboardViewProps {
  analysis: Analysis;
  metric: MetricKey;
  thresholds: ThresholdConfig;
  showRegionSplit: boolean;
}

export const DashboardView = ({ analysis, metric, thresholds, showRegionSplit }: DashboardViewProps) => {
  const { monthly, totals, byRegion, consistency } = analysis;
  const split = <T,>(pick: (value: typeof byRegion.R1) => T) =>
    showRegionSplit ? { r1: String(pick(byRegion.R1)), r2: String(pick(byRegion.R2)) } : null;

  return (
    <div className="space-y-5">
      <div
        className={
          consistency.allPassed
            ? 'flex items-center gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-4 py-2.5'
            : 'flex items-center gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5'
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
          testów poprawnych (RAZEM = PROWIZYJNE + BEZPROWIZYJNE oraz RAZEM WSZYSTKO = RAZEM + ZWROTY).
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Wpłaty razem"
          value={formatCurrency(totals.total, 0)}
          hint={`${totals.months} mies. · średnio ${formatCurrency(totals.avgMonthlyTotal, 0)}`}
          icon={<Wallet size={16} />}
          accent="brand"
          delta={seriesMoM(monthly, (point) => point.total)}
          spark={monthly.map((point) => point.total)}
          split={split((region) => formatCurrency(region.total, 0))}
        />
        <KpiCard
          label="Zwroty"
          value={formatCurrency(totals.refunds, 0)}
          hint={`${formatCurrency(totals.refundsPerTransfer)} na przelew`}
          icon={<Undo2 size={16} />}
          accent="rose"
          invertDelta
          delta={seriesMoM(monthly, (point) => point.refunds)}
          spark={monthly.map((point) => point.refunds)}
          split={split((region) => formatCurrency(region.refunds, 0))}
        />
        <KpiCard
          label="Stopa zwrotów"
          value={formatPercent(totals.refundRate)}
          hint="ZWROTY / RAZEM"
          icon={<Percent size={16} />}
          accent="rose"
          invertDelta
          delta={seriesMoM(monthly, (point) => point.refundRate)}
          spark={monthly.map((point) => point.refundRate)}
          split={split((region) => formatPercent(region.refundRate))}
        />
        <KpiCard
          label="Liczba przelewów"
          value={formatInteger(totals.transfers)}
          hint="ZDP — obciążenie operacyjne"
          icon={<Receipt size={16} />}
          accent="sky"
          delta={seriesMoM(monthly, (point) => point.transfers)}
          spark={monthly.map((point) => point.transfers)}
          split={split((region) => formatInteger(region.transfers))}
        />
        <KpiCard
          label="Średnia wartość przelewu"
          value={formatCurrency(totals.avgTransfer)}
          hint="RAZEM / ZDP"
          icon={<Coins size={16} />}
          accent="amber"
          delta={seriesMoM(monthly, (point) => point.avgTransfer)}
          spark={monthly.map((point) => point.avgTransfer)}
          split={split((region) => formatCurrency(region.avgTransfer))}
        />
        <KpiCard
          label="Udział bezprowizyjnych"
          value={formatPercent(totals.noCommissionShare, 3)}
          hint={`${formatCurrency(totals.noCommission, 0)} wpłat bez prowizji`}
          icon={<BadgePercent size={16} />}
          accent="sky"
          invertDelta
          delta={seriesMoM(monthly, (point) => point.noCommissionShare)}
          spark={monthly.map((point) => point.noCommissionShare)}
          split={split((region) => formatPercent(region.noCommissionShare, 3))}
        />
        <KpiCard
          label="Wartość netto"
          value={formatCurrency(totals.net, 0)}
          hint="RAZEM − ZWROTY"
          icon={<Banknote size={16} />}
          accent="emerald"
          delta={seriesMoM(monthly, (point) => point.net)}
          spark={monthly.map((point) => point.net)}
          split={split((region) => formatCurrency(region.net, 0))}
        />
        <KpiCard
          label="Zwroty na przelew"
          value={formatCurrency(totals.refundsPerTransfer)}
          hint="ZWROTY / ZDP"
          icon={<ArrowLeftRight size={16} />}
          accent="amber"
          invertDelta
          delta={seriesMoM(monthly, (point) => (point.transfers === 0 ? 0 : point.refunds / point.transfers))}
          spark={monthly.map((point) => (point.transfers === 0 ? 0 : point.refunds / point.transfers))}
          split={split((region) => formatCurrency(region.refundsPerTransfer))}
        />
      </div>

      <MonthlyTrendChart data={analysis.pivot} metric={metric} regions={analysis.regions} />

      <div className="grid gap-5 xl:grid-cols-2">
        <PaymentsVsRefundsChart data={monthly} />
        <RefundRateChart data={monthly} regions={analysis.regions} thresholds={thresholds} />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <AlertsPanel alerts={analysis.alerts} />
        {showRegionSplit ? <RegionComparison r1={byRegion.R1} r2={byRegion.R2} /> : null}
      </div>
    </div>
  );
};
