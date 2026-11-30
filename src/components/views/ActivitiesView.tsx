import { useMemo, useState } from 'react';
import { ArrowLeft, ClipboardList, Coins, Trophy, Users } from 'lucide-react';
import clsx from 'clsx';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { Field, Select } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';
import {
  DEFAULT_LEADERBOARD_ACTIVITY,
  EMPLOYEE_PERIOD,
  EMPLOYEE_REGION_LABELS,
  activityMix,
  cashBasketByName,
  cashImpactBreakdown,
  employeesByActivityDesc,
  employeesByCashShareDesc,
  employeesByTotalDesc,
  isCashImpactActivity,
  leaderboardActivityOptions,
  regionCashSummaries,
  regionKey,
  teamActivityTotals,
  withCashImpact,
  type EmployeeActivityReport,
  type EmployeeRegion,
} from '@/data/employees';
import { REGION_COLORS } from '@/data/seed';
import { formatInteger, formatPercent } from '@/lib/format';

type RegionFilter = 'ALL' | 'R1' | 'R2' | 'OUT';
type ImpactFilter = 'ALL' | 'CASH' | 'OTHER';
type ViewMode = 'list' | 'ranking' | 'mix' | 'regions';
type RankMode = 'total' | 'cashShare';

const REGION_FILTERS: Array<{ value: RegionFilter; label: string }> = [
  { value: 'ALL', label: 'Wszyscy' },
  { value: 'R1', label: 'Rejon I' },
  { value: 'R2', label: 'Rejon II' },
  { value: 'OUT', label: 'Poza' },
];

const IMPACT_FILTERS: Array<{ value: ImpactFilter; label: string }> = [
  { value: 'ALL', label: 'Wszystkie' },
  { value: 'CASH', label: 'Kasowe' },
  { value: 'OTHER', label: 'Pozostałe' },
];

const CASH_COLOR = '#0f766e';
const OTHER_COLOR = '#94a3b8';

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

const DualShareBar = ({ cashShare }: { cashShare: number }) => {
  const cash = Math.min(100, Math.max(0, cashShare));
  const other = Math.max(0, 100 - cash);
  return (
    <div
      className="flex h-1.5 w-full overflow-hidden rounded-full bg-surface-muted"
      title={`Kasowe ${cash.toFixed(1)} % · pozostałe ${other.toFixed(1)} %`}
    >
      <div
        className="h-full transition-[width] duration-500 ease-out"
        style={{ width: `${cash}%`, backgroundColor: CASH_COLOR }}
      />
      <div
        className="h-full transition-[width] duration-500 ease-out"
        style={{ width: `${other}%`, backgroundColor: OTHER_COLOR }}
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

const EmployeeDetail = ({
  employee,
  impactFilter,
  onBack,
}: {
  employee: EmployeeActivityReport;
  impactFilter: ImpactFilter;
  onBack: () => void;
}) => {
  const mix = useMemo(() => activityMix(employee), [employee]);
  const breakdown = useMemo(() => cashImpactBreakdown(employee), [employee]);
  const filteredMix = useMemo(() => {
    if (impactFilter === 'CASH') return mix.filter((row) => row.cashImpact);
    if (impactFilter === 'OTHER') return mix.filter((row) => !row.cashImpact);
    return mix;
  }, [mix, impactFilter]);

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
                <Badge tone="positive" title="Udział koszyka kasowego w sumie czynności">
                  kasowe {formatPercent(breakdown.cashShare, 1)}
                </Badge>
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

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-line/80 bg-surface-muted/60 px-3 py-2.5">
              <p className="text-xs text-ink-muted">Koszyk kasowy</p>
              <p className="mt-1 text-lg font-semibold tabular text-ink">{formatInteger(breakdown.cash)}</p>
              <p className="text-[11px] tabular text-ink-muted">{formatPercent(breakdown.cashShare, 1)}</p>
            </div>
            <div className="rounded-xl border border-line/80 bg-surface-muted/60 px-3 py-2.5">
              <p className="text-xs text-ink-muted">Pozostałe czynności</p>
              <p className="mt-1 text-lg font-semibold tabular text-ink">{formatInteger(breakdown.other)}</p>
              <p className="text-[11px] tabular text-ink-muted">{formatPercent(breakdown.otherShare, 1)}</p>
            </div>
          </div>
          <DualShareBar cashShare={breakdown.cashShare} />
          <p className="text-[11px] leading-relaxed text-ink-faint">
            Kasowe = zajęcia, pobranie w urzędzie, wpłata przez zobowiązanego i wpłata po wyegzekwowaniu.
            Wpłaty wierzycielowi (po/przed wszczęciem) nie są kasowe.
          </p>
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Struktura czynności"
          subtitle={`${filteredMix.length} rodzajów · udział w sumie pracownika`}
          icon={<ClipboardList size={16} />}
        />
        <ul className="divide-y divide-line/70 px-2 pb-3 sm:px-3">
          {filteredMix.map((row, index) => (
            <li key={row.name} className="px-2 py-3 sm:px-2">
              <div className="flex items-baseline justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm leading-snug text-ink">
                    <span className="mr-2 text-xs tabular text-ink-faint">{index + 1}.</span>
                    {row.name}
                  </p>
                  <div className="mt-1">
                    <Badge tone={row.cashImpact ? 'positive' : 'neutral'}>
                      {row.cashImpact ? 'kasowa' : 'pozostała'}
                    </Badge>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-semibold tabular text-ink">{formatInteger(row.count)}</p>
                  <p className="text-[11px] tabular text-ink-muted">{formatPercent(row.share, 1)}</p>
                </div>
              </div>
              <div className="mt-2">
                <ShareBar share={row.share} color={row.cashImpact ? CASH_COLOR : OTHER_COLOR} />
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
  const [impactFilter, setImpactFilter] = useState<ImpactFilter>('ALL');
  const [mode, setMode] = useState<ViewMode>('list');
  const [rankMode, setRankMode] = useState<RankMode>('cashShare');
  const [activityName, setActivityName] = useState(DEFAULT_LEADERBOARD_ACTIVITY);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);

  const regionPool = useMemo(
    () => employeesByTotalDesc().filter((emp) => matchesRegion(emp.region, regionFilter)),
    [regionFilter],
  );

  const activityOptions = useMemo(() => {
    const options = leaderboardActivityOptions(regionPool);
    if (impactFilter === 'CASH') return options.filter((o) => o.cashImpact);
    if (impactFilter === 'OTHER') return options.filter((o) => !o.cashImpact);
    return options;
  }, [regionPool, impactFilter]);

  const resolvedActivity = useMemo(() => {
    if (activityOptions.some((o) => o.name === activityName)) return activityName;
    return activityOptions[0]?.name ?? DEFAULT_LEADERBOARD_ACTIVITY;
  }, [activityOptions, activityName]);

  const ranked = useMemo(() => {
    if (rankMode === 'cashShare') return employeesByCashShareDesc();
    return employeesByTotalDesc().map(withCashImpact);
  }, [rankMode]);

  const filtered = useMemo(
    () => ranked.filter((emp) => matchesRegion(emp.region, regionFilter)),
    [ranked, regionFilter],
  );

  const activityBoard = useMemo(
    () => employeesByActivityDesc(resolvedActivity, regionPool),
    [resolvedActivity, regionPool],
  );

  const activityBoardMax = Math.max(1, activityBoard[0]?.activityCount ?? 0);
  const activityTeamTotal = activityBoard.reduce((sum, row) => sum + row.activityCount, 0);
  const activityIsCash = isCashImpactActivity(resolvedActivity);

  const selected = selectedCode
    ? (mode === 'ranking' ? activityBoard : ranked).find((emp) => emp.code === selectedCode) ?? null
    : null;

  const totals = useMemo(() => {
    const sum = filtered.reduce((acc, emp) => acc + emp.total, 0);
    const cash = filtered.reduce((acc, emp) => acc + emp.cash, 0);
    const byRegion = {
      R1: filtered.filter((e) => e.region === 'R1').length,
      R2: filtered.filter((e) => e.region === 'R2').length,
      OUT: filtered.filter((e) => e.region === null).length,
    };
    return {
      sum,
      cash,
      other: sum - cash,
      cashShare: sum > 0 ? (cash / sum) * 100 : 0,
      count: filtered.length,
      byRegion,
    };
  }, [filtered]);

  const teamMix = useMemo(() => {
    const rows = teamActivityTotals(filtered);
    if (impactFilter === 'CASH') return rows.filter((r) => r.cashImpact).slice(0, 12);
    if (impactFilter === 'OTHER') return rows.filter((r) => !r.cashImpact).slice(0, 12);
    return rows.slice(0, 12);
  }, [filtered, impactFilter]);

  const teamTotal = Math.max(1, totals.sum);
  const regionSummaries = useMemo(() => regionCashSummaries(filtered), [filtered]);
  const regionCashBasket = useMemo(() => {
    const groups: Array<{ key: 'R1' | 'R2' | 'OUT'; label: string; rows: ReturnType<typeof cashBasketByName> }> = [
      { key: 'R1', label: EMPLOYEE_REGION_LABELS.R1, rows: [] },
      { key: 'R2', label: EMPLOYEE_REGION_LABELS.R2, rows: [] },
      { key: 'OUT', label: EMPLOYEE_REGION_LABELS.OUT, rows: [] },
    ];
    for (const group of groups) {
      const people = filtered.filter((e) => regionKey(e.region) === group.key);
      group.rows = cashBasketByName(people).slice(0, 6);
    }
    return groups.filter((g) => g.rows.length > 0);
  }, [filtered]);

  if (selected) {
    return (
      <EmployeeDetail
        employee={selected}
        impactFilter={impactFilter}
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
                Okres {EMPLOYEE_PERIOD.from}–{EMPLOYEE_PERIOD.to} · koszyk kasowy vs pozostałe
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

          <div className="rounded-xl border border-line/80 bg-surface-muted/40 px-3 py-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs text-ink-muted">Udział koszyka kasowego w filtrze</p>
                <p className="mt-1 text-xl font-semibold tabular text-ink">
                  {formatPercent(totals.cashShare, 1)}
                </p>
                <p className="mt-0.5 text-[11px] tabular text-ink-muted">
                  {formatInteger(totals.cash)} kasowych · {formatInteger(totals.other)} pozostałych
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CASH_COLOR }} />
                  kasowe
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: OTHER_COLOR }} />
                  pozostałe
                </span>
              </div>
            </div>
            <div className="mt-3">
              <DualShareBar cashShare={totals.cashShare} />
            </div>
          </div>

          <Segmented
            ariaLabel="Filtr rejonu"
            size="sm"
            options={REGION_FILTERS}
            value={regionFilter}
            onChange={setRegionFilter}
          />

          <Segmented
            ariaLabel="Filtr wpływu kasowego"
            size="sm"
            options={IMPACT_FILTERS}
            value={impactFilter}
            onChange={setImpactFilter}
          />

          <Segmented
            ariaLabel="Tryb widoku"
            size="sm"
            options={[
              { value: 'list', label: 'Lista osób' },
              { value: 'ranking', label: 'Ranking' },
              { value: 'mix', label: 'Mix czynności' },
              { value: 'regions', label: 'Rejony' },
            ]}
            value={mode}
            onChange={setMode}
          />

          {mode === 'list' ? (
            <Segmented
              ariaLabel="Sortowanie listy"
              size="sm"
              options={[
                { value: 'cashShare', label: 'Wg udziału kasowego' },
                { value: 'total', label: 'Wg sumy czynności' },
              ]}
              value={rankMode}
              onChange={setRankMode}
            />
          ) : null}

          {mode === 'ranking' ? (
            <Field
              label="Rodzaj czynności"
              htmlFor="activity-leaderboard"
              hint="Domyślnie koszyk kasowy · filtr kasowe/pozostałe zawęża listę"
            >
              <Select
                id="activity-leaderboard"
                value={resolvedActivity}
                onChange={(event) => setActivityName(event.target.value)}
              >
                {activityOptions.map((opt) => (
                  <option key={opt.name} value={opt.name}>
                    {opt.cashImpact ? '● ' : '○ '}
                    {opt.name} ({opt.count})
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}
        </div>
      </Card>

      {mode === 'ranking' ? (
        <Card>
          <CardHeader
            title={`Ranking — ${resolvedActivity}`}
            subtitle={`${formatInteger(activityTeamTotal)} łącznie w filtrze · pasek względem lidera · ${activityIsCash ? 'czynność kasowa' : 'pozostała'}`}
            icon={<Trophy size={16} />}
          />
          <ul className="divide-y divide-line/70 px-2 pb-2 sm:px-3">
            {activityBoard.map((emp, index) => {
              const barShare =
                activityBoardMax > 0 ? (emp.activityCount / activityBoardMax) * 100 : 0;
              const color = emp.region === null ? '#64748b' : REGION_COLORS[emp.region];
              return (
                <li key={emp.code}>
                  <button
                    type="button"
                    onClick={() => setSelectedCode(emp.code)}
                    className={clsx(
                      'no-tap-highlight flex w-full flex-col gap-2 rounded-xl px-2 py-3 text-left transition-colors',
                      'hover:bg-surface-muted/80 active:bg-surface-muted',
                      emp.activityCount === 0 && 'opacity-60',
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
                            {index === 0 && emp.activityCount > 0 ? (
                              <Badge tone="positive">lider</Badge>
                            ) : null}
                          </div>
                          <p className="mt-0.5 text-[11px] text-ink-muted">
                            {formatPercent(emp.activityShareOfPerson, 1)} czynności osoby
                            {' · '}
                            {formatPercent(emp.activityShareOfTeam, 1)} tej czynności w filtrze
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-base font-semibold tabular text-ink">
                          {formatInteger(emp.activityCount)}
                        </p>
                        <p className="text-[11px] tabular text-ink-muted">
                          z {formatInteger(emp.total)}
                        </p>
                      </div>
                    </div>
                    <ShareBar share={barShare} color={color} />
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
      ) : null}

      {mode === 'list' ? (
        <Card>
          <CardHeader
            title={
              rankMode === 'cashShare'
                ? 'Pracownicy wg udziału koszyka kasowego'
                : 'Pracownicy wg sumy czynności'
            }
            subtitle="Pasek: kasowe (zielony) vs pozostałe · kliknij osobę"
            icon={<Coins size={16} />}
          />
          <ul className="divide-y divide-line/70 px-2 pb-2 sm:px-3">
            {filtered.map((emp, index) => {
              const shareOfFilter = totals.sum > 0 ? (emp.total / totals.sum) * 100 : 0;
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
                          </div>
                          <p className="mt-0.5 text-[11px] text-ink-muted">
                            kasowe {formatInteger(emp.cash)} · pozostałe {formatInteger(emp.other)}
                            {' · '}
                            {formatPercent(shareOfFilter, 1)} sumy filtra
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-base font-semibold tabular text-ink">
                          {formatPercent(emp.cashShare, 1)}
                        </p>
                        <p className="text-[11px] tabular text-ink-muted">
                          {formatInteger(emp.total)} razem
                        </p>
                      </div>
                    </div>
                    <DualShareBar cashShare={emp.cashShare} />
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
      ) : null}

      {mode === 'mix' ? (
        <Card>
          <CardHeader
            title={
              impactFilter === 'CASH'
                ? 'Koszyk kasowy w filtrze'
                : impactFilter === 'OTHER'
                  ? 'Pozostałe czynności w filtrze'
                  : 'Najczęstsze czynności w filtrze'
            }
            subtitle="Suma po wybranych osobach · top 12 · bez kwot zł (tylko liczby)"
            icon={<ClipboardList size={16} />}
          />
          <ul className="divide-y divide-line/70 px-2 pb-3 sm:px-3">
            {teamMix.map((row, index) => {
              const share = (row.count / teamTotal) * 100;
              return (
                <li key={row.name} className="px-2 py-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm leading-snug text-ink">
                        <span className="mr-2 text-xs tabular text-ink-faint">{index + 1}.</span>
                        {row.name}
                      </p>
                      <div className="mt-1">
                        <Badge tone={row.cashImpact ? 'positive' : 'neutral'}>
                          {row.cashImpact ? 'kasowa' : 'pozostała'}
                        </Badge>
                      </div>
                    </div>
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
                    <ShareBar
                      share={share}
                      color={row.cashImpact ? CASH_COLOR : OTHER_COLOR}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      ) : null}

      {mode === 'regions' ? (
        <div className="space-y-5">
          <Card>
            <CardHeader
              title="Porównanie koszyka kasowego między rejonami"
              subtitle="Udział i liczba czynności kasowych · zł tylko w zakładce Porównanie (serie finansowe)"
              icon={<Coins size={16} />}
            />
            <div className="space-y-4 px-4 pb-4 sm:px-5">
              {regionSummaries.map((row) => {
                const color =
                  row.key === 'OUT' ? '#64748b' : REGION_COLORS[row.key];
                return (
                  <div key={row.key} className="space-y-2">
                    <div className="flex items-baseline justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        <p className="text-sm font-medium text-ink">
                          {EMPLOYEE_REGION_LABELS[row.key]}
                        </p>
                        <span className="text-[11px] text-ink-faint">
                          {row.employees} os.
                        </span>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold tabular text-ink">
                          {formatPercent(row.cashShare, 1)}
                        </p>
                        <p className="text-[11px] tabular text-ink-muted">
                          {formatInteger(row.cash)} / {formatInteger(row.total)}
                        </p>
                      </div>
                    </div>
                    <DualShareBar cashShare={row.cashShare} />
                  </div>
                );
              })}
              <p className="text-[11px] leading-relaxed text-ink-faint">
                Wyższy udział kasowy nie oznacza automatycznie wyższych prowizyjnych — to zestawienie
                liczby czynności. Kwoty prowizyjne / bezprowizyjne / zwroty pochodzą wyłącznie z
                miesięcznych serii rejonów.
              </p>
            </div>
          </Card>

          {regionCashBasket.map((group) => (
            <Card key={group.key}>
              <CardHeader
                title={`Koszyk kasowy — ${group.label}`}
                subtitle="Top czynności z wpływem na prowizyjne"
                icon={<ClipboardList size={16} />}
              />
              <ul className="divide-y divide-line/70 px-2 pb-3 sm:px-3">
                {group.rows.map((row, index) => {
                  const summary = regionSummaries.find((s) => s.key === group.key);
                  const share = summary && summary.cash > 0 ? (row.count / summary.cash) * 100 : 0;
                  const color =
                    group.key === 'OUT' ? '#64748b' : REGION_COLORS[group.key];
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
                            {formatPercent(share, 1)} koszyka
                          </p>
                        </div>
                      </div>
                      <div className="mt-2">
                        <ShareBar share={share} color={color} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>
          ))}
        </div>
      ) : null}
    </div>
  );
};
