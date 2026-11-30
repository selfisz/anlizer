import { Coins } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { Segmented } from '@/components/ui/Segmented';
import type { EmployeeActivityReport } from '@/data/employees';
import { REGION_SHORT } from '@/data/seed';
import {
  ACTIVITY_VALUE_LIMITATION,
  activityTypeValueStubs,
  personValueStubs,
} from '@/lib/activityValue';
import { formatCurrency, formatInteger } from '@/lib/format';
import type { AggregateMetrics, RegionId } from '@/types';

interface ActivityValueStubProps {
  reports: EmployeeActivityReport[];
  byRegion: Record<RegionId, AggregateMetrics>;
}

type Mode = 'person' | 'type';

export const ActivityValueStub = ({ reports, byRegion }: ActivityValueStubProps) => {
  const [mode, setMode] = useState<Mode>('person');
  const [region, setRegion] = useState<RegionId>('R1');

  const persons = useMemo(() => personValueStubs(reports, byRegion), [reports, byRegion]);
  const types = useMemo(
    () => activityTypeValueStubs(reports, region, byRegion[region]),
    [reports, region, byRegion],
  );

  const rankedPersons = useMemo(
    () =>
      [...persons]
        .filter((p) => p.approxCommissionPln !== null)
        .sort((a, b) => (b.approxCommissionPln ?? 0) - (a.approxCommissionPln ?? 0))
        .slice(0, 8),
    [persons],
  );

  const rankedTypes = useMemo(
    () => types.filter((t) => t.approxCommissionPln !== null).slice(0, 8),
    [types],
  );

  return (
    <Card>
      <CardHeader
        title="Zł ≈ na osobę / typ (stub)"
        subtitle="Most warstwowy — nie atrybucja. Bez joinu księgowego nie ma zł na czynność."
        icon={<Coins size={16} />}
        actions={<Badge tone="amber">limit danych</Badge>}
      />
      <div className="space-y-3 px-4 pb-5 pt-2 sm:px-5">
        <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-ink-muted">
          {ACTIVITY_VALUE_LIMITATION}
        </p>
        <Segmented
          ariaLabel="Tryb stubu zł"
          size="sm"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'person', label: 'Na osobę' },
            { value: 'type', label: 'Na typ (kasowe)' },
          ]}
        />
        {mode === 'type' ? (
          <Segmented
            ariaLabel="Rejon stubu"
            size="sm"
            value={region}
            onChange={setRegion}
            options={[
              { value: 'R1', label: REGION_SHORT.R1 },
              { value: 'R2', label: REGION_SHORT.R2 },
            ]}
          />
        ) : null}

        {mode === 'person' ? (
          rankedPersons.length === 0 ? (
            <p className="text-sm text-ink-muted">Brak danych do mostu (kasowe × prowizyjne rejonu).</p>
          ) : (
            <ul className="divide-y divide-line rounded-xl border border-line">
              {rankedPersons.map((row) => (
                <li key={row.code} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                  <span className="font-mono font-semibold text-ink">
                    {row.code}
                    {row.region ? (
                      <span className="ml-2 font-sans text-xs font-normal text-ink-muted">
                        {REGION_SHORT[row.region]}
                      </span>
                    ) : null}
                  </span>
                  <span className="text-right text-xs text-ink-muted">
                    {formatInteger(row.cashCount)} kas. ·{' '}
                    <span className="font-medium tabular text-ink">
                      ≈ {formatCurrency(row.approxCommissionPln ?? 0, 0)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )
        ) : rankedTypes.length === 0 ? (
          <p className="text-sm text-ink-muted">Brak typów kasowych w rejonie.</p>
        ) : (
          <ul className="divide-y divide-line rounded-xl border border-line">
            {rankedTypes.map((row) => (
              <li key={row.name} className="flex items-start justify-between gap-3 px-3 py-2 text-sm">
                <span className="min-w-0 flex-1 text-xs text-ink">{row.name}</span>
                <span className="shrink-0 text-right text-xs text-ink-muted">
                  {formatInteger(row.count)} ·{' '}
                  <span className="font-medium tabular text-ink">
                    ≈ {formatCurrency(row.approxCommissionPln ?? 0, 0)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-ink-faint">
          Żeby zamienić stub na KPI: potrzebny partial join księgowości (osoba × typ × zł) albo
          rejestr atrybucji.
        </p>
      </div>
    </Card>
  );
};
