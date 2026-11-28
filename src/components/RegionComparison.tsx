import { Card, CardHeader } from '@/components/ui/Card';
import { REGION_COLORS, REGION_LABELS } from '@/data/seed';
import { formatCurrency, formatInteger, formatPercent } from '@/lib/format';
import type { AggregateMetrics } from '@/types';

interface ComparisonRow {
  label: string;
  hint: string;
  r1: number;
  r2: number;
  format: (value: number) => string;
  /** true, gdy niższa wartość jest lepsza (zwroty) */
  lowerIsBetter?: boolean;
}

interface RegionComparisonProps {
  r1: AggregateMetrics;
  r2: AggregateMetrics;
}

export const RegionComparison = ({ r1, r2 }: RegionComparisonProps) => {
  const rows: ComparisonRow[] = [
    { label: 'RAZEM — wpłaty', hint: 'PROWIZYJNE + BEZPROWIZYJNE', r1: r1.total, r2: r2.total, format: (v) => formatCurrency(v, 0) },
    {
      label: 'Prowizyjne',
      hint: 'wpłaty objęte prowizją — realny zarobek',
      r1: r1.commission,
      r2: r2.commission,
      format: (v) => formatCurrency(v, 0),
    },
    {
      label: 'Zwroty',
      hint: 'kwota zwrotów w okresie',
      r1: r1.refunds,
      r2: r2.refunds,
      format: (v) => formatCurrency(v, 0),
      lowerIsBetter: true,
    },
    {
      label: 'Stopa zwrotów',
      hint: 'ZWROTY / RAZEM',
      r1: r1.refundRate,
      r2: r2.refundRate,
      format: (v) => formatPercent(v),
      lowerIsBetter: true,
    },
    { label: 'Liczba przelewów', hint: 'ZDP', r1: r1.transfers, r2: r2.transfers, format: formatInteger },
    {
      label: 'Śr. wartość przelewu',
      hint: 'RAZEM / ZDP',
      r1: r1.avgTransfer,
      r2: r2.avgTransfer,
      format: (v) => formatCurrency(v),
    },
    {
      label: 'Udział bezprowizyjnych',
      hint: 'BEZPROWIZYJNE / RAZEM',
      r1: r1.noCommissionShare,
      r2: r2.noCommissionShare,
      format: (v) => formatPercent(v, 3),
      lowerIsBetter: true,
    },
    {
      label: 'Zwroty na przelew',
      hint: 'ZWROTY / ZDP',
      r1: r1.refundsPerTransfer,
      r2: r2.refundsPerTransfer,
      format: (v) => formatCurrency(v),
      lowerIsBetter: true,
    },
  ];

  return (
    <Card>
      <CardHeader
        title="Porównanie rejonów"
        subtitle="Wartości za wybrany zakres. Długość paska jest proporcjonalna do wyższej z dwóch wartości."
      />
      <div className="divide-y divide-line">
        {rows.map((row) => {
          const max = Math.max(Math.abs(row.r1), Math.abs(row.r2)) || 1;
          const leader = row.lowerIsBetter ? (row.r1 <= row.r2 ? 'R1' : 'R2') : row.r1 >= row.r2 ? 'R1' : 'R2';
          return (
            <div key={row.label} className="px-4 py-3 sm:px-5">
              <div className="mb-2 flex items-baseline justify-between gap-3">
                <p className="text-sm font-medium text-ink">{row.label}</p>
                <p className="text-[11px] text-ink-faint">{row.hint}</p>
              </div>
              <div className="space-y-1.5">
                {(['R1', 'R2'] as const).map((region) => {
                  const value = region === 'R1' ? row.r1 : row.r2;
                  const width = Math.max((Math.abs(value) / max) * 100, 2);
                  return (
                    <div key={region} className="flex items-center gap-3">
                      <span className="w-14 shrink-0 text-[11px] font-medium text-ink-muted">
                        {REGION_LABELS[region]}
                      </span>
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
                        <div
                          className="h-full rounded-full transition-[width] duration-700 ease-out"
                          style={{
                            width: `${width}%`,
                            background: REGION_COLORS[region],
                            opacity: leader === region ? 1 : 0.55,
                          }}
                        />
                      </div>
                      <span className="tabular w-36 shrink-0 text-right text-xs font-semibold text-ink sm:w-40">
                        {row.format(value)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
};
