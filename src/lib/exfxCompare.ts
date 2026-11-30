import { applyExfxVisibility } from '@/data/exfx';
import { aggregate, enrichEntries, filterRows } from '@/lib/metrics';
import type { AggregateMetrics, MonthEntry, RegionId } from '@/types';

export interface ExfxSideBySideRegion {
  region: RegionId;
  withExfx: AggregateMetrics;
  withoutExfx: AggregateMetrics;
  /** Delta prowizyjnych: z EXFX − bez EXFX (wkład EXFX w zł). */
  commissionDelta: number;
  /** Delta stopy zwrotów (pp). */
  refundRateDeltaPp: number;
  refundsDelta: number;
  transfersDelta: number;
}

/**
 * Porównanie agregatów „skład (bez EXFX)” vs „z EXFX” w tym samym zakresie miesięcy.
 * Materializuje distorsję (P1.3) bez polegania wyłącznie na toggle.
 */
export const buildExfxSideBySide = (
  sourceEntries: MonthEntry[],
  year: number,
  monthFrom: number,
  monthTo: number,
): { R1: ExfxSideBySideRegion; R2: ExfxSideBySideRegion } => {
  const period = { year, monthFrom, monthTo, region: 'ALL' as const };

  const withRows = filterRows(enrichEntries(applyExfxVisibility(sourceEntries, true)), period);
  const withoutRows = filterRows(enrichEntries(applyExfxVisibility(sourceEntries, false)), period);

  const one = (region: RegionId): ExfxSideBySideRegion => {
    const withExfx = aggregate(
      withRows.filter((r) => r.region === region),
      region,
    );
    const withoutExfx = aggregate(
      withoutRows.filter((r) => r.region === region),
      region,
    );
    return {
      region,
      withExfx,
      withoutExfx,
      commissionDelta: withExfx.commission - withoutExfx.commission,
      refundRateDeltaPp: withExfx.refundRate - withoutExfx.refundRate,
      refundsDelta: withExfx.refunds - withoutExfx.refunds,
      transfersDelta: withExfx.transfers - withoutExfx.transfers,
    };
  };

  return { R1: one('R1'), R2: one('R2') };
};
