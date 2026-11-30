import type { MonthEntry, RegionId } from '@/types';

export const REGION_LABELS: Record<RegionId, string> = {
  R1: 'Rejon I',
  R2: 'Rejon II',
};

export const REGION_SHORT: Record<RegionId, string> = {
  R1: 'R I',
  R2: 'R II',
};

export const REGION_COLORS: Record<RegionId, string> = {
  R1: '#0f766e',
  R2: '#c2783a',
};

export const MONTH_NAMES = [
  'Styczeń',
  'Luty',
  'Marzec',
  'Kwiecień',
  'Maj',
  'Czerwiec',
  'Lipiec',
  'Sierpień',
  'Wrzesień',
  'Październik',
  'Listopad',
  'Grudzień',
] as const;

export const MONTH_SHORT = ['Sty', 'Lut', 'Mar', 'Kwi', 'Maj', 'Cze', 'Lip', 'Sie', 'Wrz', 'Paź', 'Lis', 'Gru'] as const;

export const SEED_YEAR = 2026;

/**
 * Kolumny zgodne ze źródłem: PROWIZYJNE, BEZPROWIZYJNE, RAZEM, ZWROTY, RAZEM WSZYSTKO, ZDP.
 * RAZEM i RAZEM WSZYSTKO zachowujemy w postaci zadeklarowanej w źródle, żeby aplikacja
 * mogła przy każdym wczytaniu przeliczyć obie sumy kontrolne z sekcji 3 raportu.
 */
type SeedRow = [
  month: number,
  commission: number,
  noCommission: number,
  declaredTotal: number,
  refunds: number,
  declaredGrandTotal: number,
  transfers: number,
];

const REJON_I: SeedRow[] = [
  [1, 1248374.45, 61501.11, 1309875.56, 82418.17, 1392293.73, 616],
  [2, 1462599.54, 21581.35, 1484180.89, 75672.62, 1559853.51, 667],
  [3, 1730004.51, 2665.01, 1732669.52, 36405.88, 1769075.4, 1055],
  [4, 1226610.71, 39988.18, 1266598.89, 80750.42, 1347349.31, 641],
  [5, 1472771.78, 3650.7, 1476422.48, 240710.43, 1717132.91, 707],
  [6, 2669444.82, 129943.99, 2799388.81, 218816.47, 3018205.28, 966],
  [7, 1124118.48, 18314.85, 1142433.33, 49576.43, 1192009.76, 713],
  [8, 1365539.37, 24033.33, 1389572.7, 390832.66, 1780405.36, 598],
  [9, 1218141.28, 7740.98, 1225882.26, 686874.73, 1912756.99, 803],
  [10, 1611707.86, 11316.03, 1623023.89, 77132.5, 1700156.39, 758],
  [11, 1257570.11, 13050.07, 1270620.18, 45218.28, 1315838.46, 500],
];

const REJON_II: SeedRow[] = [
  [1, 1364359.54, 16223.03, 1380582.57, 93296.75, 1473879.32, 627],
  [2, 930030.13, 2814.87, 932845.0, 99953.78, 1032798.78, 529],
  [3, 1737535.57, 5740.63, 1743276.2, 184808.07, 1928084.27, 813],
  [4, 1315088.41, 2211.26, 1317299.67, 155275.17, 1472574.84, 717],
  [5, 1313285.67, 7975.89, 1321261.56, 80428.26, 1401689.82, 656],
  [6, 3139537.2, 16055.26, 3155592.46, 266642.28, 3422234.74, 913],
  [7, 3565544.64, 27731.49, 3593276.13, 165051.13, 3758327.26, 940],
  [8, 1084757.0, 47667.08, 1132424.08, 91598.44, 1224022.52, 624],
  [9, 2278717.44, 5516.81, 2284234.25, 406649.66, 2690883.91, 707],
  [10, 1243768.58, 8925.31, 1252693.89, 158029.97, 1410723.86, 648],
  [11, 1347002.8, 19399.16, 1366401.96, 77318.12, 1443720.08, 636],
];

const toEntries = (region: RegionId, rows: SeedRow[]): MonthEntry[] =>
  rows.map(([month, commission, noCommission, declaredTotal, refunds, declaredGrandTotal, transfers]) => ({
    id: `${region}-${SEED_YEAR}-${String(month).padStart(2, '0')}`,
    region,
    year: SEED_YEAR,
    month,
    commission,
    noCommission,
    refunds,
    transfers,
    declaredTotal,
    declaredGrandTotal,
    /** Listopad 2026: odcięcie przed końcem miesiąca — unikaj fałszywego MoM ZDP (szczególnie R I). */
    ...(month === 11 ? { incomplete: true } : {}),
  }));

/**
 * Dane startowe za styczeń–listopad 2026 (odczyt ze zrzutów ekranu, 44/44 sumy kontrolne poprawne).
 * Listopad jest oznaczony jako niepełny — patrz sekcja 8.4 raportu analitycznego.
 */
export const SEED_DATA: MonthEntry[] = [...toEntries('R1', REJON_I), ...toEntries('R2', REJON_II)];

export const createSeedData = (): MonthEntry[] => SEED_DATA.map((entry) => ({ ...entry }));
