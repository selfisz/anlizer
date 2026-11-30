import { useMemo } from 'react';
import { Columns2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { EMPLOYEE_REGION_LABELS } from '@/data/employees';
import { REGION_COLORS, REGION_SHORT } from '@/data/seed';
import { buildExfxSideBySide } from '@/lib/exfxCompare';
import { formatCurrency, formatInteger, formatPercent, formatSignedNumber } from '@/lib/format';
import type { MonthEntry, RegionId } from '@/types';

interface ExfxSideBySideStripProps {
  sourceEntries: MonthEntry[];
  year: number;
  monthFrom: number;
  monthTo: number;
}

/**
 * P1.3 — skład (bez EXFX) vs z EXFX side-by-side: prowizyjne i stopa zwrotów.
 * Materializuje distorsję (zwłaszcza wrzesień R II), zamiast polegać tylko na toggle.
 */
export const ExfxSideBySideStrip = ({
  sourceEntries,
  year,
  monthFrom,
  monthTo,
}: ExfxSideBySideStripProps) => {
  const compare = useMemo(
    () => buildExfxSideBySide(sourceEntries, year, monthFrom, monthTo),
    [sourceEntries, year, monthFrom, monthTo],
  );

  const anyDelta = (['R1', 'R2'] as const).some(
    (r) =>
      Math.abs(compare[r].commissionDelta) > 0.5 ||
      Math.abs(compare[r].refundsDelta) > 0.5 ||
      compare[r].transfersDelta !== 0,
  );

  if (!anyDelta) {
    return (
      <Card>
        <CardHeader
          title="Skład vs z EXFX"
          subtitle="W wybranym zakresie brak kwot EXFX w seriach — widoki są identyczne"
          icon={<Columns2 size={16} />}
        />
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader
        title="Skład vs z EXFX"
        subtitle="Side-by-side: prowizyjne i stopa zwrotów — distorsja nieruchomości poza składem"
        icon={<Columns2 size={16} />}
      />
      <div className="space-y-4 px-4 pb-4 sm:px-5">
        <div className="grid gap-4 md:grid-cols-2">
          {(['R1', 'R2'] as const).map((region: RegionId) => {
            const row = compare[region];
            const rateWorseWithExfx = row.withExfx.refundRate > row.withoutExfx.refundRate;
            return (
              <div
                key={region}
                className="rounded-2xl border border-line/80 bg-surface-muted/40 p-3.5"
              >
                <div className="mb-3 flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: REGION_COLORS[region] }}
                  />
                  <p className="text-sm font-semibold text-ink">
                    {EMPLOYEE_REGION_LABELS[region]}
                  </p>
                  {Math.abs(row.refundRateDeltaPp) >= 1 ? (
                    <Badge tone={rateWorseWithExfx ? 'negative' : 'positive'}>
                      stopa {formatSignedNumber(row.refundRateDeltaPp, 1)} pp z EXFX
                    </Badge>
                  ) : null}
                </div>

                <div className="overflow-hidden rounded-xl border border-line/70">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-surface-muted/80 text-ink-faint">
                      <tr>
                        <th className="px-2.5 py-1.5 font-medium">Metryka</th>
                        <th className="px-2.5 py-1.5 font-medium tabular">Skład</th>
                        <th className="px-2.5 py-1.5 font-medium tabular">z EXFX</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line/60">
                      <tr>
                        <td className="px-2.5 py-1.5 text-ink-muted">Prowizyjne</td>
                        <td className="px-2.5 py-1.5 font-medium tabular text-ink">
                          {formatCurrency(row.withoutExfx.commission, 0)}
                        </td>
                        <td className="px-2.5 py-1.5 font-medium tabular text-ink">
                          {formatCurrency(row.withExfx.commission, 0)}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-2.5 py-1.5 text-ink-muted">Zwroty</td>
                        <td className="px-2.5 py-1.5 font-medium tabular text-ink">
                          {formatCurrency(row.withoutExfx.refunds, 0)}
                        </td>
                        <td className="px-2.5 py-1.5 font-medium tabular text-ink">
                          {formatCurrency(row.withExfx.refunds, 0)}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-2.5 py-1.5 text-ink-muted">Stopa zwrotów</td>
                        <td className="px-2.5 py-1.5 font-semibold tabular text-ink">
                          {formatPercent(row.withoutExfx.refundRate)}
                        </td>
                        <td
                          className={
                            rateWorseWithExfx
                              ? 'px-2.5 py-1.5 font-semibold tabular text-rose-700 dark:text-rose-300'
                              : 'px-2.5 py-1.5 font-semibold tabular text-ink'
                          }
                        >
                          {formatPercent(row.withExfx.refundRate)}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-2.5 py-1.5 text-ink-muted">ZDP</td>
                        <td className="px-2.5 py-1.5 font-medium tabular text-ink">
                          {formatInteger(row.withoutExfx.transfers)}
                        </td>
                        <td className="px-2.5 py-1.5 font-medium tabular text-ink">
                          {formatInteger(row.withExfx.transfers)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <p className="mt-2 text-[11px] leading-relaxed text-ink-faint">
                  Wkład EXFX w {REGION_SHORT[region]}: prowizyjne{' '}
                  {formatCurrency(row.commissionDelta, 0)}, zwroty{' '}
                  {formatCurrency(row.refundsDelta, 0)}, {formatInteger(row.transfersDelta)} ZDP.
                </p>
              </div>
            );
          })}
        </div>
        <p className="text-xs leading-relaxed text-ink-muted">
          Ocena składu rejonu = kolumna „Skład”. Kolumna „z EXFX” pokazuje, jak nieruchomości poza
          składem zmieniają prowizyjne i stopę zwrotów (np. wrzesień R II).
        </p>
      </div>
    </Card>
  );
};
