import { Scale } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { REGION_COLORS, REGION_SHORT } from '@/data/seed';
import { formatCurrency, formatInteger } from '@/lib/format';
import {
  buildKpiPerspectives,
  perspectivesDisagree,
  perspectiveLeaderLabel,
} from '@/lib/kpiPerspectives';
import type { AggregateMetrics } from '@/types';

interface KpiPerspectivesStripProps {
  r1: AggregateMetrics;
  r2: AggregateMetrics;
}

export const KpiPerspectivesStrip = ({ r1, r2 }: KpiPerspectivesStripProps) => {
  const perspectives = buildKpiPerspectives(r1, r2);
  const disagree = perspectivesDisagree(perspectives);

  return (
    <Card>
      <CardHeader
        title="Perspektywy KPI"
        subtitle="Dwa modele: liczba wpłat vs wartość jednostkowa. Jeden ranking RAZEM miesza oba."
        icon={<Scale size={16} />}
        actions={
          disagree ? (
            <Badge tone="amber">liderzy się rozjeżdżają</Badge>
          ) : (
            <Badge tone="positive">ten sam lider</Badge>
          )
        }
      />
      <div className="grid gap-3 px-4 pb-5 pt-2 sm:grid-cols-2 sm:px-5">
        {perspectives.map((p) => {
          const fmt = (v: number) =>
            p.format === 'count' ? formatInteger(v) : formatCurrency(v);
          const max = Math.max(p.r1Value, p.r2Value, 1);
          return (
            <div key={p.id} className="rounded-xl border border-line bg-surface-muted/35 px-3 py-3">
              <p className="text-sm font-semibold text-ink">{p.label}</p>
              <p className="mt-1 text-xs text-ink-muted">{p.hint}</p>
              <p className="mt-3 text-xs uppercase tracking-wide text-ink-faint">{p.metricLabel}</p>
              <div className="mt-2 space-y-2">
                {(
                  [
                    { id: 'R1' as const, value: p.r1Value },
                    { id: 'R2' as const, value: p.r2Value },
                  ] as const
                ).map((row) => (
                  <div key={row.id}>
                    <div className="mb-0.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-ink">{REGION_SHORT[row.id]}</span>
                      <span className="tabular text-ink">{fmt(row.value)}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-surface-muted">
                      <div
                        className="h-full rounded-full transition-[width] duration-500"
                        style={{
                          width: `${(row.value / max) * 100}%`,
                          backgroundColor: REGION_COLORS[row.id],
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-ink-muted">
                Lider perspektywy:{' '}
                <span className="font-semibold text-ink">{perspectiveLeaderLabel(p.leader)}</span>
              </p>
            </div>
          );
        })}
      </div>
      {disagree ? (
        <p className="border-t border-line px-4 py-3 text-xs leading-relaxed text-ink-muted sm:px-5">
          R I i R II wygrywają różne gry: jeden ma więcej przelewów, drugi wyższą średnią. Nie karaj
          rejonu „ilościowego” za niższą średnią ani „wartościowego” za mniejszą liczbę wpłat —
          osobne tory decyzji.
        </p>
      ) : null}
    </Card>
  );
};
