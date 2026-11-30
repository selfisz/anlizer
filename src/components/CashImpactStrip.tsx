import { Coins } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import {
  EMPLOYEE_PERIOD,
  EMPLOYEE_REGION_LABELS,
  regionCashSummaries,
  type EmployeeActivityReport,
} from '@/data/employees';
import { REGION_COLORS, REGION_SHORT } from '@/data/seed';
import { formatCurrency, formatInteger, formatPercent } from '@/lib/format';
import type { AggregateMetrics } from '@/types';

interface CashImpactStripProps {
  r1: AggregateMetrics;
  r2: AggregateMetrics;
  /** Zakres Porównania — czynności i tak zawsze I–XI (brak dat miesięcznych). */
  monthFrom: number;
  monthTo: number;
  year: number;
  activityReports?: EmployeeActivityReport[];
}

const DualBar = ({ cashShare, color }: { cashShare: number; color: string }) => {
  const cash = Math.min(100, Math.max(0, cashShare));
  return (
    <div className="flex h-2 w-full overflow-hidden rounded-full bg-surface-muted">
      <div
        className="h-full transition-[width] duration-700 ease-out"
        style={{ width: `${cash}%`, backgroundColor: color }}
      />
      <div className="h-full flex-1 bg-slate-300/70 dark:bg-slate-600/50" />
    </div>
  );
};

/**
 * Krótki blok na Porównaniu: udział koszyka kasowego w czynnościach
 * zestawiony z prowizyjnymi / bezprowizyjnymi / stopą zwrotów z serii finansowych.
 * Nie przypisuje zł do pojedynczych czynności.
 */
export const CashImpactStrip = ({
  r1,
  r2,
  monthFrom,
  monthTo,
  year,
  activityReports,
}: CashImpactStripProps) => {
  const summaries = regionCashSummaries(activityReports).filter((s) => s.key === 'R1' || s.key === 'R2');
  const byKey = {
    R1: summaries.find((s) => s.key === 'R1')!,
    R2: summaries.find((s) => s.key === 'R2')!,
  };
  const finance = { R1: r1, R2: r2 } as const;
  const cashLeader = byKey.R1.cashShare >= byKey.R2.cashShare ? 'R1' : 'R2';
  const commissionLeader = r1.commission >= r2.commission ? 'R1' : 'R2';
  const aligned = cashLeader === commissionLeader;
  const periodNarrowed = monthFrom > 1 || monthTo < 11;

  return (
    <Card>
      <CardHeader
        title="Czynności kasowe a wynik finansowy"
        subtitle="Udział koszyka kasowego (liczby) vs prowizyjne / zwroty z serii rejonów (zł)"
        icon={<Coins size={16} />}
        actions={
          <Badge tone="amber" title="Warstwa czynności nie ma dat miesięcznych">
            czynności = zawsze I–XI
          </Badge>
        }
      />
      <div className="space-y-4 px-4 pb-4 sm:px-5">
        <p className="text-[11px] leading-relaxed text-ink-muted" role="note">
          Koszyk kasowy: {EMPLOYEE_PERIOD.from}–{EMPLOYEE_PERIOD.to} (pełny seed). Serie zł
          {periodNarrowed
            ? ` słuchają zakresu Porównania (${monthFrom}–${monthTo}/${year})`
            : ` = wybrany zakres ${year}`}
          . Warstwy nie są zsynchronizowane miesiąc↔miesiąc — to jawna luka modelu, nie błąd filtra.
          Wpłaty wierzycielowi po/przed wszczęciem nie wchodzą do koszyka: poza systemem, 0 zł
          rejonowych.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          {(['R1', 'R2'] as const).map((region) => {
            const cash = byKey[region];
            const fin = finance[region];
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
                  <p className="text-sm font-semibold tabular text-ink">
                    {formatPercent(cash.cashShare, 1)}
                  </p>
                </div>
                <p className="mt-1 text-[11px] tabular text-ink-muted">
                  {formatInteger(cash.cash)} kasowych z {formatInteger(cash.total)} czynności
                </p>
                <div className="mt-2.5">
                  <DualBar cashShare={cash.cashShare} color={REGION_COLORS[region]} />
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
                  <div>
                    <dt className="text-ink-faint">Prowizyjne</dt>
                    <dd className="font-medium tabular text-ink">
                      {formatCurrency(fin.commission, 0)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-faint">Bezprowizyjne</dt>
                    <dd className="font-medium tabular text-ink">
                      {formatCurrency(fin.noCommission, 0)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-faint">Zwroty</dt>
                    <dd className="font-medium tabular text-ink">
                      {formatCurrency(fin.refunds, 0)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-faint">Stopa zwrotów</dt>
                    <dd className="font-medium tabular text-ink">
                      {formatPercent(fin.refundRate)}
                    </dd>
                  </div>
                </dl>
              </div>
            );
          })}
        </div>

        <p className="text-xs leading-relaxed text-ink-muted">
          {aligned ? (
            <>
              Wyższy udział koszyka kasowego ({REGION_SHORT[cashLeader]}) idzie w parze z wyższymi
              prowizyjnymi — kierunek zgodny, choć to nie dowód przyczynowości (brak zł na
              czynność).
            </>
          ) : (
            <>
              Udział koszyka kasowego wyższy w {REGION_SHORT[cashLeader]}, a prowizyjne wyższe w{' '}
              {REGION_SHORT[commissionLeader]} — struktura pracy i wynik finansowy rozchodzą się.
              Liczba czynności kasowych nie zastępuje kwot z serii miesięcznych.
            </>
          )}
        </p>
      </div>
    </Card>
  );
};
