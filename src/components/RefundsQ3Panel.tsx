import { useMemo } from 'react';
import { Receipt } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { REGION_SHORT } from '@/data/seed';
import { buildRefundsQ3Report } from '@/lib/refundsQ3';
import { formatCurrency, formatInteger, formatPercent } from '@/lib/format';
import type { MonthEntry, RefundRecord } from '@/types';

interface RefundsQ3PanelProps {
  sourceEntries: MonthEntry[];
  refunds: RefundRecord[];
  year: number;
}

/**
 * §5.3 — zwroty Q3 R I: koncentracja z serii; przyczyny / EXFX vs skład — luki modelu.
 */
export const RefundsQ3Panel = ({ sourceEntries, refunds, year }: RefundsQ3PanelProps) => {
  const report = useMemo(
    () => buildRefundsQ3Report(sourceEntries, refunds, { region: 'R1', year }),
    [sourceEntries, refunds, year],
  );

  return (
    <Card>
      <CardHeader
        title={`Zwroty Q3 ${REGION_SHORT.R1}`}
        subtitle="Lipiec–wrzesień: koncentracja z serii miesięcznej; przyczyny i udział EXFX — tylko z rejestru (dziś prawie pusty)"
        icon={<Receipt size={16} />}
        actions={
          <Badge tone={report.causesKnown === 0 ? 'warn' : 'neutral'}>
            {report.causesKnown === 0 ? 'brak przyczyn' : `${report.causesKnown} z przyczyną`}
          </Badge>
        }
      />
      <div className="space-y-4 px-4 pb-4 sm:px-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-line/80 bg-surface-muted/40 p-3">
            <p className="text-[11px] uppercase tracking-wide text-ink-faint">Zwroty Q3 (seria)</p>
            <p className="tabular mt-1 text-lg font-semibold text-ink">
              {formatCurrency(report.seriesTotal, 0)}
            </p>
            {report.seriesShareOfYear != null ? (
              <p className="mt-0.5 text-xs text-ink-muted">
                {formatPercent(report.seriesShareOfYear, 1)} zwrotów roku w Q3
              </p>
            ) : null}
          </div>
          <div className="rounded-2xl border border-line/80 bg-surface-muted/40 p-3">
            <p className="text-[11px] uppercase tracking-wide text-ink-faint">Koncentracja</p>
            <p className="tabular mt-1 text-lg font-semibold text-ink">
              {report.peakMonth
                ? `${formatPercent(report.concentrationShare, 1)} w ${report.buckets.find((b) => b.month === report.peakMonth)?.monthShort}`
                : '—'}
            </p>
            <p className="mt-0.5 text-xs text-ink-muted">
              Szczyt {formatCurrency(report.peakAmount, 0)}
            </p>
          </div>
          <div className="rounded-2xl border border-rose-500/20 bg-rose-500/8 p-3">
            <p className="text-[11px] uppercase tracking-wide text-ink-faint">Rejestr vs seria</p>
            <p className="tabular mt-1 text-lg font-semibold text-ink">
              {formatCurrency(report.registryTotal, 0)}
            </p>
            <p className="mt-0.5 text-xs text-ink-muted">
              Luka {formatCurrency(report.seriesMinusRegistry, 0)} poza rejestrem EXFX
            </p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full min-w-[560px] border-collapse text-left text-xs">
            <thead className="bg-surface-muted/80 text-ink-muted">
              <tr>
                <th className="px-3 py-2 font-medium">Miesiąc</th>
                <th className="px-3 py-2 font-medium">Zwroty (seria)</th>
                <th className="px-3 py-2 font-medium">Stopa</th>
                <th className="px-3 py-2 font-medium">Rejestr</th>
                <th className="px-3 py-2 font-medium">EXFX w rejestrze</th>
                <th className="px-3 py-2 font-medium">Przyczyny</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {report.buckets.map((b) => (
                <tr key={b.month} className="tabular text-ink">
                  <td className="px-3 py-2 font-medium">{b.monthShort}</td>
                  <td className="px-3 py-2">{formatCurrency(b.seriesAmount, 0)}</td>
                  <td className="px-3 py-2">{formatPercent(b.seriesRefundRate, 1)}</td>
                  <td className="px-3 py-2">
                    {b.registryCount > 0
                      ? `${formatCurrency(b.registryAmount, 0)} (${formatInteger(b.registryCount)})`
                      : '—'}
                  </td>
                  <td className="px-3 py-2">
                    {b.registryExfxAmount > 0 ? formatCurrency(b.registryExfxAmount, 0) : '—'}
                  </td>
                  <td className="px-3 py-2 text-ink-muted">
                    {b.registryCount === 0
                      ? 'brak wpisów'
                      : b.withCause === 0
                        ? '0 znanych'
                        : `${b.withCause}/${b.registryCount}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className="space-y-1.5 rounded-2xl border border-amber-500/25 bg-amber-500/8 px-3.5 py-3 text-xs leading-relaxed text-ink-muted">
          {report.limitations.map((line) => (
            <li key={line}>· {line}</li>
          ))}
        </ul>
      </div>
    </Card>
  );
};
