import type { RefundRecord } from '@/types';
import { EXFX_ZDP_LINES } from '@/data/exfx';
import { SEED_YEAR } from '@/data/seed';

/** Słownik przyczyn — do uzupełnienia danymi użytkownika. */
export const REFUND_CAUSE_OPTIONS = [
  'korekta księgowa',
  'błąd przelewu',
  'nadpłata',
  'umorzenie / umorzenie częściowe',
  'zwrot EXFX (nieruchomość)',
  'inne',
] as const;

export type RefundCauseOption = (typeof REFUND_CAUSE_OPTIONS)[number] | string;

/**
 * Seed rejestru: linie ZWROT z EXFX (kwoty znane) + brak przyczyny / linku.
 * Pokazuje strukturę (przyczyna, link, flaga EXFX) przy rzadkich danych.
 */
export const createSeedRefunds = (): RefundRecord[] => {
  const rows: RefundRecord[] = [];
  let seq = 0;
  for (const line of EXFX_ZDP_LINES) {
    for (const amount of line.amounts) {
      if (amount.kind !== 'ZWROT') continue;
      seq += 1;
      rows.push({
        id: `exfx-${line.region}-${line.year}-${String(line.month).padStart(2, '0')}-zdp${line.zdp}-${seq}`,
        region: line.region,
        year: line.year,
        month: line.month,
        amount: amount.amount,
        cause: null,
        sourcePaymentRef: null,
        exfx: true,
        note: `Linia ZDP EXFX #${line.zdp} — przyczyna i link do wpłaty wymagają rejestru użytkownika`,
      });
    }
  }
  return rows;
};

export const refundId = (
  partial: Pick<RefundRecord, 'region' | 'year' | 'month'> & { suffix?: string },
): string =>
  `ref-${partial.region}-${partial.year}-${String(partial.month).padStart(2, '0')}-${partial.suffix ?? Date.now()}`;

/** Agregat miesięczny z rejestru — do porównania z polem refunds w MonthEntry. */
export const refundsSumForMonth = (
  records: RefundRecord[],
  region: RefundRecord['region'],
  year: number,
  month: number,
): number =>
  records
    .filter((row) => row.region === region && row.year === year && row.month === month)
    .reduce((sum, row) => sum + row.amount, 0);

export const SEED_REFUNDS_YEAR = SEED_YEAR;
