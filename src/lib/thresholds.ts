import type { AlertContextPoint, AlertItem, MonthMetrics, ThresholdConfig } from '@/types';
import { REGION_SHORT } from '@/data/seed';
import { formatCurrency, formatPercent } from './format';

/** Progi z sekcji 9.3 raportu — wyznaczone osobno dla każdego rejonu regułą Q3 + 1,5·IQR. */
export const DEFAULT_THRESHOLDS: ThresholdConfig = {
  R1: {
    refundRateWarn: 12,
    refundRateAlert: 20,
    refundAmountWarn: 250_000,
    refundAmountAlert: 480_000,
  },
  R2: {
    refundRateWarn: 13,
    refundRateAlert: 18,
    refundAmountWarn: 230_000,
    refundAmountAlert: 300_000,
  },
};

export const MOM_WARN = 30;
export const MOM_ALERT = 55;
export const NO_COMMISSION_WARN = 2.5;
export const NO_COMMISSION_ALERT = 4;

const priorMonthsFor = (
  history: MonthMetrics[],
  row: MonthMetrics,
  formatValue: (m: MonthMetrics) => string,
): AlertContextPoint[] => {
  const earlier = history
    .filter(
      (m) =>
        m.region === row.region &&
        (m.year < row.year || (m.year === row.year && m.month < row.month)),
    )
    .sort((a, b) => a.year - b.year || a.month - b.month);
  return earlier.slice(-3).map((m) => ({
    monthLabel: m.monthLabel,
    month: m.month,
    value: formatValue(m),
  }));
};

const baseAlert = (
  row: MonthMetrics,
  history: MonthMetrics[],
  partial: Omit<AlertItem, 'entryId' | 'year' | 'month' | 'priorMonths' | 'region' | 'monthLabel'> & {
    priorFormat: (m: MonthMetrics) => string;
  },
): AlertItem => {
  const { priorFormat, ...rest } = partial;
  return {
    ...rest,
    region: row.region,
    monthLabel: `${REGION_SHORT[row.region]} · ${row.monthLabel}`,
    entryId: row.id,
    year: row.year,
    month: row.month,
    priorMonths: priorMonthsFor(history, row, priorFormat),
  };
};

/**
 * @param rows — miesiące w aktualnym filtrze (źródło alertów)
 * @param history — pełna seria (do kontekstu 3 poprzednich miesięcy)
 */
export const buildAlerts = (
  rows: MonthMetrics[],
  thresholds: ThresholdConfig,
  history: MonthMetrics[] = rows,
): AlertItem[] => {
  const alerts: AlertItem[] = [];

  for (const row of rows) {
    const config = thresholds[row.region];

    if (row.refundRate >= config.refundRateAlert) {
      alerts.push(
        baseAlert(row, history, {
          id: `${row.id}-rate-alert`,
          severity: 'alert',
          metric: 'Stopa zwrotów',
          value: formatPercent(row.refundRate),
          threshold: formatPercent(config.refundRateAlert, 0),
          note: `${formatCurrency(row.refunds)} zwrotów przy ${row.transfers} przelewach`,
          priorFormat: (m) => formatPercent(m.refundRate),
        }),
      );
    } else if (row.refundRate >= config.refundRateWarn) {
      alerts.push(
        baseAlert(row, history, {
          id: `${row.id}-rate-warn`,
          severity: 'warn',
          metric: 'Stopa zwrotów',
          value: formatPercent(row.refundRate),
          threshold: formatPercent(config.refundRateWarn, 0),
          note: `${formatCurrency(row.refunds)} zwrotów przy ${row.transfers} przelewach`,
          priorFormat: (m) => formatPercent(m.refundRate),
        }),
      );
    }

    if (row.refunds >= config.refundAmountAlert) {
      alerts.push(
        baseAlert(row, history, {
          id: `${row.id}-amount-alert`,
          severity: 'alert',
          metric: 'Kwota zwrotów',
          value: formatCurrency(row.refunds),
          threshold: formatCurrency(config.refundAmountAlert, 0),
          note: `${formatCurrency(row.refundsPerTransfer)} na przelew`,
          priorFormat: (m) => formatCurrency(m.refunds, 0),
        }),
      );
    } else if (row.refunds >= config.refundAmountWarn) {
      alerts.push(
        baseAlert(row, history, {
          id: `${row.id}-amount-warn`,
          severity: 'warn',
          metric: 'Kwota zwrotów',
          value: formatCurrency(row.refunds),
          threshold: formatCurrency(config.refundAmountWarn, 0),
          note: `${formatCurrency(row.refundsPerTransfer)} na przelew`,
          priorFormat: (m) => formatCurrency(m.refunds, 0),
        }),
      );
    }

    if (row.totalMoM !== null && Math.abs(row.totalMoM) >= MOM_WARN) {
      const severe = Math.abs(row.totalMoM) >= MOM_ALERT;
      alerts.push(
        baseAlert(row, history, {
          id: `${row.id}-mom-${severe ? 'alert' : 'warn'}`,
          severity: severe ? 'alert' : 'warn',
          metric: 'Dynamika RAZEM m/m',
          value: `${row.totalMoM > 0 ? '+' : '−'}${Math.abs(row.totalMoM).toFixed(1).replace('.', ',')} %`,
          threshold: `±${severe ? MOM_ALERT : MOM_WARN} %`,
          note: `RAZEM ${formatCurrency(row.total)}`,
          priorFormat: (m) => formatCurrency(m.total, 0),
        }),
      );
    }

    if (row.noCommissionShare >= NO_COMMISSION_WARN) {
      const severe = row.noCommissionShare >= NO_COMMISSION_ALERT;
      alerts.push(
        baseAlert(row, history, {
          id: `${row.id}-nocom-${severe ? 'alert' : 'warn'}`,
          severity: severe ? 'alert' : 'warn',
          metric: 'Udział bezprowizyjnych',
          value: formatPercent(row.noCommissionShare, 3),
          threshold: formatPercent(severe ? NO_COMMISSION_ALERT : NO_COMMISSION_WARN, 1),
          note: `${formatCurrency(row.noCommission)} wpłat bez prowizji`,
          priorFormat: (m) => formatPercent(m.noCommissionShare, 2),
        }),
      );
    }

    if (!row.consistent) {
      alerts.push(
        baseAlert(row, history, {
          id: `${row.id}-consistency`,
          severity: 'alert',
          metric: 'Suma kontrolna',
          value: 'rozbieżność',
          threshold: '0,00 zł',
          note: 'RAZEM lub RAZEM WSZYSTKO nie zgadza się z sumą składników',
          priorFormat: () => '—',
        }),
      );
    }
  }

  const severityRank = { alert: 0, warn: 1 } as const;
  return alerts.sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);
};
