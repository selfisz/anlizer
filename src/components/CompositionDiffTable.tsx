import { useMemo } from 'react';
import { Table2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { REGION_SHORT } from '@/data/seed';
import { buildCompositionDiff } from '@/lib/compositionDiff';
import { formatCurrency, formatInteger, formatSignedNumber } from '@/lib/format';
import type { MonthEntry } from '@/types';

interface CompositionDiffTableProps {
  sourceEntries: MonthEntry[];
  year: number;
  monthFrom: number;
  monthTo: number;
}

/**
 * §5.1 — tabela różnic miesiąc × rejon (z EXFX − bez EXFX).
 * Ocena składu = kolumny „bez” / tryb bez EXFX; tu widać skalę distorsji.
 */
export const CompositionDiffTable = ({
  sourceEntries,
  year,
  monthFrom,
  monthTo,
}: CompositionDiffTableProps) => {
  const report = useMemo(
    () => buildCompositionDiff(sourceEntries, year, monthFrom, monthTo),
    [sourceEntries, year, monthFrom, monthTo],
  );

  const materialRows = report.rows.filter(
    (row) =>
      (row.R1 &&
        (Math.abs(row.R1.refunds) > 0.5 ||
          Math.abs(row.R1.commission) > 0.5 ||
          row.R1.transfers !== 0)) ||
      (row.R2 &&
        (Math.abs(row.R2.refunds) > 0.5 ||
          Math.abs(row.R2.commission) > 0.5 ||
          row.R2.transfers !== 0)),
  );

  return (
    <Card>
      <CardHeader
        title="Bez EXFX — skład rejonu"
        subtitle="Tabela różnic (z EXFX − bez EXFX): wkład nieruchomości poza składem, miesiąc × rejon"
        icon={<Table2 size={16} />}
        actions={
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="amber">
              Δ zwroty R I {formatCurrency(report.totalRefundsDelta.R1, 0)}
            </Badge>
            <Badge tone="warn">
              Δ zwroty R II {formatCurrency(report.totalRefundsDelta.R2, 0)}
            </Badge>
          </div>
        }
      />
      <div className="px-4 pb-4 sm:px-5">
        <p className="mb-3 text-xs leading-relaxed text-ink-muted">
          Do oceny składu (HAZO/BKTE/… vs BYWT/…) używaj trybu <strong className="text-ink">bez EXFX</strong>.
          Poniżej: ile EXFX dokłada do serii — szczególnie stopa zwrotów R II we wrześniu.
        </p>
        {materialRows.length === 0 ? (
          <p className="text-sm text-ink-muted">W wybranym zakresie brak materialnych kwot EXFX.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead className="bg-surface-muted/80 text-ink-muted">
                <tr>
                  <th className="px-3 py-2 font-medium">Miesiąc</th>
                  <th className="px-3 py-2 font-medium">{REGION_SHORT.R1} Δ zwroty</th>
                  <th className="px-3 py-2 font-medium">{REGION_SHORT.R1} stopa pp</th>
                  <th className="px-3 py-2 font-medium">{REGION_SHORT.R2} Δ zwroty</th>
                  <th className="px-3 py-2 font-medium">{REGION_SHORT.R2} stopa pp</th>
                  <th className="px-3 py-2 font-medium">Δ ZDP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {materialRows.map((row) => {
                  const d1 = row.R1;
                  const d2 = row.R2;
                  return (
                    <tr key={row.month} className="tabular text-ink">
                      <td className="px-3 py-2 font-medium">{row.monthShort}</td>
                      <td className="px-3 py-2">
                        {d1 && Math.abs(d1.refunds) > 0.5
                          ? formatCurrency(d1.refunds, 0)
                          : '—'}
                      </td>
                      <td className="px-3 py-2">
                        {d1 && Math.abs(d1.refundRateDeltaPp) >= 0.05
                          ? formatSignedNumber(d1.refundRateDeltaPp, 1)
                          : '—'}
                      </td>
                      <td className="px-3 py-2">
                        {d2 && Math.abs(d2.refunds) > 0.5
                          ? formatCurrency(d2.refunds, 0)
                          : '—'}
                      </td>
                      <td className="px-3 py-2">
                        {d2 && Math.abs(d2.refundRateDeltaPp) >= 0.05
                          ? formatSignedNumber(d2.refundRateDeltaPp, 1)
                          : '—'}
                      </td>
                      <td className="px-3 py-2 text-ink-muted">
                        {[
                          d1 && d1.transfers !== 0
                            ? `${REGION_SHORT.R1} ${formatInteger(d1.transfers)}`
                            : null,
                          d2 && d2.transfers !== 0
                            ? `${REGION_SHORT.R2} ${formatInteger(d2.transfers)}`
                            : null,
                        ]
                          .filter(Boolean)
                          .join(' · ') || '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-2 text-[11px] text-ink-faint">
          Kolumna „stopa pp” = stopa zwrotów z EXFX minus bez EXFX (punkty procentowe). Pełne KPI
          duelu w trybie bez EXFX na górze ekranu.
        </p>
      </div>
    </Card>
  );
};
