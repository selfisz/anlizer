import {
  USTALENIE_MAJATKU_NAME,
  ZERO_DEPT_AMOUNT_NOTE,
  isCashImpactActivity,
  isWplataWierzycielowi,
  isZajecieActivity,
  regionKey,
  type EmployeeActivityReport,
} from '@/data/employees';
import { safeDivide } from '@/lib/stats';
import type { AggregateMetrics, RegionId } from '@/types';

/** Typ czynności bez wpływu na kasę — zliczony w rejonie. */
export interface NonCashActivityRow {
  name: string;
  count: number;
  /** Ustalenie majątku — rozcieńcza średnią na czynność. */
  dilutes: boolean;
  /**
   * Wpłata wierzycielowi: poza systemem, niepełne kwoty —
   * tylko sztuka, zero zł rejonowych (prowizyjne/RAZEM/bezprowizyjne).
   */
  zeroDeptAmount: boolean;
  /** Krótka etykieta UI (np. „0 zł · poza sys.”) albo null. */
  note: string | null;
}

export interface CommissionPerActivityRow {
  region: RegionId;
  employees: number;
  /** Prowizyjne z serii finansowych (zł). */
  commission: number;
  /** RAZEM = prowizyjne + bezprowizyjne. */
  totalPayments: number;
  activityTotal: number;
  cashTotal: number;
  zajeciaTotal: number;
  nonCashTotal: number;
  /** prowizyjne ÷ wszystkie czynności */
  plnPerActivity: number;
  /** prowizyjne ÷ tylko zajęcia (nazwa zawiera „zajęcie”) */
  plnPerZajecie: number;
  /** prowizyjne ÷ koszyk kasowy (dla kontekstu) */
  plnPerCash: number;
  /** Top czynności bez wpływu na kasę (malejąco). */
  nonCashTop: NonCashActivityRow[];
}

const emptyRow = (region: RegionId): Omit<CommissionPerActivityRow, 'commission' | 'totalPayments' | 'plnPerActivity' | 'plnPerZajecie' | 'plnPerCash'> => ({
  region,
  employees: 0,
  activityTotal: 0,
  cashTotal: 0,
  zajeciaTotal: 0,
  nonCashTotal: 0,
  nonCashTop: [],
});

const isDiluting = (name: string): boolean => name === USTALENIE_MAJATKU_NAME;

const nonCashNote = (name: string): string | null => {
  if (isWplataWierzycielowi(name)) return ZERO_DEPT_AMOUNT_NOTE;
  if (name === USTALENIE_MAJATKU_NAME) return 'rozcieńcza';
  return null;
};

/**
 * Most warstwowy: prowizyjne rejonu ÷ liczby czynności.
 * Nie jest wyceną pojedynczej czynności — pokazuje, jak „rozcieńczają” średnią
 * ustalenia majątku oraz wpłaty wierzycielowi (te drugie: 0 zł rejonowych, poza sys.).
 */
export const buildCommissionPerActivity = (
  r1: AggregateMetrics,
  r2: AggregateMetrics,
  activityReports: EmployeeActivityReport[] = [],
  nonCashLimit = 5,
): { R1: CommissionPerActivityRow; R2: CommissionPerActivityRow } => {
  const buckets: Record<RegionId, ReturnType<typeof emptyRow> & { nonCashCounts: Map<string, number> }> = {
    R1: { ...emptyRow('R1'), nonCashCounts: new Map() },
    R2: { ...emptyRow('R2'), nonCashCounts: new Map() },
  };

  for (const emp of activityReports) {
    if (emp.region !== 'R1' && emp.region !== 'R2') continue;
    const bucket = buckets[regionKey(emp.region) as RegionId];
    bucket.employees += 1;
    for (const row of emp.activities) {
      bucket.activityTotal += row.count;
      if (isCashImpactActivity(row.name)) {
        bucket.cashTotal += row.count;
      } else {
        bucket.nonCashTotal += row.count;
        bucket.nonCashCounts.set(row.name, (bucket.nonCashCounts.get(row.name) ?? 0) + row.count);
      }
      if (isZajecieActivity(row.name)) {
        bucket.zajeciaTotal += row.count;
      }
    }
  }

  const finish = (region: RegionId, finance: AggregateMetrics): CommissionPerActivityRow => {
    const b = buckets[region];
    const nonCashTop: NonCashActivityRow[] = [...b.nonCashCounts.entries()]
      .map(([name, count]) => ({
        name,
        count,
        dilutes: isDiluting(name),
        zeroDeptAmount: isWplataWierzycielowi(name),
        note: nonCashNote(name),
      }))
      .sort((a, c) => c.count - a.count || a.name.localeCompare(c.name, 'pl'))
      .slice(0, nonCashLimit);

    return {
      region,
      employees: b.employees,
      commission: finance.commission,
      totalPayments: finance.total,
      activityTotal: b.activityTotal,
      cashTotal: b.cashTotal,
      zajeciaTotal: b.zajeciaTotal,
      nonCashTotal: b.nonCashTotal,
      plnPerActivity: safeDivide(finance.commission, b.activityTotal),
      plnPerZajecie: safeDivide(finance.commission, b.zajeciaTotal),
      plnPerCash: safeDivide(finance.commission, b.cashTotal),
      nonCashTop,
    };
  };

  return {
    R1: finish('R1', r1),
    R2: finish('R2', r2),
  };
};
