import { useMemo, useState } from 'react';
import { ArrowLeft, ClipboardList, Users } from 'lucide-react';
import clsx from 'clsx';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { Segmented } from '@/components/ui/Segmented';
import {
  EMPLOYEE_PERIOD,
  EMPLOYEE_REGION_LABELS,
  activityMix,
  employeesByTotalDesc,
  regionKey,
  teamActivityTotals,
  type EmployeeActivityReport,
  type EmployeeRegion,
} from '@/data/employees';
import { REGION_COLORS } from '@/data/seed';
import { formatInteger, formatPercent } from '@/lib/format';

type RegionFilter = 'ALL' | 'R1' | 'R2' | 'OUT';
type ViewMode = 'list' | 'mix';

const REGION_FILTERS: Array<{ value: RegionFilter; label: string }> = [
  { value: 'ALL', label: 'Wszyscy' },
  { value: 'R1', label: 'Rejon I' },
  { value: 'R2', label: 'Rejon II' },
  { value: 'OUT', label: 'Poza' },
];

const matchesRegion = (region: EmployeeRegion, filter: RegionFilter): boolean => {
  if (filter === 'ALL') return true;
  if (filter === 'OUT') return region === null;
  return region === filter;
};

const regionBadgeTone = (region: EmployeeRegion): 'brand' | 'amber' | 'neutral' => {
  if (region === 'R1') return 'brand';
  if (region === 'R2') return 'amber';
  return 'neutral';
};

const regionLabel = (region: EmployeeRegion): string => EMPLOYEE_REGION_LABELS[regionKey(region)];

const RegionDot = ({ region }: { region: EmployeeRegion }) => {
  if (region === null) {
    return <span className="inline-block h-2 w-2 rounded-full bg-ink-faint" aria-hidden />;
  }
  return (
    <span
      className="inline-block h-2 w-2 rounded-full"
      style={{ backgroundColor: REGION_COLORS[region] }}
      aria-hidden
    />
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

const EmployeeDetail = ({
  employee,
  onBack,
}: {
  employee: EmployeeActivityReport;
  onBack: () => void;
}) => {
  const mix = useMemo(() => activityMix(employee), [employee]);
  const barColor =
    employee.region === null ? '#64748b' : REGION_COLORS[employee.region];

  return (
    <div className="space-y-4 animate-fade-up">
      <button
        type="button"
        onClick={onBack}
        className="no-tap-highlight inline-flex min-h-11 items-center gap-2 rounded-xl px-1 text-sm font-medium text-ink-muted transition hover:text-ink"
      >
        <ArrowLeft size={16} />
        Lista pracowników
      </button>

      <Card>
        <div className="card-pad space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-2xl font-bold tracking-wide text-ink">{employee.code}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge tone={regionBadgeTone(employee.region)}>
                  <span className="inline-flex items-center gap-1.5">
                    <RegionDot region={employee.region} />
                    {regionLabel(employee.region)}
                  </span>
                </Badge>
                {employee.codeConfidence === 'inferred' ? (
                  <Badge tone="warn" title={employee.sourceNote}>
                    kod z inferencji
                  </Badge>
                ) : null}
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-wide text-ink-faint">Razem czynności</p>
              <p className="mt-0.5 text-2xl font-semibold tabular text-brand-700 dark:text-brand-300">
                {formatInteger(employee.total)}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {employee.periodFrom}–{employee.periodTo}
              </p>
            </div>
          </div>

          {employee.sourceNote ? (
            <p className="rounded-xl border border-amber-500/25 bg-amber-500/8 px-3 py-2 text-xs leading-relaxed text-ink-muted">
              {employee.sourceNote}
            </p>
          ) : null}
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Struktura czynności"
          subtitle={`${mix.length} rodzajów · udział w sumie pracownika`}
          icon={<ClipboardList size={16} />}
        />
        <ul className="divide-y divide-line/70 px-2 pb-3 sm:px-3">
          {mix.map((row, index) => (
            <li key={row.name} className="px-2 py-3 sm:px-2">
              <div className="flex items-baseline justify-between gap-3">
                <p className="min-w-0 text-sm leading-snug text-ink">
                  <span className="mr-2 text-xs tabular text-ink-faint">{index + 1}.</span>
                  {row.name}
                </p>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-semibold tabular text-ink">{formatInteger(row.count)}</p>
                  <p className="text-[11px] tabular text-ink-muted">{formatPercent(row.share, 1)}</p>
                </div>
              </div>
              <div className="mt-2">
                <ShareBar share={row.share} color={barColor} />
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
};

export const ActivitiesView = () => {
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('ALL');
  const [mode, setMode] = useState<ViewMode>('list');
  const [selectedCode, setSelectedCode] = useState<string | null>(null);

  const ranked = useMemo(() => employeesByTotalDesc(), []);
  const filtered = useMemo(
    () => ranked.filter((emp) => matchesRegion(emp.region, regionFilter)),
    [ranked, regionFilter],
  );

  const selected = selectedCode
    ? ranked.find((emp) => emp.code === selectedCode) ?? null
    : null;

  const totals = useMemo(() => {
    const sum = filtered.reduce((acc, emp) => acc + emp.total, 0);
    const byRegion = {
      R1: filtered.filter((e) => e.region === 'R1').length,
      R2: filtered.filter((e) => e.region === 'R2').length,
      OUT: filtered.filter((e) => e.region === null).length,
    };
    return { sum, count: filtered.length, byRegion };
  }, [filtered]);

  const teamMix = useMemo(() => teamActivityTotals(filtered).slice(0, 12), [filtered]);
  const teamTotal = Math.max(1, totals.sum);

  if (selected) {
    return (
      <EmployeeDetail
        employee={selected}
        onBack={() => setSelectedCode(null)}
      />
    );
  }

  return (
    <div className="space-y-5">
      <Card>
        <div className="card-pad space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-lg font-semibold text-ink">Czynności pracowników</h1>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                Okres {EMPLOYEE_PERIOD.from}–{EMPLOYEE_PERIOD.to} · jeden raport = jedna osoba
              </p>
            </div>
            <div className="flex items-center gap-2 text-ink-muted">
              <Users size={16} />
              <span className="text-sm tabular">
                {totals.count} · {formatInteger(totals.sum)}
              </span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {(
              [
                ['R1', totals.byRegion.R1, REGION_COLORS.R1],
                ['R2', totals.byRegion.R2, REGION_COLORS.R2],
                ['OUT', totals.byRegion.OUT, '#64748b'],
              ] as const
            ).map(([key, count, color]) => (
              <div
                key={key}
                className="rounded-xl border border-line/80 bg-surface-muted/60 px-3 py-2.5"
              >
                <div className="flex items-center gap-2 text-xs text-ink-muted">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                  {EMPLOYEE_REGION_LABELS[key]}
                </div>
                <p className="mt-1 text-lg font-semibold tabular text-ink">{count}</p>
              </div>
            ))}
          </div>

          <Segmented
            ariaLabel="Filtr rejonu"
            size="sm"
            options={REGION_FILTERS}
            value={regionFilter}
            onChange={setRegionFilter}
          />

          <Segmented
            ariaLabel="Tryb widoku"
            size="sm"
            options={[
              { value: 'list', label: 'Lista osób' },
              { value: 'mix', label: 'Mix czynności' },
            ]}
            value={mode}
            onChange={setMode}
          />
        </div>
      </Card>

      {mode === 'list' ? (
        <Card>
          <CardHeader
            title="Pracownicy wg sumy czynności"
            subtitle="Kliknij osobę, żeby zobaczyć szczegółowy rozkład"
            icon={<Users size={16} />}
          />
          <ul className="divide-y divide-line/70 px-2 pb-2 sm:px-3">
            {filtered.map((emp, index) => {
              const share = totals.sum > 0 ? (emp.total / totals.sum) * 100 : 0;
              const color = emp.region === null ? '#64748b' : REGION_COLORS[emp.region];
              return (
                <li key={emp.code}>
                  <button
                    type="button"
                    onClick={() => setSelectedCode(emp.code)}
                    className={clsx(
                      'no-tap-highlight flex w-full flex-col gap-2 rounded-xl px-2 py-3 text-left transition-colors',
                      'hover:bg-surface-muted/80 active:bg-surface-muted',
                    )}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="w-5 text-xs tabular text-ink-faint">{index + 1}</span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-base font-semibold tracking-wide text-ink">
                              {emp.code}
                            </span>
                            <Badge tone={regionBadgeTone(emp.region)}>
                              <span className="inline-flex items-center gap-1.5">
                                <RegionDot region={emp.region} />
                                {regionLabel(emp.region)}
                              </span>
                            </Badge>
                            {emp.codeConfidence === 'inferred' ? (
                              <Badge tone="warn">?</Badge>
                            ) : null}
                          </div>
                          <p className="mt-0.5 text-[11px] text-ink-muted">
                            {emp.activities.length} rodzajów czynności
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-base font-semibold tabular text-ink">
                          {formatInteger(emp.total)}
                        </p>
                        <p className="text-[11px] tabular text-ink-muted">{formatPercent(share, 1)}</p>
                      </div>
                    </div>
                    <ShareBar share={share} color={color} />
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
      ) : (
        <Card>
          <CardHeader
            title="Najczęstsze czynności w filtrze"
            subtitle="Suma po wybranych osobach · top 12"
            icon={<ClipboardList size={16} />}
          />
          <ul className="divide-y divide-line/70 px-2 pb-3 sm:px-3">
            {teamMix.map((row, index) => {
              const share = (row.count / teamTotal) * 100;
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
                      <p className="text-[11px] text-ink-muted">
                        {row.employees} os. · {formatPercent(share, 1)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2">
                    <ShareBar share={share} color="#0f766e" />
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
};
