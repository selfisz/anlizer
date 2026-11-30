export type RegionId = 'R1' | 'R2';

export type RegionFilter = RegionId | 'ALL';

/** Pojedynczy wiersz danych źródłowych: jeden miesiąc jednego rejonu. */
export interface MonthEntry {
  id: string;
  region: RegionId;
  year: number;
  /** 1–12 */
  month: number;
  /** PROWIZYJNE — wpłaty obciążone prowizją */
  commission: number;
  /** BEZPROWIZYJNE — wpłaty bez prowizji */
  noCommission: number;
  /** ZWROTY — kwota zwrotów zaksięgowanych w miesiącu */
  refunds: number;
  /** ZDP — liczba przelewów */
  transfers: number;
  /** Miesiąc niepełny (odcięcie danych przed końcem okresu) */
  incomplete?: boolean;
  /** RAZEM zadeklarowane w źródle — służy do kontroli spójności przy imporcie */
  declaredTotal?: number;
  /** RAZEM WSZYSTKO zadeklarowane w źródle — kontrola spójności przy imporcie */
  declaredGrandTotal?: number;
}

/** Wiersz danych wzbogacony o wszystkie wskaźniki pochodne. */
export interface MonthMetrics extends MonthEntry {
  /** RAZEM = PROWIZYJNE + BEZPROWIZYJNE */
  total: number;
  /** RAZEM WSZYSTKO = RAZEM + ZWROTY */
  grandTotal: number;
  /** Wewnętrzne: RAZEM − ZWROTY (nie pokazujemy jako „netto” w UI działu) */
  net: number;
  /** RAZEM / ZDP */
  avgTransfer: number;
  /** RAZEM WSZYSTKO / ZDP */
  avgTransferAll: number;
  /** ZWROTY / RAZEM × 100 % */
  refundRate: number;
  /** ZWROTY / ZDP */
  refundsPerTransfer: number;
  /** BEZPROWIZYJNE / RAZEM × 100 % */
  noCommissionShare: number;
  /** Liczba dni roboczych w miesiącu (kalendarz PL) */
  workingDays: number;
  /** RAZEM na dzień roboczy */
  totalPerWorkingDay: number;
  /** ZDP na dzień roboczy */
  transfersPerWorkingDay: number;
  quarter: 1 | 2 | 3 | 4;
  monthLabel: string;
  monthShort: string;
  /** Suma narastająca RAZEM w obrębie rejonu i roku */
  ytdTotal: number;
  /** Udział miesiąca w sumie okresu dla rejonu [%] */
  shareOfPeriod: number;
  /** Dynamika RAZEM m/m [%] — null dla pierwszego miesiąca lub przy danych niepełnych */
  totalMoM: number | null;
  /** Dynamika ZDP m/m [%] */
  transfersMoM: number | null;
  /** Dynamika RAZEM WSZYSTKO m/m [%] */
  grandTotalMoM: number | null;
  /** Kontrola spójności: RAZEM = PROWIZYJNE + BEZPROWIZYJNE oraz RW = RAZEM + ZWROTY */
  consistent: boolean;
}

/** Zagregowane wskaźniki dla wybranego zakresu (jeden rejon lub oba łącznie). */
export interface AggregateMetrics {
  region: RegionFilter;
  months: number;
  commission: number;
  noCommission: number;
  total: number;
  refunds: number;
  grandTotal: number;
  net: number;
  transfers: number;
  avgTransfer: number;
  avgTransferAll: number;
  refundRate: number;
  refundsPerTransfer: number;
  noCommissionShare: number;
  avgMonthlyTotal: number;
  medianTotal: number;
  stdDevTotal: number;
  /** Współczynnik zmienności RAZEM [%] */
  coefVariation: number;
  /** Korelacja Pearsona ZDP ↔ RAZEM */
  correlationTransfersTotal: number;
  /** R² regresji RAZEM = f(ZDP) */
  r2TransfersTotal: number;
  /** Dynamika ostatniego miesiąca względem poprzedniego [%] */
  lastMonthTotalMoM: number | null;
  lastMonthRefundRate: number | null;
  lastMonthLabel: string | null;
}

export type MetricKey =
  | 'total'
  | 'grandTotal'
  | 'commission'
  | 'noCommission'
  | 'refunds'
  | 'transfers'
  | 'avgTransfer'
  | 'refundRate';

export interface MetricDefinition {
  key: MetricKey;
  label: string;
  shortLabel: string;
  unit: 'PLN' | 'szt.' | '%';
  description: string;
}

export interface RegionThresholds {
  refundRateWarn: number;
  refundRateAlert: number;
  refundAmountWarn: number;
  refundAmountAlert: number;
}

export type ThresholdConfig = Record<RegionId, RegionThresholds>;

/** Poprzedni miesiąc tego samego rejonu — kontekst w karcie alertu (nie sam fakt). */
export interface AlertContextPoint {
  monthLabel: string;
  month: number;
  /** Wartość tej samej metryki, sformatowana. */
  value: string;
}

export interface AlertItem {
  id: string;
  region: RegionId;
  monthLabel: string;
  severity: 'warn' | 'alert';
  metric: string;
  value: string;
  threshold: string;
  note: string;
  /** Id wiersza MonthEntry — deep-link do Tabeli. */
  entryId: string;
  year: number;
  month: number;
  /** Do 3 poprzednich miesięcy tego samego rejonu. */
  priorMonths: AlertContextPoint[];
}

export type ThemePreference = 'light' | 'dark' | 'system';
export type ThemeMode = 'light' | 'dark';

export type ViewId = 'dashboard' | 'tabela' | 'dane' | 'czynnosci' | 'ustawienia';

/**
 * Pojedynczy wpis rejestru zwrotów (P2.3).
 * Przyczyna i link do wpłaty są opcjonalne — bez danych użytkownika zostają puste.
 */
export interface RefundRecord {
  id: string;
  region: RegionId;
  year: number;
  month: number;
  amount: number;
  /** null = przyczyna nieznana / niepodana */
  cause: string | null;
  /** Id / referencja wpłaty pierwotnej — null gdy brak joinu księgowego */
  sourcePaymentRef: string | null;
  /** Zwrot z linii EXFX (nieruchomości poza składem) */
  exfx: boolean;
  note?: string;
}
