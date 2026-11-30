import {
  cashImpactBreakdown,
  regionCashSummaries,
  type EmployeeActivityReport,
  type EmployeeRegion,
} from '@/data/employees';
import { workingDaysInMonth } from '@/lib/calendar';
import { enrichEntries, filterRows } from '@/lib/metrics';
import type { MonthEntry, RegionId } from '@/types';

export interface OperationalLoadMonthRow {
  year: number;
  month: number;
  monthLabel: string;
  monthShort: string;
  workingDays: number;
  region: RegionId;
  transfers: number;
  transfersPerWorkingDay: number;
  totalPerWorkingDay: number;
  incomplete: boolean;
}

export interface OperationalLoadPersonRow {
  code: string;
  region: EmployeeRegion;
  cash: number;
  total: number;
  /** Czynności kasowe / osobę — snapshot I–XI (brak dat dziennych w seedzie). */
  cashPerPersonPeriod: number;
}

export interface OperationalLoadReport {
  year: number;
  monthFrom: number;
  monthTo: number;
  /** Suma dni roboczych w zakresie (unikalne miesiące, nie × rejon). */
  workingDaysInPeriod: number;
  months: OperationalLoadMonthRow[];
  byRegion: Record<
    RegionId,
    {
      transfers: number;
      transfersPerWorkingDay: number;
      avgTransfersPerWorkingDay: number;
      cashActivities: number;
      employees: number;
      cashPerEmployee: number;
    }
  >;
  persons: OperationalLoadPersonRow[];
  limitations: string[];
}

/**
 * Obciążenie operacyjne: ZDP / dzień roboczy (kalendarz PL) + czynności kasowe / osobę.
 * Kalendarz istnieje (`workingDaysInMonth`); czynności bez dat dziennych — tylko na okres seeda.
 */
export const buildOperationalLoad = (
  sourceEntries: MonthEntry[],
  activityReports: EmployeeActivityReport[],
  year: number,
  monthFrom: number,
  monthTo: number,
): OperationalLoadReport => {
  const rows = filterRows(enrichEntries(sourceEntries), {
    year,
    monthFrom,
    monthTo,
    region: 'ALL',
  });

  const months: OperationalLoadMonthRow[] = rows.map((r) => ({
    year: r.year,
    month: r.month,
    monthLabel: r.monthLabel,
    monthShort: r.monthShort,
    workingDays: r.workingDays,
    region: r.region,
    transfers: r.transfers,
    transfersPerWorkingDay: r.transfersPerWorkingDay,
    totalPerWorkingDay: r.totalPerWorkingDay,
    incomplete: Boolean(r.incomplete),
  }));

  const uniqueMonths = [...new Set(rows.map((r) => r.month))].sort((a, b) => a - b);
  const workingDaysInPeriod = uniqueMonths.reduce(
    (sum, m) => sum + workingDaysInMonth(year, m),
    0,
  );

  const regionAgg = (region: RegionId) => {
    const regionRows = rows.filter((r) => r.region === region);
    const transfers = regionRows.reduce((s, r) => s + r.transfers, 0);
    const wdSum = regionRows.reduce((s, r) => s + r.workingDays, 0);
    const cashSummary = regionCashSummaries(activityReports).find((c) => c.key === region);
    const employees = cashSummary?.employees ?? 0;
    const cashActivities = cashSummary?.cash ?? 0;
    return {
      transfers,
      transfersPerWorkingDay: wdSum > 0 ? transfers / wdSum : 0,
      avgTransfersPerWorkingDay:
        regionRows.length > 0
          ? regionRows.reduce((s, r) => s + r.transfersPerWorkingDay, 0) / regionRows.length
          : 0,
      cashActivities,
      employees,
      cashPerEmployee: employees > 0 ? cashActivities / employees : 0,
    };
  };

  const persons: OperationalLoadPersonRow[] = activityReports
    .filter((e) => e.region === 'R1' || e.region === 'R2')
    .map((emp) => {
      const b = cashImpactBreakdown(emp);
      return {
        code: emp.code,
        region: emp.region,
        cash: b.cash,
        total: b.total,
        cashPerPersonPeriod: b.cash,
      };
    })
    .sort((a, b) => b.cash - a.cash || a.code.localeCompare(b.code, 'pl'));

  return {
    year,
    monthFrom,
    monthTo,
    workingDaysInPeriod,
    months,
    byRegion: { R1: regionAgg('R1'), R2: regionAgg('R2') },
    persons,
    limitations: [
      'ZDP/dzień roboczy: kalendarz PL (pon.–pt. bez świąt) — oddziela efekt kalendarza od egzekucji.',
      'Czynności kasowe / osobę: snapshot I–XI bez dat dziennych — nie da się policzyć „na dzień roboczy” w warstwie B.',
      'Listopad oznaczony jako niepełny — ZDP/dzień w tym miesiącu może być zaniżony.',
    ],
  };
};
