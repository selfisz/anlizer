import { useCallback, useEffect, useState } from 'react';
import {
  EMPLOYEE_REPORTS,
  type EmployeeActivityReport,
} from '@/data/employees';
import {
  clearActivityReports,
  loadActivityReports,
  saveActivityReports,
} from '@/lib/storage';

const cloneSeed = (): EmployeeActivityReport[] =>
  EMPLOYEE_REPORTS.map((r) => ({
    ...r,
    activities: r.activities.map((a) => ({ ...a, byMonth: a.byMonth ? { ...a.byMonth } : undefined })),
  }));

const normalizeTotal = (report: EmployeeActivityReport): EmployeeActivityReport => {
  const activities = report.activities.map((a) => ({ ...a }));
  const total = activities.reduce((s, a) => s + a.count, 0);
  return { ...report, activities, total };
};

export const useActivityReports = () => {
  const [reports, setReports] = useState<EmployeeActivityReport[]>(() => loadActivityReports());

  useEffect(() => {
    saveActivityReports(reports);
  }, [reports]);

  const upsertReport = useCallback((report: EmployeeActivityReport) => {
    const normalized = normalizeTotal(report);
    setReports((current) => {
      const without = current.filter((r) => r.code !== normalized.code);
      return [...without, normalized].sort((a, b) => a.code.localeCompare(b.code, 'pl'));
    });
  }, []);

  const removeReport = useCallback((code: string) => {
    setReports((current) => current.filter((r) => r.code !== code));
  }, []);

  /** merge = nadpisz po kodzie; replace = cały zbiór */
  const importReports = useCallback(
    (incoming: EmployeeActivityReport[], mode: 'merge' | 'replace') => {
      const normalized = incoming.map(normalizeTotal);
      setReports((current) => {
        if (mode === 'replace') {
          return [...normalized].sort((a, b) => a.code.localeCompare(b.code, 'pl'));
        }
        const map = new Map(current.map((r) => [r.code, r]));
        for (const row of normalized) {
          const existing = map.get(row.code);
          if (!existing) {
            map.set(row.code, row);
            continue;
          }
          // Scal czynności: łącz byMonth i sumuj count
          const actMap = new Map(existing.activities.map((a) => [a.name, { ...a }]));
          for (const act of row.activities) {
            const prev = actMap.get(act.name);
            if (!prev) {
              actMap.set(act.name, { ...act });
              continue;
            }
            if (act.byMonth || prev.byMonth) {
              const byMonth = { ...(prev.byMonth ?? {}) };
              if (act.byMonth) {
                for (const [m, v] of Object.entries(act.byMonth)) {
                  const key = Number(m);
                  byMonth[key] = (byMonth[key] ?? 0) + (v ?? 0);
                }
              } else {
                // brak miesięcy w imporcie — dodaj do count bez byMonth
              }
              const monthSum = Object.values(byMonth).reduce<number>((s, v) => s + (v ?? 0), 0);
              actMap.set(act.name, {
                name: act.name,
                count: act.byMonth ? monthSum : prev.count + act.count,
                byMonth: Object.keys(byMonth).length > 0 ? byMonth : prev.byMonth,
              });
            } else {
              actMap.set(act.name, { name: act.name, count: prev.count + act.count });
            }
          }
          const activities = [...actMap.values()];
          map.set(row.code, {
            ...existing,
            ...row,
            activities,
            total: activities.reduce((s, a) => s + a.count, 0),
          });
        }
        return [...map.values()].sort((a, b) => a.code.localeCompare(b.code, 'pl'));
      });
    },
    [],
  );

  const resetToSeed = useCallback(() => {
    clearActivityReports();
    setReports(cloneSeed());
  }, []);

  return {
    reports,
    upsertReport,
    removeReport,
    importReports,
    resetToSeed,
  };
};
