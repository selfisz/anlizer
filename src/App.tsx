import { useCallback, useMemo, useState } from 'react';
import { FilterBar } from '@/components/FilterBar';
import type { FilterState } from '@/components/FilterBar';
import { DataTable } from '@/components/DataTable';
import { Header } from '@/components/layout/Header';
import { IosInstallTip } from '@/components/layout/IosInstallTip';
import { MobileTabBar, TABS, TabNav } from '@/components/layout/TabNav';
import { UpdateToast } from '@/components/layout/UpdateToast';
import { ActivitiesView } from '@/components/views/ActivitiesView';
import { DashboardView } from '@/components/views/DashboardView';
import { DataView } from '@/components/views/DataView';
import { SettingsView } from '@/components/views/SettingsView';
import { applyExfxVisibility } from '@/data/exfx';
import { MONTH_NAMES, REGION_LABELS, SEED_YEAR } from '@/data/seed';
import { useActivityReports } from '@/hooks/useActivityReports';
import { useDataset } from '@/hooks/useDataset';
import { useIsOnline } from '@/hooks/useMediaQuery';
import { usePwa } from '@/hooks/usePwa';
import { useRefunds } from '@/hooks/useRefunds';
import { useTheme } from '@/hooks/useTheme';
import { buildAnalysis } from '@/lib/analysis';
import { enrichEntries } from '@/lib/metrics';
import { ThemeProvider } from '@/theme-context';
import type { AlertItem, ViewId } from '@/types';

const DEFAULT_FILTER: FilterState = {
  region: 'ALL',
  monthFrom: 1,
  monthTo: 12,
  year: SEED_YEAR,
  metric: 'total',
  /** Domyślnie bez EXFX — ocena składu rejonu bez nieruchomości poza składem */
  includeExfx: false,
};

const FILTER_HIDDEN: ViewId[] = ['dane', 'czynnosci', 'ustawienia'];

export const App = () => {
  const { theme, preference, setPreference, toggleTheme } = useTheme();
  const dataset = useDataset();
  const activities = useActivityReports();
  const refundsStore = useRefunds();
  const online = useIsOnline();
  const pwa = usePwa();

  const [view, setView] = useState<ViewId>('dashboard');
  const [highlightEntryId, setHighlightEntryId] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterState>(() => ({
    ...DEFAULT_FILTER,
    year: dataset.years[0] ?? SEED_YEAR,
  }));

  const openAlertInTable = useCallback((alert: AlertItem) => {
    setFilter((current) => ({
      ...current,
      year: alert.year,
      monthFrom: Math.min(current.monthFrom, alert.month),
      monthTo: Math.max(current.monthTo, alert.month),
      region:
        current.region === 'ALL' || current.region === alert.region
          ? current.region
          : 'ALL',
    }));
    setHighlightEntryId(alert.entryId);
    setView('tabela');
  }, []);

  const analysisRows = useMemo(() => {
    const visible = applyExfxVisibility(dataset.entries, filter.includeExfx);
    return enrichEntries(visible);
  }, [dataset.entries, filter.includeExfx]);

  const analysis = useMemo(
    () => buildAnalysis(analysisRows, filter, dataset.thresholds),
    [analysisRows, dataset.thresholds, filter],
  );

  const updateFilter = useCallback((patch: Partial<FilterState>) => {
    setFilter((current) => ({ ...current, ...patch }));
  }, []);

  const resetFilter = useCallback(
    () => setFilter({ ...DEFAULT_FILTER, year: dataset.years[0] ?? SEED_YEAR }),
    [dataset.years],
  );

  const isDefaultFilter =
    filter.region === DEFAULT_FILTER.region &&
    filter.monthFrom === DEFAULT_FILTER.monthFrom &&
    filter.monthTo === DEFAULT_FILTER.monthTo &&
    filter.metric === DEFAULT_FILTER.metric &&
    filter.includeExfx === DEFAULT_FILTER.includeExfx;

  const months = analysis.rows.map((row) => row.month);
  const periodLabel =
    months.length === 0
      ? 'brak danych w wybranym zakresie'
      : `${MONTH_NAMES[Math.min(...months) - 1].toLowerCase()}–${MONTH_NAMES[Math.max(...months) - 1].toLowerCase()} ${filter.year} · ${
          filter.region === 'ALL' ? 'oba rejony' : REGION_LABELS[filter.region].toLowerCase()
        }`;

  const showRegionSplit = filter.region === 'ALL';
  const showFilters = !FILTER_HIDDEN.includes(view);

  return (
    <ThemeProvider
      theme={theme}
      preference={preference}
      setPreference={setPreference}
      toggleTheme={toggleTheme}
    >
      <div className="relative z-10 min-h-dvh pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-10">
        <Header
          periodLabel={periodLabel}
          online={online}
          installable={pwa.installable}
          onInstall={() => void pwa.promptInstall()}
        />

        <main
          className="mx-auto max-w-[1500px] space-y-5 px-3 py-5 sm:px-5 lg:px-8"
          style={{ paddingLeft: 'max(0.75rem, env(safe-area-inset-left))', paddingRight: 'max(0.75rem, env(safe-area-inset-right))' }}
        >
          <div className="hidden flex-wrap items-center justify-between gap-3 lg:flex">
            <TabNav active={view} onChange={setView} />
            <p className="text-xs text-ink-muted">
              {TABS.find((tab) => tab.id === view)?.label} · dane lokalne, bez backendu
            </p>
          </div>

          {showFilters ? (
            <FilterBar
              value={filter}
              years={dataset.years}
              onChange={updateFilter}
              onReset={resetFilter}
              isDefault={isDefaultFilter}
            />
          ) : null}

          {analysis.isEmpty && showFilters ? (
            <div className="card card-pad animate-fade-in text-center">
              <p className="text-sm font-medium text-ink">Brak danych w wybranym zakresie</p>
              <p className="mt-1 text-xs text-ink-muted">
                Zmień zakres miesięcy lub rejon, albo dodaj dane w zakładce „Dane”.
              </p>
            </div>
          ) : (
            <div key={view} className="animate-fade-up">
              {view === 'dashboard' ? (
                <DashboardView
                  analysis={analysis}
                  metric={filter.metric}
                  thresholds={dataset.thresholds}
                  showRegionSplit={showRegionSplit}
                  includeExfx={filter.includeExfx}
                  year={filter.year}
                  monthFrom={filter.monthFrom}
                  monthTo={filter.monthTo}
                  periodLabel={periodLabel}
                  sourceEntries={dataset.entries}
                  activityReports={activities.reports}
                  refunds={refundsStore.refunds}
                  onOpenAlertInTable={openAlertInTable}
                />
              ) : null}
              {view === 'tabela' ? (
                <DataTable
                  rows={analysis.rows}
                  region={filter.region}
                  includeExfx={filter.includeExfx}
                  highlightEntryId={highlightEntryId}
                  onHighlightHandled={() => setHighlightEntryId(null)}
                />
              ) : null}
              {view === 'dane' ? (
                <DataView
                  entries={dataset.entries}
                  defaultYear={filter.year}
                  onUpsert={dataset.upsertEntry}
                  onRemove={dataset.removeEntry}
                  onImport={dataset.importEntries}
                  onReset={dataset.resetToSeed}
                  activityReports={activities.reports}
                  onUpsertActivity={activities.upsertReport}
                  onRemoveActivity={activities.removeReport}
                  onImportActivities={activities.importReports}
                  onResetActivities={activities.resetToSeed}
                  refunds={refundsStore.refunds}
                  onUpsertRefund={refundsStore.upsertRefund}
                  onRemoveRefund={refundsStore.removeRefund}
                  onResetRefunds={refundsStore.resetToSeed}
                />
              ) : null}
              {view === 'czynnosci' ? (
                <ActivitiesView
                  reports={activities.reports}
                  byRegion={analysis.byRegion}
                  monthFrom={filter.monthFrom}
                  monthTo={filter.monthTo}
                  year={filter.year}
                />
              ) : null}
              {view === 'ustawienia' ? (
                <SettingsView
                  thresholds={dataset.thresholds}
                  onThresholdsChange={dataset.setThresholds}
                  standalone={pwa.installed}
                />
              ) : null}
            </div>
          )}

          <footer className="pt-2 text-center text-xs leading-relaxed text-ink-faint">
            Dane startowe: styczeń–listopad 2026, Rejon I i Rejon II. Wskaźniki i progi zgodne z raportem analitycznym.
            <br className="hidden sm:block" /> Wszystko liczone w przeglądarce — dane nie opuszczają urządzenia.
          </footer>
        </main>

        <MobileTabBar active={view} onChange={setView} />
        <IosInstallTip />
        <UpdateToast
          needRefresh={pwa.needRefresh}
          offlineReady={pwa.offlineReady}
          onApplyUpdate={() => void pwa.applyUpdate()}
          onDismissOfflineReady={pwa.dismissOfflineReady}
        />
      </div>
    </ThemeProvider>
  );
};
