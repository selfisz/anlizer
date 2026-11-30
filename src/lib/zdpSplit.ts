import {
  EXFX_ZDP_LINES,
  type ExfxZdpLine,
} from '@/data/exfx';
import type { RegionId } from '@/types';

/**
 * Rozbicie ZDP na wpłaty vs zwroty — best-effort.
 *
 * Pełne serie miesięczne mają tylko agregat `transfers` (bez linii).
 * Jedyny pewny podział jest dla linii EXFX (zdigitalizowane notatki).
 * Pozostałe ZDP = niepewne — śr. przelew i zwroty/przelew liczone na całym ZDP.
 */

export type ZdpLineKind = 'payment' | 'refund' | 'mixed';

export const classifyExfxZdpLine = (line: ExfxZdpLine): ZdpLineKind => {
  let hasPayment = false;
  let hasRefund = false;
  for (const amount of line.amounts) {
    if (amount.kind === 'ZWROT') hasRefund = true;
    else hasPayment = true;
  }
  if (hasPayment && hasRefund) return 'mixed';
  if (hasRefund) return 'refund';
  return 'payment';
};

export interface KnownExfxZdpSplit {
  region: RegionId | 'ALL';
  year: number;
  monthFrom: number;
  monthTo: number;
  /** Linie EXFX wyłącznie z kwotą ZWROT. */
  refundOnly: number;
  /** Linie EXFX wyłącznie prowizyjne/bezprowizyjne. */
  paymentOnly: number;
  /** Linie EXFX z mieszanką (np. BEZPROWIZYJNIE + ZWROT). */
  mixed: number;
  totalExfxLines: number;
  /**
   * true = poza EXFX nie ma rozbicia liniowego ZDP w modelu danych.
   * Śr. przelew / zwroty-na-przelew pozostają dwuznaczne.
   */
  compositionSplitUnknown: true;
}

export const knownExfxZdpSplit = (
  year: number,
  monthFrom: number,
  monthTo: number,
  region: RegionId | 'ALL' = 'ALL',
  lines: ExfxZdpLine[] = EXFX_ZDP_LINES,
): KnownExfxZdpSplit => {
  const filtered = lines.filter(
    (line) =>
      line.year === year &&
      line.month >= monthFrom &&
      line.month <= monthTo &&
      (region === 'ALL' || line.region === region),
  );
  let refundOnly = 0;
  let paymentOnly = 0;
  let mixed = 0;
  for (const line of filtered) {
    const kind = classifyExfxZdpLine(line);
    if (kind === 'refund') refundOnly += 1;
    else if (kind === 'payment') paymentOnly += 1;
    else mixed += 1;
  }
  return {
    region,
    year,
    monthFrom,
    monthTo,
    refundOnly,
    paymentOnly,
    mixed,
    totalExfxLines: filtered.length,
    compositionSplitUnknown: true,
  };
};
