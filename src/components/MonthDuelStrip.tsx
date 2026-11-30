import clsx from 'clsx';
import { REGION_COLORS, REGION_SHORT } from '@/data/seed';
import { formatCurrency, formatInteger, formatPercent } from '@/lib/format';
import type { MonthMetrics, RegionId } from '@/types';

interface MonthDuelStripProps {
  rows: MonthMetrics[];
}

interface MonthPair {
  month: number;
  label: string;
  r1?: MonthMetrics;
  r2?: MonthMetrics;
}

export const MonthDuelStrip = ({ rows }: MonthDuelStripProps) => {
  const byMonth = new Map<number, MonthPair>();

  for (const row of rows) {
    const existing = byMonth.get(row.month) ?? {
      month: row.month,
      label: row.monthShort,
      r1: undefined,
      r2: undefined,
    };
    if (row.region === 'R1') existing.r1 = row;
    if (row.region === 'R2') existing.r2 = row;
    byMonth.set(row.month, existing);
  }

  const pairs = [...byMonth.values()].sort((a, b) => a.month - b.month);
  if (pairs.length === 0) return null;

  const winner = (pair: MonthPair, key: 'total' | 'refundRate'): RegionId | null => {
    if (!pair.r1 || !pair.r2) return null;
    if (key === 'refundRate') return pair.r1.refundRate <= pair.r2.refundRate ? 'R1' : 'R2';
    return pair.r1.total >= pair.r2.total ? 'R1' : 'R2';
  };

  return (
    <section className="card overflow-hidden">
      <div className="border-b border-line px-4 py-4 sm:px-5">
        <h3 className="font-display text-base font-semibold text-ink">Miesiąc po miesiącu: kto wyżej</h3>
        <p className="mt-1 text-sm text-ink-muted">
          Dla każdego miesiąca widać obie kwoty, przelewy i stopę zwrotów — bez przełączania rejonu.
          Chip „więcej wpłat” oznacza wyższe RAZEM (zł), nie liczbę przelewów.
        </p>
      </div>

      <div className="panel-scroll overflow-x-auto">
        <div className="flex min-w-max gap-3 p-4 sm:p-5">
          {pairs.map((pair) => {
            const totalWinner = winner(pair, 'total');
            const refundWinner = winner(pair, 'refundRate');
            return (
              <article
                key={pair.month}
                className="w-[15.5rem] shrink-0 rounded-2xl border border-line bg-surface-muted/55 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-ink">{pair.label}</p>
                  {totalWinner ? (
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-semibold text-white"
                      style={{ background: REGION_COLORS[totalWinner] }}
                      title="Wyższe RAZEM (prowizyjne + bezprowizyjne)"
                    >
                      więcej wpłat {REGION_SHORT[totalWinner]}
                    </span>
                  ) : null}
                </div>

                <div className="mt-3 space-y-2.5">
                  {(['R1', 'R2'] as const).map((region) => {
                    const row = region === 'R1' ? pair.r1 : pair.r2;
                    if (!row) {
                      return (
                        <div key={region} className="rounded-xl bg-surface/70 px-3 py-2 text-xs text-ink-faint">
                          {REGION_SHORT[region]} · brak danych
                        </div>
                      );
                    }
                    const isVol = totalWinner === region;
                    return (
                      <div
                        key={region}
                        className={clsx(
                          'rounded-xl border px-3 py-2',
                          isVol ? 'border-transparent bg-surface shadow-sm' : 'border-line/70 bg-surface/40',
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ background: REGION_COLORS[region] }}
                            />
                            {REGION_SHORT[region]}
                          </span>
                          <span className="tabular text-sm font-semibold text-ink">
                            {formatCurrency(row.total, 0)}
                          </span>
                        </div>
                        <div className="mt-1 flex justify-between gap-2 text-[11px] text-ink-faint">
                          <span>{formatInteger(row.transfers)} ZDP</span>
                          <span
                            className={clsx(
                              refundWinner === region && 'font-semibold text-emerald-700 dark:text-emerald-400',
                            )}
                          >
                            zwroty {formatPercent(row.refundRate, 1)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
