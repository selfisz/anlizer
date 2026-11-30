import { CalendarRange, History } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { MONTH_NAMES, REGION_SHORT } from '@/data/seed';
import { formatCurrency } from '@/lib/format';
import {
  buildYearCoverage,
  buildYoyCommissionPoints,
} from '@/lib/yearCoverage';
import type { MonthEntry } from '@/types';

interface YearCoverageStripProps {
  entries: MonthEntry[];
  year: number;
}

export const YearCoverageStrip = ({ entries, year }: YearCoverageStripProps) => {
  const coverage = buildYearCoverage(entries, year);
  const yoy = buildYoyCommissionPoints(entries, year);

  return (
    <Card>
      <CardHeader
        title={`Pokrycie roku ${year} i YoY`}
        subtitle={coverage.message}
        icon={<CalendarRange size={16} />}
      />
      <div className="space-y-4 px-4 pb-5 pt-2 sm:px-5">
        <div className="grid gap-3 sm:grid-cols-2">
          {coverage.byRegion.map((row) => (
            <div
              key={row.region}
              className="rounded-xl border border-line bg-surface-muted/40 px-3 py-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-ink">{REGION_SHORT[row.region]}</p>
                {row.hasDecember ? (
                  <Badge tone="positive">grudzień OK</Badge>
                ) : (
                  <Badge tone="amber">brak grudnia</Badge>
                )}
                {row.incompleteMonths.length > 0 ? (
                  <Badge tone="neutral">
                    niepełne:{' '}
                    {row.incompleteMonths.map((m) => MONTH_NAMES[m - 1].slice(0, 3)).join(', ')}
                  </Badge>
                ) : null}
              </div>
              <p className="mt-2 text-xs text-ink-muted">
                Miesiące: {row.presentMonths.map((m) => MONTH_NAMES[m - 1].slice(0, 3)).join(', ') || '—'}
              </p>
              {row.missingMonths.length > 0 ? (
                <p className="mt-1 text-xs text-ink-faint">
                  Brakuje: {row.missingMonths.map((m) => MONTH_NAMES[m - 1]).join(', ')}
                </p>
              ) : null}
            </div>
          ))}
        </div>

        {!coverage.hasPriorYear ? (
          <div
            className="flex gap-3 rounded-xl border border-dashed border-line bg-surface-muted/30 px-3 py-4"
            role="status"
          >
            <History size={18} className="mt-0.5 shrink-0 text-ink-faint" />
            <div>
              <p className="text-sm font-medium text-ink">
                Brak danych {coverage.priorYear} — porównanie YoY niedostępne
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                Bez analogicznego okresu {coverage.priorYear} nie rozstrzygniemy sezonowości vs
                zdarzenia jednorazowego (audyt P2.4). Zaimportuj miesiące {coverage.priorYear} w
                zakładce Dane albo zostaw ten placeholder jako świadomy pusty stan.
              </p>
            </div>
          </div>
        ) : yoy.length === 0 ? (
          <p className="text-sm text-ink-muted">Są wpisy prior year, ale brak wspólnych miesięcy.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[32rem] text-left text-xs">
              <thead>
                <tr className="border-b border-line text-ink-faint">
                  <th className="py-2 pr-2 font-medium">Miesiąc</th>
                  <th className="py-2 pr-2 font-medium">R I {year}</th>
                  <th className="py-2 pr-2 font-medium">R I {year - 1}</th>
                  <th className="py-2 pr-2 font-medium">R II {year}</th>
                  <th className="py-2 font-medium">R II {year - 1}</th>
                </tr>
              </thead>
              <tbody>
                {yoy.map((row) => (
                  <tr key={row.month} className="border-b border-line/60">
                    <td className="py-1.5 pr-2 text-ink">{row.label}</td>
                    <td className="py-1.5 pr-2 tabular text-ink">
                      {row.r1Current === null ? '—' : formatCurrency(row.r1Current, 0)}
                    </td>
                    <td className="py-1.5 pr-2 tabular text-ink-muted">
                      {row.r1Prior === null ? '—' : formatCurrency(row.r1Prior, 0)}
                    </td>
                    <td className="py-1.5 pr-2 tabular text-ink">
                      {row.r2Current === null ? '—' : formatCurrency(row.r2Current, 0)}
                    </td>
                    <td className="py-1.5 tabular text-ink-muted">
                      {row.r2Prior === null ? '—' : formatCurrency(row.r2Prior, 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-ink-faint">Prowizyjne — wspólne miesiące obu lat.</p>
          </div>
        )}

        {coverage.decemberStatus === 'missing' ? (
          <p className="rounded-xl border border-line bg-surface-muted/40 px-3 py-2 text-xs text-ink-muted">
            Placeholder grudnia {year}: dodaj wiersze w Dane (formularz miesiąca / CSV). Dopóki
            brakuje grudnia, Q4 i rok są niepełne — nie traktuj YTD jak zamkniętego roku.
          </p>
        ) : null}
      </div>
    </Card>
  );
};
