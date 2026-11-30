import type { AggregateMetrics, RegionId } from '@/types';
import { REGION_SHORT } from '@/data/seed';

/** P2.5 — dwa modele biznesowe bez wspólnego rankingu. */
export type KpiPerspectiveId = 'paymentCount' | 'unitValue';

export interface KpiPerspective {
  id: KpiPerspectiveId;
  /** Unika słowa „wolumen” — preferencje domenowe */
  label: string;
  hint: string;
  metricLabel: string;
  r1Value: number;
  r2Value: number;
  leader: RegionId;
  format: 'count' | 'currency';
}

export const buildKpiPerspectives = (
  r1: AggregateMetrics,
  r2: AggregateMetrics,
): KpiPerspective[] => {
  const countLeader: RegionId = r1.transfers >= r2.transfers ? 'R1' : 'R2';
  const unitLeader: RegionId = r1.avgTransfer >= r2.avgTransfer ? 'R1' : 'R2';

  return [
    {
      id: 'paymentCount',
      label: 'Perspektywa: liczba wpłat',
      hint: 'Rejon „ilościowy” — więcej przelewów (ZDP). Nie mylić z prowizyjnymi.',
      metricLabel: 'Przelewy (ZDP)',
      r1Value: r1.transfers,
      r2Value: r2.transfers,
      leader: countLeader,
      format: 'count',
    },
    {
      id: 'unitValue',
      label: 'Perspektywa: wartość jednostkowa',
      hint: 'Rejon „wartościowy” — wyższa średnia RAZEM / ZDP (ZDP może zawierać zwroty).',
      metricLabel: 'Śr. przelew',
      r1Value: r1.avgTransfer,
      r2Value: r2.avgTransfer,
      leader: unitLeader,
      format: 'currency',
    },
  ];
};

export const perspectivesDisagree = (perspectives: KpiPerspective[]): boolean =>
  perspectives.length >= 2 && perspectives[0].leader !== perspectives[1].leader;

export const perspectiveLeaderLabel = (region: RegionId): string => REGION_SHORT[region];
