import { useCallback, useEffect, useMemo, useState } from 'react';
import type { MonthEntry, ThresholdConfig } from '@/types';
import { createSeedData } from '@/data/seed';
import { enrichEntries, sortEntries } from '@/lib/metrics';
import { clearEntries, loadEntries, loadThresholds, saveEntries, saveThresholds } from '@/lib/storage';

const entryId = (entry: Pick<MonthEntry, 'region' | 'year' | 'month'>): string =>
  `${entry.region}-${entry.year}-${String(entry.month).padStart(2, '0')}`;

export const useDataset = () => {
  const [entries, setEntries] = useState<MonthEntry[]>(() => loadEntries());
  const [thresholds, setThresholds] = useState<ThresholdConfig>(() => loadThresholds());

  useEffect(() => {
    saveEntries(entries);
  }, [entries]);

  useEffect(() => {
    saveThresholds(thresholds);
  }, [thresholds]);

  /** Dodaje lub nadpisuje miesiąc — klucz to rejon + rok + miesiąc. */
  const upsertEntry = useCallback((entry: MonthEntry) => {
    const normalized: MonthEntry = { ...entry, id: entryId(entry) };
    setEntries((current) => {
      const without = current.filter((item) => item.id !== normalized.id);
      return sortEntries([...without, normalized]);
    });
  }, []);

  const removeEntry = useCallback((id: string) => {
    setEntries((current) => current.filter((entry) => entry.id !== id));
  }, []);

  /** Import: `replace` czyści zbiór, `merge` nadpisuje pokrywające się miesiące. */
  const importEntries = useCallback((incoming: MonthEntry[], mode: 'merge' | 'replace') => {
    setEntries((current) => {
      if (mode === 'replace') return sortEntries(incoming);
      const map = new Map(current.map((entry) => [entry.id, entry]));
      for (const entry of incoming) map.set(entry.id, entry);
      return sortEntries([...map.values()]);
    });
  }, []);

  const resetToSeed = useCallback(() => {
    clearEntries();
    setEntries(createSeedData());
  }, []);

  const rows = useMemo(() => enrichEntries(entries), [entries]);

  const years = useMemo(
    () => [...new Set(entries.map((entry) => entry.year))].sort((a, b) => b - a),
    [entries],
  );

  return {
    entries,
    rows,
    years,
    thresholds,
    setThresholds,
    upsertEntry,
    removeEntry,
    importEntries,
    resetToSeed,
  };
};
