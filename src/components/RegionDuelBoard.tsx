import clsx from 'clsx';
import { REGION_COLORS, REGION_LABELS, REGION_SHORT } from '@/data/seed';
import { formatCurrency, formatInteger, formatPercent, formatSignedPercent } from '@/lib/format';
import type { AggregateMetrics } from '@/types';

interface DuelMetric {
  key: string;
  label: string;
  hint: string;
  r1: number;
  r2: number;
  format: (value: number) => string;
  lowerIsBetter?: boolean;
}

interface RegionDuelBoardProps {
  r1: AggregateMetrics;
  r2: AggregateMetrics;
}

const deltaPct = (a: number, b: number): number | null => {
  if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) return null;
  return ((a - b) / Math.abs(b)) * 100;
};

export const RegionDuelBoard = ({ r1, r2 }: RegionDuelBoardProps) => {
  const metrics: DuelMetric[] = [
    {
      key: 'total',
      label: 'Wpłaty razem',
      hint: 'PROWIZYJNE + BEZPROWIZYJNE',
      r1: r1.total,
      r2: r2.total,
      format: (v) => formatCurrency(v, 0),
    },
    {
      key: 'commission',
      label: 'Prowizyjne',
      hint: 'wpłaty objęte prowizją — realny zarobek',
      r1: r1.commission,
      r2: r2.commission,
      format: (v) => formatCurrency(v, 0),
    },
    {
      key: 'noCommission',
      label: 'Bezprowizyjne',
      hint: `kwota bez zarobku · udział ${formatPercent(r1.noCommissionShare, 2)} / ${formatPercent(r2.noCommissionShare, 2)}`,
      r1: r1.noCommission,
      r2: r2.noCommission,
      format: (v) => formatCurrency(v, 0),
      lowerIsBetter: true,
    },
    {
      key: 'refunds',
      label: 'Zwroty',
      hint: 'kwota w okresie',
      r1: r1.refunds,
      r2: r2.refunds,
      format: (v) => formatCurrency(v, 0),
      lowerIsBetter: true,
    },
    {
      key: 'refundRate',
      label: 'Stopa zwrotów',
      hint: 'ZWROTY / RAZEM',
      r1: r1.refundRate,
      r2: r2.refundRate,
      format: (v) => formatPercent(v),
      lowerIsBetter: true,
    },
    {
      key: 'transfers',
      label: 'Przelewy (ZDP)',
      hint: 'agregat — bez rozbicia wpłaty vs zwroty (niepewność)',
      r1: r1.transfers,
      r2: r2.transfers,
      format: formatInteger,
    },
    {
      key: 'avg',
      label: 'Śr. przelew',
      hint: 'RAZEM / ZDP · ZDP może zawierać przelewy zwrotne',
      r1: r1.avgTransfer,
      r2: r2.avgTransfer,
      format: (v) => formatCurrency(v),
    },
    {
      key: 'refundPer',
      label: 'Zwroty / przelew',
      hint: 'ZWROTY / ZDP · mianownik bez rozbicia liniowego',
      r1: r1.refundsPerTransfer,
      r2: r2.refundsPerTransfer,
      format: (v) => formatCurrency(v),
      lowerIsBetter: true,
    },
  ];

  const wins = metrics.reduce(
    (acc, metric) => {
      const leader = metric.lowerIsBetter
        ? metric.r1 <= metric.r2
          ? 'R1'
          : 'R2'
        : metric.r1 >= metric.r2
          ? 'R1'
          : 'R2';
      if (leader === 'R1') acc.r1 += 1;
      else acc.r2 += 1;
      return acc;
    },
    { r1: 0, r2: 0 },
  );

  const volumeLeader = r1.total >= r2.total ? 'R1' : 'R2';
  const volumeGap = deltaPct(Math.max(r1.total, r2.total), Math.min(r1.total, r2.total));

  return (
    <section className="space-y-4">
      <div className="relative overflow-hidden rounded-[1.75rem] border border-line bg-surface shadow-card dark:shadow-card-dark">
        <div
          className="pointer-events-none absolute inset-0 opacity-90"
          style={{
            background:
              'radial-gradient(42rem 22rem at 0% 0%, rgb(13 148 136 / 0.12), transparent 55%), radial-gradient(36rem 20rem at 100% 0%, rgb(194 120 58 / 0.14), transparent 50%)',
          }}
        />
        <div className="relative grid gap-0 md:grid-cols-[1fr_auto_1fr]">
          {(['R1', 'R2'] as const).map((region) => {
            const metricsAgg = region === 'R1' ? r1 : r2;
            const isLeader = volumeLeader === region;
            return (
              <div
                key={region}
                className={clsx(
                  'relative p-5 sm:p-6',
                  region === 'R1' ? 'md:pr-4' : 'md:pl-4',
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-faint">
                      {REGION_SHORT[region]}
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-ink sm:text-[1.75rem]">
                      {REGION_LABELS[region]}
                    </h2>
                  </div>
                  <span
                    className="h-3 w-3 rounded-full ring-4 ring-surface"
                    style={{ background: REGION_COLORS[region] }}
                    aria-hidden
                  />
                </div>

                <p className="tabular mt-5 text-[1.85rem] font-semibold leading-none tracking-tight text-ink sm:text-[2.15rem]">
                  {formatCurrency(metricsAgg.total, 0)}
                </p>
                <p className="mt-2 text-sm text-ink-muted">
                  {formatInteger(metricsAgg.transfers)} przelewów · prowizyjne{' '}
                  {formatCurrency(metricsAgg.commission, 0)}
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="chip border border-line bg-surface-muted text-ink-muted">
                    bezprowizyjne {formatCurrency(metricsAgg.noCommission, 0)}
                  </span>
                  <span className="chip border border-line bg-surface-muted text-ink-muted">
                    stopa zwrotów {formatPercent(metricsAgg.refundRate)}
                  </span>
                  <span className="chip border border-line bg-surface-muted text-ink-muted">
                    kwity zwrotu {formatCurrency(metricsAgg.refunds, 0)}
                  </span>
                  <span className="chip border border-line bg-surface-muted text-ink-muted">
                    śr. przelew {formatCurrency(metricsAgg.avgTransfer, 0)}
                  </span>
                  {isLeader ? (
                    <span
                      className="chip border border-transparent text-white"
                      style={{ background: REGION_COLORS[region] }}
                    >
                      więcej wpłat
                      {volumeGap !== null ? ` · ${formatSignedPercent(volumeGap).replace('+', '')}` : ''}
                    </span>
                  ) : null}
                </div>

                <p className="mt-4 text-xs text-ink-faint">
                  Lepszy wynik w {region === 'R1' ? wins.r1 : wins.r2} z {metrics.length} wskaźników
                </p>
              </div>
            );
          })}

          <div className="pointer-events-none absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 md:block">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-surface/95 text-[11px] font-bold uppercase tracking-wider text-ink-muted shadow-card backdrop-blur">
              vs
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => {
          const max = Math.max(Math.abs(metric.r1), Math.abs(metric.r2)) || 1;
          const leader = metric.lowerIsBetter
            ? metric.r1 <= metric.r2
              ? 'R1'
              : 'R2'
            : metric.r1 >= metric.r2
              ? 'R1'
              : 'R2';
          const gap = deltaPct(
            leader === 'R1' ? metric.r1 : metric.r2,
            leader === 'R1' ? metric.r2 : metric.r1,
          );

          return (
            <article key={metric.key} className="card overflow-hidden p-4 sm:p-4.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-ink-faint">{metric.label}</p>
                  <p className="mt-0.5 text-[11px] text-ink-faint/80">{metric.hint}</p>
                </div>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold text-white"
                  style={{ background: REGION_COLORS[leader] }}
                >
                  {REGION_SHORT[leader]}
                </span>
              </div>

              <div className="mt-3 space-y-2.5">
                {(['R1', 'R2'] as const).map((region) => {
                  const value = region === 'R1' ? metric.r1 : metric.r2;
                  const width = Math.max((Math.abs(value) / max) * 100, 4);
                  const isLead = leader === region;
                  return (
                    <div key={region}>
                      <div className="mb-1 flex items-baseline justify-between gap-2">
                        <span className="text-[11px] font-medium text-ink-muted">{REGION_SHORT[region]}</span>
                        <span
                          className={clsx(
                            'tabular text-sm font-semibold',
                            isLead ? 'text-ink' : 'text-ink-muted',
                          )}
                        >
                          {metric.format(value)}
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-surface-muted">
                        <div
                          className="h-full rounded-full transition-[width] duration-700 ease-out"
                          style={{
                            width: `${width}%`,
                            background: REGION_COLORS[region],
                            opacity: isLead ? 1 : 0.45,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {gap !== null ? (
                <p className="mt-3 text-[11px] text-ink-faint">
                  różnica {formatSignedPercent(gap).replace('+', '')} na korzyść {REGION_SHORT[leader]}
                  {metric.lowerIsBetter ? ' (niżej = lepiej)' : ''}
                </p>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
};
