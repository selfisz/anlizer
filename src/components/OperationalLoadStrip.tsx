import { useMemo, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { EMPLOYEE_REGION_LABELS, regionKey, type EmployeeActivityReport } from '@/data/employees';
import { REGION_COLORS, REGION_SHORT } from '@/data/seed';
import { buildOperationalLoad } from '@/lib/operationalLoad';
import { formatInteger, formatNumber } from '@/lib/format';
import type { MonthEntry } from '@/types';

interface OperationalLoadStripProps {
  sourceEntries: MonthEntry[];
  activityReports: EmployeeActivityReport[];
  year: number;
  monthFrom: number;
  monthTo: number;
}

/**
 * §5.7 — obciążenie: ZDP/dzień roboczy (kalendarz PL) + kasowe/osobę (snapshot).
 */
export const OperationalLoadStrip = ({
  sourceEntries,
  activityReports,
  year,
  monthFrom,
  monthTo,
}: OperationalLoadStripProps) => {
  const [showMonths, setShowMonths] = useState(false);
  const report = useMemo(
    () => buildOperationalLoad(sourceEntries, activityReports, year, monthFrom, monthTo),
    [sourceEntries, activityReports, year, monthFrom, monthTo],
  );

  return (
    <Card>
      <CardHeader
        title="Obciążenie operacyjne"
        subtitle="ZDP na dzień roboczy (kalendarz PL) + czynności kasowe na osobę — efekt kalendarza vs egzekucja"
        icon={<CalendarClock size={16} />}
        actions={
          <Badge tone="neutral">{formatInteger(report.workingDaysInPeriod)} dni roboczych</Badge>
        }
      />
      <div className="space-y-4 px-4 pb-4 sm:px-5">
        <div className="grid gap-3 sm:grid-cols-2">
          {(['R1', 'R2'] as const).map((region) => {
            const agg = report.byRegion[region];
            return (
              <div
                key={region}
                className="rounded-2xl border border-line/80 bg-surface-muted/40 p-3.5"
              >
                <div className="mb-2 flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: REGION_COLORS[region] }}
                  />
                  <p className="text-sm font-semibold text-ink">{REGION_SHORT[region]}</p>
                </div>
                <dl className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <dt className="text-ink-faint">ZDP / dzień rob.</dt>
                    <dd className="tabular mt-0.5 text-sm font-semibold text-ink">
                      {formatNumber(agg.transfersPerWorkingDay, 1)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-faint">Śr. mies. ZDP/dzień</dt>
                    <dd className="tabular mt-0.5 text-sm font-semibold text-ink">
                      {formatNumber(agg.avgTransfersPerWorkingDay, 1)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-faint">Kasowe / osobę</dt>
                    <dd className="tabular mt-0.5 text-sm font-semibold text-ink">
                      {formatInteger(agg.cashPerEmployee)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-faint">Osoby · kasowe</dt>
                    <dd className="tabular mt-0.5 text-sm font-semibold text-ink">
                      {formatInteger(agg.employees)} · {formatInteger(agg.cashActivities)}
                    </dd>
                  </div>
                </dl>
              </div>
            );
          })}
        </div>

        <div>
          <p className="mb-2 text-xs font-medium text-ink-muted">Kasowe na osobę (I–XI, skład)</p>
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {report.persons.map((p) => (
              <li
                key={p.code}
                className="flex items-center justify-between rounded-lg border border-line/60 px-3 py-2 text-xs"
              >
                <span className="flex items-center gap-2 font-semibold text-ink">
                  {p.region ? (
                    <span
                      className="inline-block h-2 w-2 rounded-full"
                      style={{ backgroundColor: REGION_COLORS[p.region] }}
                      title={EMPLOYEE_REGION_LABELS[regionKey(p.region)]}
                    />
                  ) : null}
                  {p.code}
                </span>
                <span className="tabular text-ink-muted">{formatInteger(p.cash)}</span>
              </li>
            ))}
          </ul>
        </div>

        <button
          type="button"
          className="text-xs font-medium text-brand-600 dark:text-brand-300"
          onClick={() => setShowMonths((v) => !v)}
        >
          {showMonths ? 'Ukryj miesiące' : 'Pokaż ZDP/dzień po miesiącach'}
        </button>
        {showMonths ? (
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full min-w-[480px] border-collapse text-left text-xs">
              <thead className="bg-surface-muted/80 text-ink-muted">
                <tr>
                  <th className="px-3 py-2 font-medium">Miesiąc</th>
                  <th className="px-3 py-2 font-medium">Rejon</th>
                  <th className="px-3 py-2 font-medium">Dni rob.</th>
                  <th className="px-3 py-2 font-medium">ZDP</th>
                  <th className="px-3 py-2 font-medium">ZDP/dzień</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {report.months.map((m) => (
                  <tr key={`${m.region}-${m.month}`} className="tabular text-ink">
                    <td className="px-3 py-2">
                      {m.monthShort}
                      {m.incomplete ? (
                        <Badge tone="amber" className="ml-1">
                          niepełny
                        </Badge>
                      ) : null}
                    </td>
                    <td className="px-3 py-2">{REGION_SHORT[m.region]}</td>
                    <td className="px-3 py-2">{formatInteger(m.workingDays)}</td>
                    <td className="px-3 py-2">{formatInteger(m.transfers)}</td>
                    <td className="px-3 py-2">{formatNumber(m.transfersPerWorkingDay, 1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        <ul className="space-y-1 text-[11px] leading-relaxed text-ink-faint">
          {report.limitations.map((line) => (
            <li key={line}>· {line}</li>
          ))}
        </ul>
      </div>
    </Card>
  );
};
