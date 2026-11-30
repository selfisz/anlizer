import {
  regionCashSummaries,
  type EmployeeActivityReport,
  type RegionCashSummary,
} from '@/data/employees';
import { safeDivide } from '@/lib/stats';
import type { AggregateMetrics, RegionId } from '@/types';

export interface RegionAverages {
  region: RegionId;
  employees: number;
  /** Czynności kasowe na osobę (koszyk kasowy / osoby w rejonie). */
  cashPerPerson: number;
  /** Wszystkie czynności na osobę. */
  activitiesPerPerson: number;
  /** Prowizyjne na osobę (zł). */
  commissionPerPerson: number;
  /** Bezprowizyjne na osobę (zł). */
  noCommissionPerPerson: number;
  /** Zwroty na osobę (zł). */
  refundsPerPerson: number;
  /** Stopa zwrotów z serii finansowych. */
  refundRate: number;
  /** Udział bezprowizyjnych z serii finansowych. */
  noCommissionShare: number;
  /**
   * Przybliżone prowizyjne na jedną czynność kasową rejonu (zł / szt.).
   * Warstwa finansowa / warstwa czynności — nie jest wartością pojedynczej czynności.
   */
  commissionPerCashActivity: number;
  cashTotal: number;
  cashShare: number;
}

const toAverages = (cash: RegionCashSummary, finance: AggregateMetrics): RegionAverages => {
  const employees = Math.max(1, cash.employees);
  return {
    region: cash.key as RegionId,
    employees: cash.employees,
    cashPerPerson: safeDivide(cash.cash, employees),
    activitiesPerPerson: safeDivide(cash.total, employees),
    commissionPerPerson: safeDivide(finance.commission, employees),
    noCommissionPerPerson: safeDivide(finance.noCommission, employees),
    refundsPerPerson: safeDivide(finance.refunds, employees),
    refundRate: finance.refundRate,
    noCommissionShare: finance.noCommissionShare,
    commissionPerCashActivity: safeDivide(finance.commission, cash.cash),
    cashTotal: cash.cash,
    cashShare: cash.cashShare,
  };
};

/** Średnie rejonowe: czynności kasowe na osobę + prowizyjne/bezprowizyjne/zwroty. */
export const buildRegionAverages = (
  r1: AggregateMetrics,
  r2: AggregateMetrics,
  activityReports?: EmployeeActivityReport[],
): { R1: RegionAverages; R2: RegionAverages } => {
  const summaries = regionCashSummaries(activityReports);
  const byKey = {
    R1: summaries.find((s) => s.key === 'R1')!,
    R2: summaries.find((s) => s.key === 'R2')!,
  };
  return {
    R1: toAverages(byKey.R1, r1),
    R2: toAverages(byKey.R2, r2),
  };
};
