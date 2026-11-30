import {
  cashImpactBreakdown,
  isCashImpactActivity,
  type EmployeeActivityReport,
} from '@/data/employees';
import type { AggregateMetrics, RegionId } from '@/types';

/**
 * P2.2 — zł na czynność / osobę.
 *
 * Brak klucza join (osoba × miesiąc × typ × zł) w danych źródłowych.
 * Jedyny możliwy most: prowizyjne rejonu / sztuki koszyka kasowego — to przybliżenie
 * warstwowe, NIE atrybucja. Eksponujemy jako stub z jawnym limitem.
 */

export const ACTIVITY_VALUE_LIMITATION =
  'Brak zł na czynność w źródle. Most warstwowy: prowizyjne rejonu ÷ sztuki kasowe (bez wpłat wierzycielowi — poza sys., 0 zł rejonowych). To nie jest wycena typu ani osoby.';

export interface PersonValueStub {
  code: string;
  region: RegionId | null;
  cashCount: number;
  /** null gdy brak rejonu lub brak prowizyjnych / kasowych w rejonie */
  approxCommissionPln: number | null;
  /** approxCommissionPln / cashCount */
  approxPlnPerCash: number | null;
  limitation: string;
}

export interface ActivityTypeValueStub {
  name: string;
  cashImpact: boolean;
  count: number;
  /** Tylko dla kasowych — udział w koszyku × prowizyjne rejonu (heuristic) */
  approxCommissionPln: number | null;
  limitation: string;
}

export const regionBridgeRate = (
  regionAgg: AggregateMetrics | undefined,
  cashCount: number,
): number | null => {
  if (!regionAgg || cashCount <= 0 || regionAgg.commission <= 0) return null;
  return regionAgg.commission / cashCount;
};

/** Stub zł ≈ na osobę: cashCount × (prowizyjne rejonu / cashCount rejonu). */
export const personValueStubs = (
  reports: EmployeeActivityReport[],
  byRegion: Record<RegionId, AggregateMetrics>,
): PersonValueStub[] => {
  const regionCash = { R1: 0, R2: 0 };
  for (const emp of reports) {
    if (emp.region !== 'R1' && emp.region !== 'R2') continue;
    regionCash[emp.region] += cashImpactBreakdown(emp).cash;
  }

  return reports.map((emp) => {
    const cashCount = cashImpactBreakdown(emp).cash;
    if (emp.region !== 'R1' && emp.region !== 'R2') {
      return {
        code: emp.code,
        region: null,
        cashCount,
        approxCommissionPln: null,
        approxPlnPerCash: null,
        limitation: ACTIVITY_VALUE_LIMITATION,
      };
    }
    const rate = regionBridgeRate(byRegion[emp.region], regionCash[emp.region]);
    const approx = rate === null ? null : rate * cashCount;
    return {
      code: emp.code,
      region: emp.region,
      cashCount,
      approxCommissionPln: approx,
      approxPlnPerCash: rate,
      limitation: ACTIVITY_VALUE_LIMITATION,
    };
  });
};

/** Stub zł ≈ na typ czynności w rejonie (tylko koszyk kasowy). */
export const activityTypeValueStubs = (
  reports: EmployeeActivityReport[],
  region: RegionId,
  regionAgg: AggregateMetrics,
): ActivityTypeValueStub[] => {
  const pool = reports.filter((e) => e.region === region);
  const totals = new Map<string, number>();
  let cashTotal = 0;
  for (const emp of pool) {
    for (const row of emp.activities) {
      totals.set(row.name, (totals.get(row.name) ?? 0) + row.count);
      if (isCashImpactActivity(row.name)) cashTotal += row.count;
    }
  }
  const rate = regionBridgeRate(regionAgg, cashTotal);
  return [...totals.entries()]
    .map(([name, count]) => {
      const cash = isCashImpactActivity(name);
      return {
        name,
        cashImpact: cash,
        count,
        approxCommissionPln: cash && rate !== null ? rate * count : null,
        limitation: ACTIVITY_VALUE_LIMITATION,
      };
    })
    .sort((a, b) => (b.approxCommissionPln ?? -1) - (a.approxCommissionPln ?? -1) || b.count - a.count);
};
