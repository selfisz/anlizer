import { regionCashSummaries, type EmployeeActivityReport } from '@/data/employees';
import { REGION_SHORT } from '@/data/seed';
import { formatCurrency, formatPercent, formatSignedNumber } from '@/lib/format';
import type { AggregateMetrics, AlertItem, RegionId } from '@/types';

/**
 * Alert „rozjazd warstw” (§5.6): udział kasowy ↑ a prowizyjne ↓ (lub odwrotnie)
 * względem drugiej jednostki — dziś między rejonami (czynności = snapshot I–XI).
 * Bez miesięcznych czynności nie da się zrobić reguły czasowej MoM.
 */

export interface LayerMismatchSignal {
  id: string;
  severity: 'warn' | 'alert';
  title: string;
  body: string;
  cashLeader: RegionId;
  commissionLeader: RegionId;
  cashShareGapPp: number;
  commissionGap: number;
}

export const detectLayerMismatch = (
  r1: AggregateMetrics,
  r2: AggregateMetrics,
  activityReports: EmployeeActivityReport[],
  opts: { cashShareGapPp?: number; commissionGapRatio?: number } = {},
): LayerMismatchSignal | null => {
  const minCashGap = opts.cashShareGapPp ?? 5;
  const minCommissionRatio = opts.commissionGapRatio ?? 0.05;

  const cash = regionCashSummaries(activityReports);
  const cashR1 = cash.find((c) => c.key === 'R1');
  const cashR2 = cash.find((c) => c.key === 'R2');
  if (!cashR1 || !cashR2 || cashR1.employees === 0 || cashR2.employees === 0) return null;
  if (r1.months === 0 || r2.months === 0) return null;

  const cashShareGap = cashR1.cashShare - cashR2.cashShare;
  const commissionGap = r1.commission - r2.commission;
  const commissionBase = Math.max(r1.commission, r2.commission, 1);
  const commissionRatio = Math.abs(commissionGap) / commissionBase;

  const cashLeader: RegionId = cashShareGap >= 0 ? 'R1' : 'R2';
  const commissionLeader: RegionId = commissionGap >= 0 ? 'R1' : 'R2';

  // Rozjazd: lider koszyka ≠ lider prowizyjnych, przy materialnych lukach.
  if (cashLeader === commissionLeader) return null;
  if (Math.abs(cashShareGap) < minCashGap) return null;
  if (commissionRatio < minCommissionRatio) return null;

  const severity: 'warn' | 'alert' =
    Math.abs(cashShareGap) >= 10 && commissionRatio >= 0.1 ? 'alert' : 'warn';

  return {
    id: 'layer-mismatch-regions',
    severity,
    title: 'Rozjazd warstw: koszyk kasowy ≠ prowizyjne',
    body: `${REGION_SHORT[cashLeader]} ma wyższy udział kasowy (${formatPercent(cashLeader === 'R1' ? cashR1.cashShare : cashR2.cashShare, 1)} vs ${formatPercent(cashLeader === 'R1' ? cashR2.cashShare : cashR1.cashShare, 1)}, Δ ${formatSignedNumber(Math.abs(cashShareGap), 1)} pp), ale ${REGION_SHORT[commissionLeader]} wygrywa prowizyjnymi (${formatCurrency(commissionLeader === 'R1' ? r1.commission : r2.commission, 0)} vs ${formatCurrency(commissionLeader === 'R1' ? r2.commission : r1.commission, 0)}). Nie karaj rejonu za % koszyka ani nie nagradzaj samym RAZEM — to dwa modele.`,
    cashLeader,
    commissionLeader,
    cashShareGapPp: cashShareGap,
    commissionGap,
  };
};

/** Mapuje sygnał na AlertItem (bez deep-linku do miesiąca — to snapshot warstw). */
export const layerMismatchToAlert = (signal: LayerMismatchSignal): AlertItem => ({
  id: signal.id,
  region: signal.commissionLeader,
  monthLabel: 'Warstwy · I–XI',
  severity: signal.severity,
  metric: 'Rozjazd warstw',
  value: `${REGION_SHORT[signal.cashLeader]} kasowy / ${REGION_SHORT[signal.commissionLeader]} zł`,
  threshold: 'lider koszyka ≠ lider prowizyjnych',
  note: signal.body,
  entryId: '',
  year: 0,
  month: 0,
  priorMonths: [],
});
