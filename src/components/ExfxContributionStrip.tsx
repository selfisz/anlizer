import { Building2 } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import {
  exfxContributionInPeriod,
  type ExfxPeriodContribution,
} from '@/data/exfx';
import { REGION_COLORS, REGION_LABELS, REGION_SHORT } from '@/data/seed';
import { formatCurrency, formatInteger } from '@/lib/format';
import type { RegionId } from '@/types';

interface ExfxContributionStripProps {
  year: number;
  monthFrom: number;
  monthTo: number;
  /** true = serie bez EXFX — podkreślamy, że wkład jest odjęty. */
  subtracted: boolean;
}

const RegionExfxCard = ({
  region,
  contrib,
  subtracted,
}: {
  region: RegionId;
  contrib: ExfxPeriodContribution;
  subtracted: boolean;
}) => (
  <div className="rounded-2xl border border-line/80 bg-surface-muted/40 p-3.5">
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: REGION_COLORS[region] }} />
        <p className="text-sm font-semibold text-ink">{REGION_LABELS[region]}</p>
      </div>
      <p className="text-sm font-semibold tabular text-ink">
        {formatCurrency(contrib.amountTotal, 0)}
      </p>
    </div>
    <p className="mt-1 text-[11px] tabular text-ink-muted">
      {formatInteger(contrib.transfers)} ZDP EXFX
      {contrib.monthsWithExfx > 0
        ? ` · ${contrib.monthsWithExfx} mies. z wpisem`
        : ' · brak w zakresie'}
    </p>
    <dl className="mt-3 grid grid-cols-3 gap-x-2 gap-y-1.5 text-[11px]">
      <div>
        <dt className="text-ink-faint">Prowizyjne</dt>
        <dd className="font-medium tabular text-ink">{formatCurrency(contrib.commission, 0)}</dd>
      </div>
      <div>
        <dt className="text-ink-faint">Bezprowizyjne</dt>
        <dd className="font-medium tabular text-ink">{formatCurrency(contrib.noCommission, 0)}</dd>
      </div>
      <div>
        <dt className="text-ink-faint">Zwroty</dt>
        <dd className="font-medium tabular text-ink">{formatCurrency(contrib.refunds, 0)}</dd>
      </div>
    </dl>
    {subtracted && contrib.amountTotal > 0 ? (
      <p className="mt-2 text-[11px] text-ink-faint">
        Odjęte od serii {REGION_SHORT[region]} w trybie „bez EXFX”.
      </p>
    ) : null}
  </div>
);

/**
 * Opcjonalny pasek wkładu EXFX w wybrany zakres — pokazuje, ile nieruchomości
 * siedzi w seriach RI/RII (EXFX poza składem rejonu).
 */
export const ExfxContributionStrip = ({
  year,
  monthFrom,
  monthTo,
  subtracted,
}: ExfxContributionStripProps) => {
  const r1 = exfxContributionInPeriod(year, monthFrom, monthTo, 'R1');
  const r2 = exfxContributionInPeriod(year, monthFrom, monthTo, 'R2');
  const hasAny = r1.amountTotal > 0 || r2.amountTotal > 0;

  if (!hasAny) {
    return (
      <Card>
        <div className="card-pad flex items-start gap-3">
          <Building2 size={16} className="mt-0.5 shrink-0 text-ink-faint" />
          <div>
            <p className="text-sm font-medium text-ink">Wkład EXFX</p>
            <p className="mt-1 text-xs text-ink-muted">
              W wybranym zakresie miesięcy brak kwot EXFX w seriach rejonów.
            </p>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader
        title="Wkład EXFX w serie rejonów"
        subtitle={
          subtracted
            ? 'Kwoty poniżej są odjęte od Porównania i Tabeli (tryb bez EXFX)'
            : 'EXFX (nieruchomości) poza składem, ale kwoty w RI/RII — tryb z EXFX'
        }
        icon={<Building2 size={16} />}
      />
      <div className="grid gap-4 px-4 pb-4 sm:px-5 md:grid-cols-2">
        <RegionExfxCard region="R1" contrib={r1} subtracted={subtracted} />
        <RegionExfxCard region="R2" contrib={r2} subtracted={subtracted} />
      </div>
    </Card>
  );
};
