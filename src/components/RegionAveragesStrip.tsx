import { Users } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import {
  EMPLOYEE_PERIOD,
  EMPLOYEE_REGION_LABELS,
  type EmployeeActivityReport,
} from '@/data/employees';
import { REGION_COLORS, REGION_SHORT } from '@/data/seed';
import { formatCurrency, formatInteger, formatNumber, formatPercent } from '@/lib/format';
import { buildRegionAverages } from '@/lib/regionAverages';
import type { AggregateMetrics, RegionId } from '@/types';

interface RegionAveragesStripProps {
  r1: AggregateMetrics;
  r2: AggregateMetrics;
  monthFrom: number;
  monthTo: number;
  year: number;
  activityReports?: EmployeeActivityReport[];
}

/**
 * Średnie rejonowe: czynności kasowe na osobę vs prowizyjne / bezprowizyjne / zwroty.
 * Wpłata do wierzyciela nie wchodzi do koszyka kasowego.
 */
export const RegionAveragesStrip = ({
  r1,
  r2,
  monthFrom,
  monthTo,
  year,
  activityReports,
}: RegionAveragesStripProps) => {
  const averages = buildRegionAverages(r1, r2, activityReports);
  const periodNarrowed = monthFrom > 1 || monthTo < 11;

  return (
    <Card>
      <CardHeader
        title="Średnie rejonowe"
        subtitle="Czynności kasowe na osobę · prowizyjne / bezprowizyjne / zwroty (zł z serii miesięcznych)"
        icon={<Users size={16} />}
        actions={
          <Badge tone="amber" title="Warstwa czynności nie ma dat miesięcznych">
            czynności = zawsze I–XI
          </Badge>
        }
      />
      <div className="space-y-4 px-4 pb-4 sm:px-5">
        <p className="text-[11px] leading-relaxed text-ink-muted" role="note">
          Średnie z czynności: {EMPLOYEE_PERIOD.from}–{EMPLOYEE_PERIOD.to}. Zł z serii
          {periodNarrowed
            ? ` za ${monthFrom}–${monthTo}/${year}`
            : ` za wybrany zakres ${year}`}
          — most warstw, nie synchronizacja miesięczna.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          {(['R1', 'R2'] as const).map((region: RegionId) => {
            const row = averages[region];
            return (
              <div
                key={region}
                className="rounded-2xl border border-line/80 bg-surface-muted/40 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: REGION_COLORS[region] }}
                    />
                    <p className="text-sm font-semibold text-ink">
                      {EMPLOYEE_REGION_LABELS[region]}
                    </p>
                  </div>
                  <p className="text-[11px] tabular text-ink-muted">
                    {row.employees} os. · {formatPercent(row.cashShare, 1)} kasowych
                  </p>
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2.5 text-[11px]">
                  <div>
                    <dt className="text-ink-faint">Kasowe / osobę</dt>
                    <dd className="text-sm font-semibold tabular text-ink">
                      {formatNumber(row.cashPerPerson, 0)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-faint">Czynności / osobę</dt>
                    <dd className="text-sm font-semibold tabular text-ink">
                      {formatNumber(row.activitiesPerPerson, 0)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-faint">Prowizyjne / osobę</dt>
                    <dd className="text-sm font-semibold tabular text-ink">
                      {formatCurrency(row.commissionPerPerson, 0)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-faint">Bezprowizyjne / osobę</dt>
                    <dd className="text-sm font-semibold tabular text-ink">
                      {formatCurrency(row.noCommissionPerPerson, 0)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-faint">Zwroty / osobę</dt>
                    <dd className="text-sm font-semibold tabular text-ink">
                      {formatCurrency(row.refundsPerPerson, 0)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-faint">Stopa zwrotów</dt>
                    <dd className="text-sm font-semibold tabular text-ink">
                      {formatPercent(row.refundRate)}
                    </dd>
                  </div>
                  <div className="col-span-2 border-t border-line/60 pt-2.5">
                    <dt className="text-[10px] font-medium uppercase tracking-wide text-ink-faint">
                      Most warstw (nie KPI) · {REGION_SHORT[region]}
                    </dt>
                    <dd className="mt-0.5 text-[11px] leading-snug text-ink-muted">
                      ≈ {formatCurrency(row.commissionPerCashActivity, 0)} prowizyjne / kasową
                      <span className="text-ink-faint">
                        {' '}
                        · {formatInteger(row.cashTotal)} kasowych · most zł↔sztuki, nie wycena
                        czynności
                      </span>
                    </dd>
                  </div>
                </dl>
              </div>
            );
          })}
        </div>

        <p className="text-xs leading-relaxed text-ink-muted">
          Koszyk kasowy: zajęcia, pobranie w urzędzie, wpłata przez zobowiązanego (oraz po
          wyegzekwowaniu). Wpłata do wierzyciela nie daje kasy — poza koszykiem. Przybliżenie
          „zł / kasową” to wskaźnik mostowy między seriami zł a liczbą czynności — nie KPI do
          rankingu.
        </p>
      </div>
    </Card>
  );
};
