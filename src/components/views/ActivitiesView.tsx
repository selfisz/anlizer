import { useMemo, useState } from 'react';
import { ArrowLeft, ClipboardList, Coins, Trophy, Users } from 'lucide-react';
import clsx from 'clsx';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { Field, Select } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';
import { CommissionPerActivityStrip } from '@/components/CommissionPerActivityStrip';
import { PersonalQualityTable } from '@/components/PersonalQualityTable';
import { RegionActivitiesCompare } from '@/components/RegionActivitiesCompare';
import {
  DEFAULT_LEADERBOARD_ACTIVITY,
  EMPLOYEE_PERIOD,
  EMPLOYEE_REGION_LABELS,
  activityImpactBadge,
  activityMix,
  cashImpactBreakdown,
  employeeScorecard,
  employeesByActivityDesc,
  employeesByCashShareDesc,
  employeesByTotalDesc,
  hasMonthlyActivityBreakdown,
  isCashImpactActivity,
  isWplataWierzycielowi,
  isZajecieActivity,
  leaderboardActivityOptions,
  regionKey,
  teamActivityTotals,
  withCashImpact,
  zajecieCount,
  type EmployeeActivityReport,
  type EmployeeRegion,
} from '@/data/employees';
import { REGION_COLORS, SEED_YEAR } from '@/data/seed';
import { formatInteger, formatPercent } from '@/lib/format';
import type { AggregateMetrics, RegionId } from '@/types';

type RegionFilter = 'ALL' | 'R1' | 'R2' | 'OUT';
type ImpactFilter = 'ALL' | 'CASH' | 'OTHER';
/** Osobny od koszyka kasowego — tylko nazwy zawierające „zajęcie”. */
type ScopeFilter = 'ALL' | 'ZAJECIA';
type ViewMode = 'list' | 'ranking' | 'mix' | 'regions' | 'quality';
type RankMode = 'total' | 'cashShare' | 'zajecia';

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

const SCOPE_FILTERS: Array<{ value: ScopeFilter; label: string; hint?: string }> = [
  { value: 'ALL', label: 'Pełny zakres' },
  {
    value: 'ZAJECIA',
    label: 'Tylko zajęcia',
    hint: 'Nazwa zawiera „zajęcie” — bez wpłat i pobrania',
  },
];

const matchesActivityFilters = (
  name: string,
  impactFilter: ImpactFilter,
  scopeFilter: ScopeFilter,
): boolean => {
  if (scopeFilter === 'ZAJECIA' && !isZajecieActivity(name)) return false;
  if (impactFilter === 'CASH' && !isCashImpactActivity(name)) return false;
  if (impactFilter === 'OTHER' && isCashImpactActivity(name)) return false;
  return true;
};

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
  scopeFilter,
  onBack,
}: {
  employee: EmployeeActivityReport;
  impactFilter: ImpactFilter;
  scopeFilter: ScopeFilter;
  onBack: () => void;
}) => {
  const mix = useMemo(() => activityMix(employee), [employee]);
  const breakdown = useMemo(() => cashImpactBreakdown(employee), [employee]);
  const scorecard = useMemo(() => employeeScorecard(employee), [employee]);
  const zajecia = useMemo(() => zajecieCount(employee), [employee]);
  const filteredMix = useMemo(
    () => mix.filter((row) => matchesActivityFilters(row.name, impactFilter, scopeFilter)),
    [mix, impactFilter, scopeFilter],
  );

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
                {scopeFilter === 'ZAJECIA' ? (
                  <Badge tone="amber" title="Czynności z „zajęcie” w nazwie">
                    zajęcia {formatInteger(zajecia)}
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

          {/* P1.2b scorecard — cztery kolumny, zero jednego zwycięzcy */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-3 py-2.5">
              <p className="text-xs text-ink-muted">Udział kasowy</p>
              <p className="mt-1 text-lg font-semibold tabular text-ink">
                {formatPercent(scorecard.cashShare, 1)}
              </p>
              <p className="text-[11px] text-ink-faint">koszyk / razem</p>
            </div>
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-3 py-2.5">
              <p className="text-xs text-ink-muted">Absolut kasowy</p>
              <p className="mt-1 text-lg font-semibold tabular text-ink">
                {formatInteger(scorecard.cash)}
              </p>
              <p className="text-[11px] text-ink-faint">sztuki w koszyku</p>
            </div>
            <div className="rounded-xl border border-line/80 bg-surface-muted/60 px-3 py-2.5">
              <p className="text-xs text-ink-muted">Ustalenia majątku</p>
              <p className="mt-1 text-lg font-semibold tabular text-ink">
                {formatInteger(scorecard.ustaleniaMajatku)}
              </p>
              <p className="text-[11px] tabular text-ink-faint">
                {formatPercent(scorecard.ustaleniaShare, 1)} sumy · zaniża %
              </p>
            </div>
            <div className="rounded-xl border border-line/80 bg-surface-muted/60 px-3 py-2.5">
              <p className="text-xs text-ink-muted">Wpłaty wierzycielowi</p>
              <p className="mt-1 text-lg font-semibold tabular text-ink">
                {formatInteger(scorecard.wplatyWierzycielowi)}
              </p>
              <p className="text-[11px] tabular text-ink-faint">
                {formatPercent(scorecard.wplatyWierzycielowiShare, 1)} sumy · 0 zł · poza sys.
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
              <p className="text-xs text-ink-muted">
                {scopeFilter === 'ZAJECIA' ? 'Zajęcia (nazwa)' : 'Pozostałe czynności'}
              </p>
              <p className="mt-1 text-lg font-semibold tabular text-ink">
                {formatInteger(scopeFilter === 'ZAJECIA' ? zajecia : breakdown.other)}
              </p>
              <p className="text-[11px] tabular text-ink-muted">
                {scopeFilter === 'ZAJECIA'
                  ? `${formatPercent(employee.total > 0 ? (zajecia / employee.total) * 100 : 0, 1)} sumy`
                  : formatPercent(breakdown.otherShare, 1)}
              </p>
            </div>
          </div>
          <DualShareBar cashShare={breakdown.cashShare} />
          <p className="text-[11px] leading-relaxed text-ink-faint">
            Scorecard: nie porównuj osób samym „Razem” — HAZO/BKZC mogą mieć niski % kasowy przez
            ustalenia majątku, a wysoki absolut wpłat wierzycielowi (poza systemem: tylko sztuka,
            0 zł rejonowych — prowizyjne / RAZEM / bezprowizyjne). Kasowe = zajęcia, pobranie w
            urzędzie, wpłata przez zobowiązanego i wpłata po wyegzekwowaniu.
            {scopeFilter === 'ZAJECIA'
              ? ' Filtr „tylko zajęcia” liczy wyłącznie nazwy z „zajęcie” — bez wpłat i pobrania.'
              : ''}
          </p>
        </div>
      </Card>

      <Card>
        <CardHeader
          title={scopeFilter === 'ZAJECIA' ? 'Struktura zajęć' : 'Struktura czynności'}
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
                    <Badge
                      tone={
                        row.cashImpact
                          ? 'positive'
                          : isWplataWierzycielowi(row.name)
                            ? 'amber'
                            : 'neutral'
                      }
                      title={
                        isWplataWierzycielowi(row.name)
                          ? 'Poza systemem, niepełne kwoty — tylko sztuka; zero zł rejonowych'
                          : undefined
                      }
                    >
                      {activityImpactBadge(row.name)}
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

interface ActivitiesViewProps {
  reports: EmployeeActivityReport[];
  /** Agregaty finansowe RI/RII — belka średniej prowizyjnej na Rejonach. */
  byRegion?: Record<RegionId, AggregateMetrics>;
  monthFrom?: number;
  monthTo?: number;
  year?: number;
}

export const ActivitiesView = ({
  reports,
  byRegion,
  monthFrom = 1,
  monthTo = 11,
  year = SEED_YEAR,
}: ActivitiesViewProps) => {
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('ALL');
  const [impactFilter, setImpactFilter] = useState<ImpactFilter>('ALL');
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('ALL');
  /** Rejony first — agregaty RI vs RII; lista osób w innych trybach. */
  const [mode, setMode] = useState<ViewMode>('regions');
  const [rankMode, setRankMode] = useState<RankMode>('cashShare');
  const [activityName, setActivityName] = useState(DEFAULT_LEADERBOARD_ACTIVITY);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);

  const hasMonthly = useMemo(() => hasMonthlyActivityBreakdown(reports), [reports]);

  const regionPool = useMemo(
    () => employeesByTotalDesc(reports).filter((emp) => matchesRegion(emp.region, regionFilter)),
    [reports, regionFilter],
  );

  const activityOptions = useMemo(() => {
    const options = leaderboardActivityOptions(regionPool).filter((o) =>
      matchesActivityFilters(o.name, impactFilter, scopeFilter),
    );
    return options;
  }, [regionPool, impactFilter, scopeFilter]);

  const resolvedActivity = useMemo(() => {
    if (activityOptions.some((o) => o.name === activityName)) return activityName;
    return activityOptions[0]?.name ?? DEFAULT_LEADERBOARD_ACTIVITY;
  }, [activityOptions, activityName]);

  const ranked = useMemo(() => {
    if (rankMode === 'zajecia' || (scopeFilter === 'ZAJECIA' && rankMode === 'total')) {
      return employeesByTotalDesc(reports)
        .map(withCashImpact)
        .map((emp) => ({ ...emp, zajecia: zajecieCount(emp) }))
        .sort(
          (a, b) =>
            b.zajecia - a.zajecia || b.cashShare - a.cashShare || a.code.localeCompare(b.code, 'pl'),
        );
    }
    if (rankMode === 'cashShare') return employeesByCashShareDesc(reports);
    return employeesByTotalDesc(reports).map(withCashImpact);
  }, [reports, rankMode, scopeFilter]);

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
    const zajecia = filtered.reduce((acc, emp) => acc + zajecieCount(emp), 0);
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
      zajecia,
      zajeciaShare: sum > 0 ? (zajecia / sum) * 100 : 0,
      count: filtered.length,
      byRegion,
    };
  }, [filtered]);

  const teamMix = useMemo(() => {
    const rows = teamActivityTotals(filtered).filter((r) =>
      matchesActivityFilters(r.name, impactFilter, scopeFilter),
    );
    return rows.slice(0, 12);
  }, [filtered, impactFilter, scopeFilter]);

  const teamTotal = Math.max(
    1,
    scopeFilter === 'ZAJECIA' ? totals.zajecia : impactFilter === 'CASH' ? totals.cash : totals.sum,
  );

  if (selected) {
    return (
      <EmployeeDetail
        employee={selected}
        impactFilter={impactFilter}
        scopeFilter={scopeFilter}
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
                {hasMonthly
                  ? ' · część raportów ma rozkład miesięczny (import/edycja)'
                  : ' · brak dat miesięcznych w seedzie — dodaj w Dane → Czynności'}
              </p>
            </div>
            {mode !== 'regions' && mode !== 'quality' ? (
              <div className="flex items-center gap-2 text-ink-muted">
                <Users size={16} />
                <span className="text-sm tabular">
                  {totals.count} · {formatInteger(totals.sum)}
                </span>
              </div>
            ) : null}
          </div>

          <Segmented
            ariaLabel="Tryb widoku"
            size="sm"
            options={[
              { value: 'regions', label: 'Rejony', hint: 'Agregaty Rejon I vs Rejon II' },
              { value: 'quality', label: 'Jakość 4×', hint: 'Scorecard jakości egzekucji' },
              { value: 'list', label: 'Lista', hint: 'Lista osób' },
              { value: 'ranking', label: 'Ranking', hint: 'Ranking wg rodzaju czynności' },
              { value: 'mix', label: 'Mix', hint: 'Mix czynności — top typy w filtrze' },
            ]}
            value={mode}
            onChange={setMode}
          />

          {mode !== 'regions' && mode !== 'quality' ? (
            <>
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
                    <p className="text-xs text-ink-muted">
                      {scopeFilter === 'ZAJECIA'
                        ? 'Udział zajęć (nazwa) w filtrze'
                        : 'Udział koszyka kasowego w filtrze'}
                    </p>
                    <p className="mt-1 text-xl font-semibold tabular text-ink">
                      {formatPercent(
                        scopeFilter === 'ZAJECIA' ? totals.zajeciaShare : totals.cashShare,
                        1,
                      )}
                    </p>
                    <p className="mt-0.5 text-[11px] tabular text-ink-muted">
                      {scopeFilter === 'ZAJECIA'
                        ? `${formatInteger(totals.zajecia)} zajęć · ${formatInteger(totals.sum - totals.zajecia)} innych`
                        : `${formatInteger(totals.cash)} kasowych · ${formatInteger(totals.other)} pozostałych`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-ink-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: CASH_COLOR }}
                      />
                      {scopeFilter === 'ZAJECIA' ? 'zajęcia' : 'kasowe'}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: OTHER_COLOR }}
                      />
                      pozostałe
                    </span>
                  </div>
                </div>
                <div className="mt-3">
                  <DualShareBar
                    cashShare={
                      scopeFilter === 'ZAJECIA' ? totals.zajeciaShare : totals.cashShare
                    }
                  />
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
                ariaLabel="Zakres czynności — pełny lub tylko zajęcia"
                size="sm"
                options={SCOPE_FILTERS}
                value={scopeFilter}
                onChange={(next) => {
                  setScopeFilter(next);
                  if (next === 'ZAJECIA' && rankMode !== 'zajecia') setRankMode('zajecia');
                  if (next === 'ALL' && rankMode === 'zajecia') setRankMode('cashShare');
                }}
              />
              {scopeFilter === 'ZAJECIA' ? (
                <p className="text-[11px] leading-relaxed text-ink-muted" role="note">
                  „Tylko zajęcia” ≠ koszyk kasowy: tu liczą się nazwy z „zajęcie” (także nieruchomości
                  EXFX), bez wpłat przez zobowiązanego i pobrania w urzędzie.
                </p>
              ) : null}

              <Segmented
                ariaLabel="Filtr wpływu kasowego"
                size="sm"
                options={IMPACT_FILTERS}
                value={impactFilter}
                onChange={setImpactFilter}
              />

              {mode === 'list' ? (
                <Segmented
                  ariaLabel="Sortowanie listy"
                  size="sm"
                  options={[
                    { value: 'cashShare', label: 'Wg udziału kasowego' },
                    { value: 'zajecia', label: 'Wg liczby zajęć' },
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
                  hint={
                    scopeFilter === 'ZAJECIA'
                      ? 'Tylko nazwy z „zajęcie” · osobno od koszyka kasowego'
                      : 'Domyślnie koszyk kasowy · filtr kasowe/pozostałe zawęża listę'
                  }
                >
                  <Select
                    id="activity-leaderboard"
                    value={resolvedActivity}
                    onChange={(event) => setActivityName(event.target.value)}
                  >
                    {activityOptions.map((opt) => (
                      <option key={opt.name} value={opt.name}>
                        {opt.cashImpact
                          ? '● '
                          : isWplataWierzycielowi(opt.name)
                            ? '◇ '
                            : '○ '}
                        {opt.name}
                        {isWplataWierzycielowi(opt.name) ? ' · 0 zł · poza sys.' : ''} (
                        {opt.count})
                      </option>
                    ))}
                  </Select>
                </Field>
              ) : null}
            </>
          ) : (
            <p className="text-[11px] leading-relaxed text-ink-faint">
              Agregaty Rejon I vs Rejon II (i opcjonalnie Poza). Lista osób, ranking i mix — w
              pozostałych trybach.
            </p>
          )}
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
              rankMode === 'zajecia' || scopeFilter === 'ZAJECIA'
                ? 'Pracownicy wg liczby zajęć'
                : rankMode === 'cashShare'
                  ? 'Pracownicy wg udziału koszyka kasowego'
                  : 'Pracownicy wg sumy czynności'
            }
            subtitle={
              scopeFilter === 'ZAJECIA' || rankMode === 'zajecia'
                ? 'Pasek: zajęcia (zielony) vs pozostałe · kliknij osobę'
                : 'Pasek: kasowe (zielony) vs pozostałe · kliknij osobę'
            }
            icon={<Coins size={16} />}
          />
          <ul className="divide-y divide-line/70 px-2 pb-2 sm:px-3">
            {filtered.map((emp, index) => {
              const shareOfFilter = totals.sum > 0 ? (emp.total / totals.sum) * 100 : 0;
              const empZajecia = zajecieCount(emp);
              const zajeciaShare = emp.total > 0 ? (empZajecia / emp.total) * 100 : 0;
              const showZajecia = scopeFilter === 'ZAJECIA' || rankMode === 'zajecia';
              const card = employeeScorecard(emp);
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
                            {showZajecia
                              ? `zajęcia ${formatInteger(empZajecia)} · inne ${formatInteger(emp.total - empZajecia)}`
                              : `kasowe ${formatInteger(emp.cash)} · ustalenia ${formatInteger(card.ustaleniaMajatku)} · wierzyciel ${formatInteger(card.wplatyWierzycielowi)}`}
                            {' · '}
                            {formatPercent(shareOfFilter, 1)} sumy filtra
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-base font-semibold tabular text-ink">
                          {showZajecia
                            ? formatInteger(empZajecia)
                            : formatPercent(emp.cashShare, 1)}
                        </p>
                        <p className="text-[11px] tabular text-ink-muted">
                          {showZajecia
                            ? `${formatPercent(zajeciaShare, 1)} · ${formatInteger(emp.total)} razem`
                            : `${formatInteger(emp.cash)} kas. · ${formatInteger(emp.total)} razem`}
                        </p>
                      </div>
                    </div>
                    <DualShareBar cashShare={showZajecia ? zajeciaShare : emp.cashShare} />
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
              scopeFilter === 'ZAJECIA'
                ? 'Tylko zajęcia w filtrze'
                : impactFilter === 'CASH'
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
                        <Badge
                          tone={
                            row.cashImpact
                              ? 'positive'
                              : isWplataWierzycielowi(row.name)
                                ? 'amber'
                                : 'neutral'
                          }
                          title={
                            isWplataWierzycielowi(row.name)
                              ? 'Poza systemem, niepełne kwoty — tylko sztuka; zero zł rejonowych'
                              : undefined
                          }
                        >
                          {activityImpactBadge(row.name)}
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
        <>
          {byRegion ? (
            <CommissionPerActivityStrip
              r1={byRegion.R1}
              r2={byRegion.R2}
              monthFrom={monthFrom}
              monthTo={monthTo}
              year={year}
              activityReports={reports}
            />
          ) : null}
          <RegionActivitiesCompare reports={reports} />
        </>
      ) : null}
      {mode === 'quality' ? <PersonalQualityTable reports={reports} /> : null}
    </div>
  );
};
