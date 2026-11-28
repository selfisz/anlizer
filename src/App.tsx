import { useCallback, useMemo, useState } from 'react';
import { FilterBar } from '@/components/FilterBar';
import type { FilterState } from '@/components/FilterBar';
import { DataTable } from '@/components/DataTable';
import { Header } from '@/components/layout/Header';
import { MobileTabBar, TABS, TabNav } from '@/components/layout/TabNav';
import { UpdateToast } from '@/components/layout/UpdateToast';
import { ChartsView } from '@/components/views/ChartsView';
import { DashboardView } from '@/components/views/DashboardView';
import { DataView } from '@/components/views/DataView';
import { MONTH_NAMES, REGION_LABELS, SEED_YEAR } from '@/data/seed';
import { useDataset } from '@/hooks/useDataset';
import { useIsOnline } from '@/hooks/useMediaQuery';
import { usePwa } from '@/hooks/usePwa';
import { useTheme } from '@/hooks/useTheme';
import { buildAnalysis } from '@/lib/analysis';
import { ThemeProvider } from '@/theme-context';
import type { ViewId } from '@/types';

const DEFAULT_FILTER: FilterState = {
  region: 'ALL',
  monthFrom: 1,
  monthTo: 12,
  year: SEED_YEAR,
  metric: 'total',
};

export const App = () => {
  const { theme, toggleTheme } = useTheme();
  const dataset = useDataset();
  const online = useIsOnline();
  const pwa = usePwa();

  const [view, setView] = useState<ViewId>('dashboard');
  const [filter, setFilter] = useState<FilterState>(() => ({
    ...DEFAULT_FILTER,
    year: dataset.years[0] ?? SEED_YEAR,
  }));

  const analysis = useMemo(
    () => buildAnalysis(dataset.rows, filter, dataset.thresholds),
    [dataset.rows, dataset.thresholds, filter],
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
    filter.metric === DEFAULT_FILTER.metric;

  const months = analysis.rows.map((row) => row.month);
  const periodLabel =
    months.length === 0
      ? 'brak danych w wybranym zakresie'
      : `${MONTH_NAMES[Math.min(...months) - 1].toLowerCase()}–${MONTH_NAMES[Math.max(...months) - 1].toLowerCase()} ${filter.year} · ${
          filter.region === 'ALL' ? 'oba rejony' : REGION_LABELS[filter.region].toLowerCase()
        }`;

  const showRegionSplit = filter.region === 'ALL';

  return (
    <ThemeProvider theme={theme} toggleTheme={toggleTheme}>
      <div className="relative z-10 min-h-dvh pb-24 lg:pb-10">
        <Header
          periodLabel={periodLabel}
          online={online}
          installable={pwa.installable}
          onInstall={() => void pwa.promptInstall()}
        />

        <main className="mx-auto max-w-[1500px] space-y-5 px-3 py-5 sm:px-5 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <TabNav active={view} onChange={setView} />
            <p className="hidden text-xs text-ink-muted lg:block">
              {TABS.find((tab) => tab.id === view)?.label} · dane lokalne, bez backendu
            </p>
          </div>

          {view !== 'dane' ? (
            <FilterBar
              value={filter}
              years={dataset.years}
              onChange={updateFilter}
              onReset={resetFilter}
              isDefault={isDefaultFilter}
            />
          ) : null}

          {analysis.isEmpty && view !== 'dane' ? (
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
                />
              ) : null}
              {view === 'wykresy' ? <ChartsView analysis={analysis} showRegionSplit={showRegionSplit} /> : null}
              {view === 'tabela' ? <DataTable rows={analysis.rows} region={filter.region} /> : null}
              {view === 'dane' ? (
                <DataView
                  entries={dataset.entries}
                  defaultYear={filter.year}
                  thresholds={dataset.thresholds}
                  onUpsert={dataset.upsertEntry}
                  onRemove={dataset.removeEntry}
                  onImport={dataset.importEntries}
                  onReset={dataset.resetToSeed}
                  onThresholdsChange={dataset.setThresholds}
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
