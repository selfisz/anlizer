import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { ClipboardList, Coins } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { Segmented } from '@/components/ui/Segmented';
import {
  EMPLOYEE_PERIOD,
  EMPLOYEE_REGION_LABELS,
  EMPLOYEE_REPORTS,
  activityImpactBadge,
  isWplataWierzycielowi,
  isZajecieActivity,
  regionActivityRollups,
  regionKey,
  regionTopActivities,
  withZajeciaOnlyView,
  type EmployeeActivityReport,
  type RegionActivityRollup,
} from '@/data/employees';
import { REGION_COLORS, REGION_SHORT } from '@/data/seed';
import { formatInteger, formatPercent, formatSignedPercent } from '@/lib/format';

type OutMode = 'hide' | 'show';
/** Pełny zakres vs filtr widoku po nazwie „zajęcie” (bez mutacji danych źródłowych). */
type ScopeMode = 'all' | 'zajecia';
type TopMode = 'all' | 'cash' | 'zajecia';

interface RegionActivitiesCompareProps {
  /** Domyślnie pełny zestaw pracowników (nie zależy od filtra listy osób). */
  reports?: EmployeeActivityReport[];
}

interface CompareMetric {
  key: string;
  label: string;
  hint: string;
  r1: number;
  r2: number;
  format: (value: number) => string;
  lowerIsBetter?: boolean;
}

const OUT_COLOR = '#64748b';

const deltaPct = (a: number, b: number): number | null => {
  if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) return null;
  return ((a - b) / Math.abs(b)) * 100;
};

const DualShareBar = ({ cashShare, cashColor }: { cashShare: number; cashColor: string }) => {
  const cash = Math.min(100, Math.max(0, cashShare));
  const other = Math.max(0, 100 - cash);
  return (
    <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
      <div
        className="h-full transition-[width] duration-500 ease-out"
        style={{ width: `${cash}%`, backgroundColor: cashColor }}
      />
      <div
        className="h-full transition-[width] duration-500 ease-out"
        style={{ width: `${other}%`, backgroundColor: '#94a3b8' }}
      />
    </div>
  );
};

const ShareBar = ({ share, color }: { share: number; color: string }) => (
  <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
    <div
      className="h-full rounded-full transition-[width] duration-500 ease-out"
      style={{ width: `${Math.min(100, Math.max(0, share))}%`, backgroundColor: color }}
    />
  </div>
);

const RegionHero = ({
  rollup,
  totalLeader,
  cashLeader,
  zajeciaOnly,
}: {
  rollup: RegionActivityRollup;
  totalLeader: 'R1' | 'R2';
  cashLeader: 'R1' | 'R2';
  zajeciaOnly: boolean;
}) => {
  const region = rollup.key as 'R1' | 'R2';
  const color = REGION_COLORS[region];
  const isTotalLead = totalLeader === region;
  const isCashLead = cashLeader === region;

  return (
    <div className="relative p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-faint">
            {REGION_SHORT[region]}
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-ink sm:text-[1.75rem]">
            {EMPLOYEE_REGION_LABELS[region]}
          </h2>
        </div>
        <span
          className="h-3 w-3 rounded-full ring-4 ring-surface"
          style={{ background: color }}
          aria-hidden
        />
      </div>

      <p className="tabular mt-5 text-[1.85rem] font-semibold leading-none tracking-tight text-ink sm:text-[2.15rem]">
        {formatInteger(rollup.total)}
      </p>
      <p className="mt-2 text-sm text-ink-muted">
        {zajeciaOnly
          ? `${rollup.employees} os. · zajęcia (nazwa) · kasowe wśród nich ${formatInteger(rollup.cash)}`
          : `${rollup.employees} os. · kasowe ${formatInteger(rollup.cash)} · zajęcia ${formatInteger(rollup.zajecia)}`}
      </p>

      <div className="mt-4 space-y-3">
        <div>
          <div className="mb-1 flex items-baseline justify-between gap-2">
            <span className="text-[11px] text-ink-muted">
              {zajeciaOnly ? 'Kasowe wśród zajęć' : 'Koszyk kasowy'}
            </span>
            <span className="text-sm font-semibold tabular text-ink">
              {formatPercent(rollup.cashShare, 1)}
            </span>
          </div>
          <DualShareBar cashShare={rollup.cashShare} cashColor={color} />
        </div>
        {zajeciaOnly ? null : (
          <div>
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <span className="text-[11px] text-ink-muted">Tylko zajęcia</span>
              <span className="text-sm font-semibold tabular text-ink">
                {formatPercent(rollup.zajeciaShare, 1)}
              </span>
            </div>
            <DualShareBar cashShare={rollup.zajeciaShare} cashColor={color} />
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <span className="chip border border-line bg-surface-muted text-ink-muted">
          {formatInteger(Math.round(rollup.totalPerPerson))} / os.
        </span>
        <span className="chip border border-line bg-surface-muted text-ink-muted">
          kasowe {formatInteger(Math.round(rollup.cashPerPerson))} / os.
        </span>
        {zajeciaOnly ? null : (
          <span className="chip border border-line bg-surface-muted text-ink-muted">
            zajęcia {formatInteger(Math.round(rollup.zajeciaPerPerson))} / os.
          </span>
        )}
        {isTotalLead ? (
          <span className="chip border border-transparent text-white" style={{ background: color }}>
            {zajeciaOnly ? 'więcej zajęć' : 'więcej czynności'}
          </span>
        ) : null}
        {isCashLead ? (
          <span className="chip border border-transparent text-white" style={{ background: color }}>
            wyższy udział kasowy
          </span>
        ) : null}
      </div>
    </div>
  );
};

export const RegionActivitiesCompare = ({
  reports = EMPLOYEE_REPORTS,
}: RegionActivitiesCompareProps) => {
  const [outMode, setOutMode] = useState<OutMode>('hide');
  const [scopeMode, setScopeMode] = useState<ScopeMode>('all');
  const [topMode, setTopMode] = useState<TopMode>('cash');

  const zajeciaOnly = scopeMode === 'zajecia';
  const viewReports = useMemo(
    () => (zajeciaOnly ? withZajeciaOnlyView(reports) : reports),
    [reports, zajeciaOnly],
  );

  const rollups = regionActivityRollups(viewReports);
  const r1 = rollups.find((r) => r.key === 'R1')!;
  const r2 = rollups.find((r) => r.key === 'R2')!;
  const out = rollups.find((r) => r.key === 'OUT')!;

  const totalLeader: 'R1' | 'R2' = r1.total >= r2.total ? 'R1' : 'R2';
  const cashLeader: 'R1' | 'R2' = r1.cashShare >= r2.cashShare ? 'R1' : 'R2';
  const totalGap = deltaPct(Math.max(r1.total, r2.total), Math.min(r1.total, r2.total));

  const metrics: CompareMetric[] = [
    {
      key: 'total',
      label: zajeciaOnly ? 'Razem zajęcia' : 'Razem czynności',
      hint: zajeciaOnly
        ? 'suma nazw z „zajęcie” w rejonie'
        : 'suma raportów pracowników rejonu',
      r1: r1.total,
      r2: r2.total,
      format: formatInteger,
    },
    {
      key: 'cash',
      label: zajeciaOnly ? 'Kasowe wśród zajęć' : 'Koszyk kasowy',
      hint: zajeciaOnly
        ? 'zajęcia z wpływem na prowizyjne'
        : 'liczba czynności z wpływem na prowizyjne',
      r1: r1.cash,
      r2: r2.cash,
      format: formatInteger,
    },
    {
      key: 'cashShare',
      label: zajeciaOnly ? 'Udział kasowych wśród zajęć' : 'Udział koszyka kasowego',
      hint: 'kasowe / razem',
      r1: r1.cashShare,
      r2: r2.cashShare,
      format: (v) => formatPercent(v, 1),
    },
    ...(zajeciaOnly
      ? []
      : ([
          {
            key: 'zajecia',
            label: 'Tylko zajęcia',
            hint: 'nazwa zawiera „zajęcie”',
            r1: r1.zajecia,
            r2: r2.zajecia,
            format: formatInteger,
          },
          {
            key: 'zajeciaShare',
            label: 'Udział zajęć',
            hint: 'zajęcia / razem',
            r1: r1.zajeciaShare,
            r2: r2.zajeciaShare,
            format: (v: number) => formatPercent(v, 1),
          },
        ] as CompareMetric[])),
    {
      key: 'perPerson',
      label: zajeciaOnly ? 'Zajęcia / osobę' : 'Czynności / osobę',
      hint: 'średnia w rejonie',
      r1: r1.totalPerPerson,
      r2: r2.totalPerPerson,
      format: (v) => formatInteger(Math.round(v)),
    },
    {
      key: 'cashPerPerson',
      label: 'Kasowe / osobę',
      hint: zajeciaOnly ? 'kasowe wśród zajęć ÷ osoby' : 'koszyk kasowy ÷ osoby',
      r1: r1.cashPerPerson,
      r2: r2.cashPerPerson,
      format: (v) => formatInteger(Math.round(v)),
    },
    ...(zajeciaOnly
      ? []
      : ([
          {
            key: 'zajeciaPerPerson',
            label: 'Zajęcia / osobę',
            hint: 'zajęcia ÷ osoby',
            r1: r1.zajeciaPerPerson,
            r2: r2.zajeciaPerPerson,
            format: (v: number) => formatInteger(Math.round(v)),
          },
        ] as CompareMetric[])),
  ];

  const peopleByRegion = (key: 'R1' | 'R2' | 'OUT') =>
    viewReports.filter((emp) => regionKey(emp.region) === key);

  const effectiveTopMode: TopMode = zajeciaOnly ? 'zajecia' : topMode;

  const topOpts =
    effectiveTopMode === 'zajecia'
      ? { zajeciaOnly: true as const, limit: 8 }
      : effectiveTopMode === 'cash'
        ? { cashOnly: true as const, limit: 8 }
        : { limit: 8 };

  const topGroups = (
    [
      { key: 'R1' as const, label: EMPLOYEE_REGION_LABELS.R1, people: peopleByRegion('R1') },
      { key: 'R2' as const, label: EMPLOYEE_REGION_LABELS.R2, people: peopleByRegion('R2') },
      ...(outMode === 'show'
        ? [{ key: 'OUT' as const, label: EMPLOYEE_REGION_LABELS.OUT, people: peopleByRegion('OUT') }]
        : []),
    ] as const
  ).map((group) => ({
    ...group,
    rows: regionTopActivities(group.people, topOpts),
  }));

  return (
    <div className="space-y-5">
      <Card>
        <div className="card-pad space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-ink">Rejon I vs Rejon II</h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                Agregaty czynności {EMPLOYEE_PERIOD.from}–{EMPLOYEE_PERIOD.to} · bez kwot zł
                {zajeciaOnly ? ' · filtr tylko zajęcia' : ''}
              </p>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:min-w-[14rem]">
              <Segmented
                ariaLabel="Widoczność poza rejonami"
                size="sm"
                className="w-full sm:w-auto sm:min-w-[11rem]"
                options={[
                  { value: 'hide', label: 'bez poza', hint: 'Tylko Rejon I i Rejon II' },
                  {
                    value: 'show',
                    label: 'z poza',
                    hint: 'Pokaż też Poza rejonami (FUGK, EXFX, EWTZ)',
                  },
                ]}
                value={outMode}
                onChange={setOutMode}
              />
              <Segmented
                ariaLabel="Zakres agregatów — pełny lub tylko zajęcia"
                size="sm"
                className="w-full sm:w-auto sm:min-w-[14rem]"
                options={[
                  {
                    value: 'all',
                    label: 'pełny zakres',
                    hint: 'Wszystkie typy czynności (w tym ustalenia majątku)',
                  },
                  {
                    value: 'zajecia',
                    label: 'tylko zajęcia',
                    hint: 'Nazwa zawiera „zajęcie” — bez ustaleń i wpłat',
                  },
                ]}
                value={scopeMode}
                onChange={(next) => {
                  setScopeMode(next);
                  if (next === 'zajecia') setTopMode('zajecia');
                }}
              />
            </div>
          </div>
          <p className="text-[11px] leading-relaxed text-ink-faint">
            {zajeciaOnly
              ? 'Filtr widoku: nazwa z „zajęcie”. Ustalenia majątku zostają w danych (wyszukiwanie majątku) — nie wchodzą do tych agregatów.'
              : 'Kasowe = zajęcia + pobranie + wpłata zobowiązanego + wpłata po wyegzekwowaniu. Wpłaty wierzycielowi po/przed = 0 zł rejonowych (poza sys.). „Tylko zajęcia” = nazwa z „zajęcie”.'}
            {totalGap !== null
              ? ` Przewaga sumy: ${REGION_SHORT[totalLeader]} o ${formatSignedPercent(totalGap).replace('+', '')}.`
              : ''}
          </p>
        </div>
      </Card>

      <div className="relative overflow-hidden rounded-[1.75rem] border border-line bg-surface shadow-card dark:shadow-card-dark">
        <div
          className="pointer-events-none absolute inset-0 opacity-90"
          style={{
            background:
              'radial-gradient(42rem 22rem at 0% 0%, rgb(13 148 136 / 0.12), transparent 55%), radial-gradient(36rem 20rem at 100% 0%, rgb(194 120 58 / 0.14), transparent 50%)',
          }}
        />
        <div className="relative grid gap-0 md:grid-cols-[1fr_auto_1fr]">
          <RegionHero
            rollup={r1}
            totalLeader={totalLeader}
            cashLeader={cashLeader}
            zajeciaOnly={zajeciaOnly}
          />
          <div className="pointer-events-none absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 md:block">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-surface/95 text-[11px] font-bold uppercase tracking-wider text-ink-muted shadow-card backdrop-blur">
              vs
            </div>
          </div>
          <RegionHero
            rollup={r2}
            totalLeader={totalLeader}
            cashLeader={cashLeader}
            zajeciaOnly={zajeciaOnly}
          />
        </div>
      </div>

      {outMode === 'show' && out.employees > 0 ? (
        <Card>
          <CardHeader
            title="Poza rejonami"
            subtitle={`${out.employees} os. · FUGK, EXFX, EWTZ — poza składem RI/RII`}
            icon={<Coins size={16} />}
          />
          <div className="space-y-3 px-4 pb-4 sm:px-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-2xl font-semibold tabular text-ink">{formatInteger(out.total)}</p>
                <p className="mt-1 text-xs text-ink-muted">
                  {zajeciaOnly
                    ? `kasowe wśród zajęć ${formatInteger(out.cash)} (${formatPercent(out.cashShare, 1)})`
                    : `kasowe ${formatInteger(out.cash)} (${formatPercent(out.cashShare, 1)}) · zajęcia ${formatInteger(out.zajecia)} (${formatPercent(out.zajeciaShare, 1)})`}
                </p>
              </div>
              <Badge tone="neutral">poza</Badge>
            </div>
            <DualShareBar cashShare={out.cashShare} cashColor={OUT_COLOR} />
          </div>
        </Card>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => {
          const max = Math.max(Math.abs(metric.r1), Math.abs(metric.r2)) || 1;
          const leader = metric.lowerIsBetter
            ? metric.r1 <= metric.r2
              ? 'R1'
              : 'R2'
            : metric.r1 >= metric.r2
              ? 'R1'
              : 'R2';
          const gap = deltaPct(
            leader === 'R1' ? metric.r1 : metric.r2,
            leader === 'R1' ? metric.r2 : metric.r1,
          );

          return (
            <article key={metric.key} className="card overflow-hidden p-4 sm:p-4.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-ink-faint">{metric.label}</p>
                  <p className="mt-0.5 text-[11px] text-ink-faint/80">{metric.hint}</p>
                </div>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold text-white"
                  style={{ background: REGION_COLORS[leader] }}
                >
                  {REGION_SHORT[leader]}
                </span>
              </div>

              <div className="mt-3 space-y-2.5">
                {(['R1', 'R2'] as const).map((region) => {
                  const value = region === 'R1' ? metric.r1 : metric.r2;
                  const width = Math.max((Math.abs(value) / max) * 100, 4);
                  const isLead = leader === region;
                  return (
                    <div key={region}>
                      <div className="mb-1 flex items-baseline justify-between gap-2">
                        <span className="text-[11px] font-medium text-ink-muted">
                          {REGION_SHORT[region]}
                        </span>
                        <span
                          className={clsx(
                            'tabular text-sm font-semibold',
                            isLead ? 'text-ink' : 'text-ink-muted',
                          )}
                        >
                          {metric.format(value)}
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-surface-muted">
                        <div
                          className="h-full rounded-full transition-[width] duration-700 ease-out"
                          style={{
                            width: `${width}%`,
                            background: REGION_COLORS[region],
                            opacity: isLead ? 1 : 0.45,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {gap !== null ? (
                <p className="mt-3 text-[11px] text-ink-faint">
                  różnica {formatSignedPercent(gap).replace('+', '')} na korzyść {REGION_SHORT[leader]}
                </p>
              ) : null}
            </article>
          );
        })}
      </div>

      <Card>
        <CardHeader
          title="Top typy czynności"
          subtitle={
            effectiveTopMode === 'zajecia'
              ? 'Nazwy z „zajęcie” · top 8 w każdym rejonie'
              : effectiveTopMode === 'cash'
                ? 'Koszyk kasowy · top 8 w każdym rejonie'
                : 'Wszystkie typy · top 8 w każdym rejonie'
          }
          icon={<ClipboardList size={16} />}
          actions={
            zajeciaOnly ? undefined : (
              <Segmented
                ariaLabel="Zakres top typów"
                size="sm"
                className="w-auto min-w-[14rem]"
                options={[
                  { value: 'all', label: 'Wszystkie' },
                  { value: 'cash', label: 'Kasowe' },
                  { value: 'zajecia', label: 'Zajęcia' },
                ]}
                value={topMode}
                onChange={setTopMode}
              />
            )
          }
        />
        <div className="grid gap-0 divide-y divide-line md:grid-cols-2 md:divide-x md:divide-y-0">
          {topGroups
            .filter((g) => g.key === 'R1' || g.key === 'R2')
            .map((group) => {
              const denom =
                effectiveTopMode === 'zajecia'
                  ? (group.key === 'R1' ? r1 : r2).total
                  : effectiveTopMode === 'cash'
                    ? (group.key === 'R1' ? r1 : r2).cash
                    : (group.key === 'R1' ? r1 : r2).total;
              const color = REGION_COLORS[group.key];
              return (
                <div key={group.key} className="px-2 pb-3 pt-1 sm:px-3">
                  <p className="px-2 pb-2 pt-3 text-xs font-semibold uppercase tracking-wide text-ink-faint">
                    <span
                      className="mr-1.5 inline-block h-2 w-2 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    {group.label}
                  </p>
                  <ul className="divide-y divide-line/70">
                    {group.rows.map((row, index) => {
                      const share = denom > 0 ? (row.count / denom) * 100 : 0;
                      return (
                        <li key={row.name} className="px-2 py-3">
                          <div className="flex items-baseline justify-between gap-3">
                            <p className="min-w-0 text-sm leading-snug text-ink">
                              <span className="mr-2 text-xs tabular text-ink-faint">
                                {index + 1}.
                              </span>
                              {row.name}
                            </p>
                            <div className="shrink-0 text-right">
                              <p className="text-sm font-semibold tabular text-ink">
                                {formatInteger(row.count)}
                              </p>
                              <p className="text-[11px] tabular text-ink-muted">
                                {formatPercent(share, 1)}
                              </p>
                            </div>
                          </div>
                          <div className="mt-2">
                            <ShareBar share={share} color={color} />
                          </div>
                          {effectiveTopMode === 'all' ? (
                            <div className="mt-1.5">
                              <Badge
                                tone={
                                  row.cashImpact
                                    ? 'positive'
                                    : isWplataWierzycielowi(row.name) ||
                                        isZajecieActivity(row.name)
                                      ? 'amber'
                                      : 'neutral'
                                }
                                title={
                                  isWplataWierzycielowi(row.name)
                                    ? 'Poza systemem, niepełne kwoty — tylko sztuka; zero zł rejonowych'
                                    : undefined
                                }
                              >
                                {row.cashImpact
                                  ? 'kasowa'
                                  : isWplataWierzycielowi(row.name)
                                    ? activityImpactBadge(row.name)
                                    : isZajecieActivity(row.name)
                                      ? 'zajęcie'
                                      : 'pozostała'}
                              </Badge>
                            </div>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
        </div>
      </Card>

      {outMode === 'show' ? (
        <Card>
          <CardHeader
            title={`Top typy — ${EMPLOYEE_REGION_LABELS.OUT}`}
            subtitle="Opcjonalnie · poza składem rejonów"
            icon={<ClipboardList size={16} />}
          />
          <ul className="divide-y divide-line/70 px-2 pb-3 sm:px-3">
            {(topGroups.find((g) => g.key === 'OUT')?.rows ?? []).map((row, index) => {
              const denom =
                effectiveTopMode === 'zajecia'
                  ? out.total
                  : effectiveTopMode === 'cash'
                    ? out.cash
                    : out.total;
              const share = denom > 0 ? (row.count / denom) * 100 : 0;
              return (
                <li key={row.name} className="px-2 py-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="min-w-0 text-sm leading-snug text-ink">
                      <span className="mr-2 text-xs tabular text-ink-faint">{index + 1}.</span>
                      {row.name}
                    </p>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-semibold tabular text-ink">
                        {formatInteger(row.count)}
                      </p>
                      <p className="text-[11px] tabular text-ink-muted">
                        {formatPercent(share, 1)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2">
                    <ShareBar share={share} color={OUT_COLOR} />
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      ) : null}
    </div>
  );
};
