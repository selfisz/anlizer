import { useMemo } from 'react';
import { SplitSquareVertical } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { REGION_SHORT } from '@/data/seed';
import { formatInteger } from '@/lib/format';
import { knownExfxZdpSplit } from '@/lib/zdpSplit';
import type { AggregateMetrics, RegionId } from '@/types';

interface ZdpSplitStripProps {
  year: number;
  monthFrom: number;
  monthTo: number;
  r1: AggregateMetrics;
  r2: AggregateMetrics;
  /** true = aktualny widok zawiera EXFX w seriach. */
  includeExfx: boolean;
}

/**
 * P1.4 — rozbicie ZDP wpłaty vs zwroty (best-effort).
 * Pewne tylko dla linii EXFX; skład rejonu bez rozbicia liniowego → flaga niepewności.
 */
export const ZdpSplitStrip = ({
  year,
  monthFrom,
  monthTo,
  r1,
  r2,
  includeExfx,
}: ZdpSplitStripProps) => {
  const splitAll = useMemo(
    () => knownExfxZdpSplit(year, monthFrom, monthTo, 'ALL'),
    [year, monthFrom, monthTo],
  );
  const splitR1 = useMemo(
    () => knownExfxZdpSplit(year, monthFrom, monthTo, 'R1'),
    [year, monthFrom, monthTo],
  );
  const splitR2 = useMemo(
    () => knownExfxZdpSplit(year, monthFrom, monthTo, 'R2'),
    [year, monthFrom, monthTo],
  );

  const finance = { R1: r1, R2: r2 } as const;
  const splits = { R1: splitR1, R2: splitR2 } as const;

  return (
    <Card>
      <CardHeader
        title="ZDP: wpłaty vs zwroty"
        subtitle="Rozbicie linii — pewne tylko dla EXFX; pozostały ZDP bez rejestru liniowego"
        icon={<SplitSquareVertical size={16} />}
        actions={<Badge tone="warn">niepewność</Badge>}
      />
      <div className="space-y-4 px-4 pb-4 sm:px-5">
        <div className="grid gap-4 md:grid-cols-2">
          {(['R1', 'R2'] as const).map((region: RegionId) => {
            const fin = finance[region];
            const known = splits[region];
            const knownLines = known.totalExfxLines;
            const unknown =
              includeExfx
                ? Math.max(0, fin.transfers - knownLines)
                : fin.transfers;
            return (
              <div
                key={region}
                className="rounded-2xl border border-line/80 bg-surface-muted/40 p-3.5"
              >
                <p className="text-sm font-semibold text-ink">{REGION_SHORT[region]}</p>
                <dl className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
                  <div>
                    <dt className="text-ink-faint">ZDP w widoku</dt>
                    <dd className="font-semibold tabular text-ink">
                      {formatInteger(fin.transfers)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-faint">bez rozbicia</dt>
                    <dd className="font-semibold tabular text-amber-700 dark:text-amber-300">
                      {formatInteger(unknown)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-faint">EXFX tylko zwrot</dt>
                    <dd className="font-medium tabular text-ink">
                      {formatInteger(known.refundOnly)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-faint">EXFX tylko wpłata</dt>
                    <dd className="font-medium tabular text-ink">
                      {formatInteger(known.paymentOnly)}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-ink-faint">EXFX mieszane (wpłata+zwrot)</dt>
                    <dd className="font-medium tabular text-ink">
                      {formatInteger(known.mixed)}
                    </dd>
                  </div>
                </dl>
              </div>
            );
          })}
        </div>

        <p className="text-xs leading-relaxed text-ink-muted">
          W zakresie: EXFX {formatInteger(splitAll.refundOnly)} linii czysto zwrotowych,{' '}
          {formatInteger(splitAll.paymentOnly)} wpłatowych, {formatInteger(splitAll.mixed)}{' '}
          mieszanych. Skład rejonu nie ma rejestru „ZDP zwrotu” vs „ZDP wpłaty” —{' '}
          <span className="font-medium text-ink">
            śr. przelew i zwroty/przelew liczone są na całym ZDP (flaga niepewności)
          </span>
          . {includeExfx ? null : 'W trybie bez EXFX linie EXFX są już odjęte od serii.'}
        </p>
      </div>
    </Card>
  );
};
