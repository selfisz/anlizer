import type { AlertItem, MonthMetrics, ThresholdConfig } from '@/types';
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

export const buildAlerts = (rows: MonthMetrics[], thresholds: ThresholdConfig): AlertItem[] => {
  const alerts: AlertItem[] = [];

  for (const row of rows) {
    const config = thresholds[row.region];
    const label = `${REGION_SHORT[row.region]} · ${row.monthLabel}`;

    if (row.refundRate >= config.refundRateAlert) {
      alerts.push({
        id: `${row.id}-rate-alert`,
        region: row.region,
        monthLabel: label,
        severity: 'alert',
        metric: 'Stopa zwrotów',
        value: formatPercent(row.refundRate),
        threshold: formatPercent(config.refundRateAlert, 0),
        note: `${formatCurrency(row.refunds)} zwrotów przy ${row.transfers} przelewach`,
      });
    } else if (row.refundRate >= config.refundRateWarn) {
      alerts.push({
        id: `${row.id}-rate-warn`,
        region: row.region,
        monthLabel: label,
        severity: 'warn',
        metric: 'Stopa zwrotów',
        value: formatPercent(row.refundRate),
        threshold: formatPercent(config.refundRateWarn, 0),
        note: `${formatCurrency(row.refunds)} zwrotów przy ${row.transfers} przelewach`,
      });
    }

    if (row.refunds >= config.refundAmountAlert) {
      alerts.push({
        id: `${row.id}-amount-alert`,
        region: row.region,
        monthLabel: label,
        severity: 'alert',
        metric: 'Kwota zwrotów',
        value: formatCurrency(row.refunds),
        threshold: formatCurrency(config.refundAmountAlert, 0),
        note: `${formatCurrency(row.refundsPerTransfer)} na przelew`,
      });
    } else if (row.refunds >= config.refundAmountWarn) {
      alerts.push({
        id: `${row.id}-amount-warn`,
        region: row.region,
        monthLabel: label,
        severity: 'warn',
        metric: 'Kwota zwrotów',
        value: formatCurrency(row.refunds),
        threshold: formatCurrency(config.refundAmountWarn, 0),
        note: `${formatCurrency(row.refundsPerTransfer)} na przelew`,
      });
    }

    if (row.totalMoM !== null && Math.abs(row.totalMoM) >= MOM_WARN) {
      const severe = Math.abs(row.totalMoM) >= MOM_ALERT;
      alerts.push({
        id: `${row.id}-mom-${severe ? 'alert' : 'warn'}`,
        region: row.region,
        monthLabel: label,
        severity: severe ? 'alert' : 'warn',
        metric: 'Dynamika RAZEM m/m',
        value: `${row.totalMoM > 0 ? '+' : '−'}${Math.abs(row.totalMoM).toFixed(1).replace('.', ',')} %`,
        threshold: `±${severe ? MOM_ALERT : MOM_WARN} %`,
        note: `RAZEM ${formatCurrency(row.total)}`,
      });
    }

    if (row.noCommissionShare >= NO_COMMISSION_WARN) {
      const severe = row.noCommissionShare >= NO_COMMISSION_ALERT;
      alerts.push({
        id: `${row.id}-nocom-${severe ? 'alert' : 'warn'}`,
        region: row.region,
        monthLabel: label,
        severity: severe ? 'alert' : 'warn',
        metric: 'Udział bezprowizyjnych',
        value: formatPercent(row.noCommissionShare, 3),
        threshold: formatPercent(severe ? NO_COMMISSION_ALERT : NO_COMMISSION_WARN, 1),
        note: `${formatCurrency(row.noCommission)} wpłat bez prowizji`,
      });
    }

    if (!row.consistent) {
      alerts.push({
        id: `${row.id}-consistency`,
        region: row.region,
        monthLabel: label,
        severity: 'alert',
        metric: 'Suma kontrolna',
        value: 'rozbieżność',
        threshold: '0,00 zł',
        note: 'RAZEM lub RAZEM WSZYSTKO nie zgadza się z sumą składników',
      });
    }
  }

  const severityRank = { alert: 0, warn: 1 } as const;
  return alerts.sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);
};
