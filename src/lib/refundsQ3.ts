import { MONTH_NAMES, MONTH_SHORT } from '@/data/seed';
import { enrichEntries, filterRows } from '@/lib/metrics';
import type { MonthEntry, RefundRecord, RegionId } from '@/types';

export interface RefundsQ3MonthBucket {
  month: number;
  monthLabel: string;
  monthShort: string;
  /** Agregat z serii miesięcznej (MonthEntry.refunds). */
  seriesAmount: number;
  seriesRefundRate: number;
  seriesTransfers: number;
  /** Suma z rejestru zwrotów (może być niepełna vs seria). */
  registryAmount: number;
  registryExfxAmount: number;
  registryCompositionAmount: number;
  registryCount: number;
  withCause: number;
  withPaymentLink: number;
}

export interface RefundsQ3Report {
  region: RegionId;
  year: number;
  quarter: 3;
  months: number[];
  /** Suma zwrotów z serii (źródło prawdy kwotowej). */
  seriesTotal: number;
  seriesShareOfYear: number | null;
  /** Koncentracja: max miesiąc / suma Q3. */
  concentrationShare: number;
  peakMonth: number | null;
  peakAmount: number;
  registryTotal: number;
  registryExfxTotal: number;
  registryCompositionTotal: number;
  /** Udział EXFX w rejestrze Q3 (nie w całej serii — seria nie rozróżnia). */
  registryExfxShare: number | null;
  causesKnown: number;
  causesUnknown: number;
  linksKnown: number;
  linksUnknown: number;
  /** Gap: seria − rejestr (zwroty składu niezafakturowane w rejestrze). */
  seriesMinusRegistry: number;
  buckets: RefundsQ3MonthBucket[];
  limitations: string[];
}

/**
 * Raport zwrotów Q3 (lip–wrz) — struktura z dostępnych danych.
 * Przyczyny i linki do wpłat: obecnie puste w seedzie (EXFX-only registry).
 * YoY 2025: brak — sezonowość vs one-off nierozstrzygalne.
 */
export const buildRefundsQ3Report = (
  sourceEntries: MonthEntry[],
  refunds: RefundRecord[],
  opts: { region?: RegionId; year: number } = { year: 2026 },
): RefundsQ3Report => {
  const region = opts.region ?? 'R1';
  const year = opts.year;
  const months = [7, 8, 9];
  const period = { year, monthFrom: 7, monthTo: 9, region };

  const q3Rows = filterRows(enrichEntries(sourceEntries), period).filter((r) => r.region === region);
  const yearRows = filterRows(enrichEntries(sourceEntries), {
    year,
    monthFrom: 1,
    monthTo: 12,
    region,
  }).filter((r) => r.region === region);

  const yearRefunds = yearRows.reduce((s, r) => s + r.refunds, 0);
  const seriesTotal = q3Rows.reduce((s, r) => s + r.refunds, 0);

  const registryQ3 = refunds.filter(
    (r) => r.region === region && r.year === year && months.includes(r.month),
  );

  const buckets: RefundsQ3MonthBucket[] = months.map((month) => {
    const series = q3Rows.find((r) => r.month === month);
    const reg = registryQ3.filter((r) => r.month === month);
    const registryAmount = reg.reduce((s, r) => s + r.amount, 0);
    const registryExfxAmount = reg.filter((r) => r.exfx).reduce((s, r) => s + r.amount, 0);
    return {
      month,
      monthLabel: MONTH_NAMES[month - 1],
      monthShort: MONTH_SHORT[month - 1],
      seriesAmount: series?.refunds ?? 0,
      seriesRefundRate: series?.refundRate ?? 0,
      seriesTransfers: series?.transfers ?? 0,
      registryAmount,
      registryExfxAmount,
      registryCompositionAmount: registryAmount - registryExfxAmount,
      registryCount: reg.length,
      withCause: reg.filter((r) => r.cause != null && r.cause.trim() !== '').length,
      withPaymentLink: reg.filter((r) => r.sourcePaymentRef != null && r.sourcePaymentRef.trim() !== '')
        .length,
    };
  });

  const peak = [...buckets].sort((a, b) => b.seriesAmount - a.seriesAmount)[0];
  const registryTotal = registryQ3.reduce((s, r) => s + r.amount, 0);
  const registryExfxTotal = registryQ3.filter((r) => r.exfx).reduce((s, r) => s + r.amount, 0);
  const causesKnown = registryQ3.filter((r) => r.cause != null && r.cause.trim() !== '').length;
  const linksKnown = registryQ3.filter(
    (r) => r.sourcePaymentRef != null && r.sourcePaymentRef.trim() !== '',
  ).length;

  const limitations: string[] = [
    'Brak rejestru przyczyn zwrotów składu rejonu — seed ma tylko linie EXFX ZWROT (przyczyna = null).',
    'Brak linków do wpłat pierwotnych (sourcePaymentRef = null) — hipotezy §8 raportu pozostają otwarte.',
    'Seria miesięczna nie rozróżnia EXFX vs skład; udział EXFX liczony tylko z rejestru (niepełnego).',
    'Brak danych 2025 (YoY) — nie da się rozstrzygnąć sezonowości vs zdarzenia jednorazowego.',
  ];

  if (Math.abs(seriesTotal - registryTotal) > 1) {
    limitations.push(
      `Luka seria−rejestr w Q3: ${seriesTotal.toFixed(2)} zł vs ${registryTotal.toFixed(2)} zł — większość zwrotów R I nie jest w rejestrze EXFX.`,
    );
  }

  return {
    region,
    year,
    quarter: 3,
    months,
    seriesTotal,
    seriesShareOfYear: yearRefunds > 0 ? (seriesTotal / yearRefunds) * 100 : null,
    concentrationShare: seriesTotal > 0 && peak ? (peak.seriesAmount / seriesTotal) * 100 : 0,
    peakMonth: peak?.month ?? null,
    peakAmount: peak?.seriesAmount ?? 0,
    registryTotal,
    registryExfxTotal,
    registryCompositionTotal: registryTotal - registryExfxTotal,
    registryExfxShare: registryTotal > 0 ? (registryExfxTotal / registryTotal) * 100 : null,
    causesKnown,
    causesUnknown: registryQ3.length - causesKnown,
    linksKnown,
    linksUnknown: registryQ3.length - linksKnown,
    seriesMinusRegistry: seriesTotal - registryTotal,
    buckets,
    limitations,
  };
};
