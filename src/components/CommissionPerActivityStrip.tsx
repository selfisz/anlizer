import { CircleDollarSign } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import {
  EMPLOYEE_PERIOD,
  EMPLOYEE_REGION_LABELS,
  ZERO_DEPT_AMOUNT_NOTE,
  type EmployeeActivityReport,
} from '@/data/employees';
import { REGION_COLORS, REGION_SHORT } from '@/data/seed';
import {
  buildCommissionPerActivity,
  type CommissionPerActivityRow,
} from '@/lib/commissionPerActivity';
import { formatCurrency, formatInteger } from '@/lib/format';
import type { AggregateMetrics, RegionId } from '@/types';

interface CommissionPerActivityStripProps {
  r1: AggregateMetrics;
  r2: AggregateMetrics;
  monthFrom: number;
  monthTo: number;
  year: number;
  activityReports?: EmployeeActivityReport[];
}

const RegionPanel = ({
  row,
  peer,
}: {
  row: CommissionPerActivityRow;
  peer: CommissionPerActivityRow;
}) => {
  const region = row.region;
  const betterPerActivity = row.plnPerActivity >= peer.plnPerActivity;
  const betterPerZajecie = row.plnPerZajecie >= peer.plnPerZajecie;

  return (
    <div
      className="rounded-2xl border-2 border-line bg-surface p-4 sm:p-5"
      style={{ borderColor: `${REGION_COLORS[region]}55` }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="h-3 w-3 rounded-full"
            style={{ backgroundColor: REGION_COLORS[region] }}
            aria-hidden
          />
          <h3 className="text-base font-semibold text-ink">
            {EMPLOYEE_REGION_LABELS[region]}
          </h3>
        </div>
        <p className="text-[11px] tabular text-ink-muted">
          {row.employees} os. · {formatInteger(row.activityTotal)} czynności
        </p>
      </div>

      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-brand-500/8 px-3.5 py-3 dark:bg-brand-500/15">
          <dt className="text-[11px] font-medium uppercase tracking-wide text-ink-faint">
            Średnia zł / czynność
          </dt>
          <dd className="mt-1 flex items-baseline gap-2">
            <span className="tabular text-2xl font-semibold tracking-tight text-ink sm:text-[1.65rem]">
              {formatCurrency(row.plnPerActivity, 0)}
            </span>
            {betterPerActivity ? (
              <Badge tone="brand" title="Wyższa średnia na czynność w tym rejonie">
                wyżej
              </Badge>
            ) : null}
          </dd>
          <p className="mt-1 text-[11px] leading-snug text-ink-muted">
            prowizyjne ÷ wszystkie czynności ({formatInteger(row.activityTotal)})
          </p>
        </div>

        <div className="rounded-xl bg-surface-muted/80 px-3.5 py-3">
          <dt className="text-[11px] font-medium uppercase tracking-wide text-ink-faint">
            Średnia zł / zajęcie
          </dt>
          <dd className="mt-1 flex items-baseline gap-2">
            <span className="tabular text-2xl font-semibold tracking-tight text-ink sm:text-[1.65rem]">
              {formatCurrency(row.plnPerZajecie, 0)}
            </span>
            {betterPerZajecie ? (
              <Badge tone="amber" title="Wyższa średnia na zajęcie w tym rejonie">
                wyżej
              </Badge>
            ) : null}
          </dd>
          <p className="mt-1 text-[11px] leading-snug text-ink-muted">
            prowizyjne ÷ tylko zajęcia ({formatInteger(row.zajeciaTotal)})
          </p>
        </div>
      </dl>

      <dl className="mt-3 grid grid-cols-3 gap-2 text-[11px]">
        <div className="rounded-lg border border-line/70 px-2.5 py-2">
          <dt className="text-ink-faint">Prowizyjne</dt>
          <dd className="mt-0.5 font-semibold tabular text-ink">
            {formatCurrency(row.commission, 0)}
          </dd>
        </div>
        <div className="rounded-lg border border-line/70 px-2.5 py-2">
          <dt className="text-ink-faint">RAZEM</dt>
          <dd className="mt-0.5 font-semibold tabular text-ink">
            {formatCurrency(row.totalPayments, 0)}
          </dd>
        </div>
        <div className="rounded-lg border border-line/70 px-2.5 py-2">
          <dt className="text-ink-faint">≈ zł / kasową</dt>
          <dd className="mt-0.5 font-semibold tabular text-ink">
            {formatCurrency(row.plnPerCash, 0)}
          </dd>
        </div>
      </dl>

      <div className="mt-4 border-t border-line/70 pt-3">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
          Czynności bez wpływu na kasę
        </p>
        <p className="mt-0.5 text-[11px] text-ink-muted">
          {formatInteger(row.nonCashTotal)} szt. rozcieńczają średnią na czynność ·{' '}
          {REGION_SHORT[region]}
        </p>
        {row.nonCashTop.length === 0 ? (
          <p className="mt-2 text-xs text-ink-muted">Brak czynności poza koszykiem kasowym.</p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {row.nonCashTop.map((item) => (
              <li
                key={item.name}
                className="flex items-start justify-between gap-3 text-xs"
              >
                <span className="min-w-0 flex-1 leading-snug text-ink">
                  {item.name}
                  {item.note ? (
                    <span
                      className="ml-1.5 text-[10px] font-medium text-amber-700 dark:text-amber-400"
                      title={
                        item.zeroDeptAmount
                          ? 'Poza systemem, niepełne kwoty — tylko sztuka; zero wpływu na prowizyjne, RAZEM i bezprowizyjne'
                          : 'Rozcieńcza średnią zł / czynność'
                      }
                    >
                      {' '}
                      · {item.note}
                    </span>
                  ) : null}
                </span>
                <span className="shrink-0 font-medium tabular text-ink">
                  {formatInteger(item.count)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

/**
 * Wyraźna belka: średnia prowizyjna na czynność / zajęcie.
 * Most warstwowy zł↔sztuki — nie wycena pojedynczej czynności.
 */
export const CommissionPerActivityStrip = ({
  r1,
  r2,
  monthFrom,
  monthTo,
  year,
  activityReports,
}: CommissionPerActivityStripProps) => {
  const rows = buildCommissionPerActivity(r1, r2, activityReports);
  const periodNarrowed = monthFrom > 1 || monthTo < 11;

  return (
    <Card className="ring-2 ring-brand-500/30 ring-offset-2 ring-offset-surface">
      <CardHeader
        title="Średnia prowizyjna na czynność"
        subtitle="Prowizyjne rejonu ÷ liczby czynności — most warstwowy, nie wycena sztuki"
        icon={<CircleDollarSign size={16} />}
        actions={
          <Badge tone="brand" title="Główny wskaźnik mostowy zł / czynność">
            belka ≈ zł
          </Badge>
        }
      />
      <div className="space-y-4 px-4 pb-4 sm:px-5">
        <p className="text-[11px] leading-relaxed text-ink-muted" role="note">
          Czynności: {EMPLOYEE_PERIOD.from}–{EMPLOYEE_PERIOD.to} (pełny seed). Prowizyjne
          {periodNarrowed
            ? ` za zakres Porównania ${monthFrom}–${monthTo}/${year}`
            : ` za wybrany zakres ${year}`}
          . Ustalenia majątku obniżają średnią na czynność. Wpłaty wierzycielowi po/przed
          wszczęciem: poza systemem, niepełne kwoty — tylko sztuka, zero zł rejonowych
          (prowizyjne / RAZEM / bezprowizyjne).
        </p>

        <div className="grid gap-4 lg:grid-cols-2">
          {(['R1', 'R2'] as const).map((region: RegionId) => (
            <RegionPanel
              key={region}
              row={rows[region]}
              peer={rows[region === 'R1' ? 'R2' : 'R1']}
            />
          ))}
        </div>

        <p className="text-xs leading-relaxed text-ink-muted">
          Wyższa średnia na zajęcie niż na czynność = w rejonie dużo pracy bez wpływu na kasę.
          Koszyk kasowy (≈ zł / kasową) = zajęcia + pobranie + wpłaty zobowiązanego (nie do
          wierzyciela). Wpłaty wierzycielowi = {ZERO_DEPT_AMOUNT_NOTE} — nie tylko „bez
          prowizji”, lecz zero zł rejonowych (prowizyjne / RAZEM / bezprowizyjne).
        </p>
      </div>
    </Card>
  );
};
