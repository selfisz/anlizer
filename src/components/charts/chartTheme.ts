import { useMemo } from 'react';
import { useThemeMode } from '@/theme-context';

export interface ChartPalette {
  grid: string;
  axis: string;
  label: string;
  tooltipBg: string;
  tooltipBorder: string;
  region1: string;
  region2: string;
  commission: string;
  noCommission: string;
  refunds: string;
  net: string;
  accent: string;
  warnBand: string;
  alertBand: string;
  reference: string;
}

export const useChartPalette = (): ChartPalette => {
  const { isDark } = useThemeMode();

  return useMemo(
    () => ({
      grid: isDark ? '#22304a' : '#e9edf5',
      axis: isDark ? '#64748b' : '#9aa6b8',
      label: isDark ? '#cbd5e1' : '#475569',
      tooltipBg: isDark ? '#111827' : '#ffffff',
      tooltipBorder: isDark ? '#28354f' : '#e2e8f0',
      region1: isDark ? '#818cf8' : '#4f46e5',
      region2: isDark ? '#fbbf24' : '#d97706',
      commission: isDark ? '#6366f1' : '#4f46e5',
      noCommission: isDark ? '#38bdf8' : '#0ea5e9',
      refunds: isDark ? '#fb7185' : '#e11d48',
      net: isDark ? '#34d399' : '#059669',
      accent: isDark ? '#a78bfa' : '#7c3aed',
      warnBand: isDark ? 'rgba(245, 158, 11, 0.12)' : 'rgba(245, 158, 11, 0.14)',
      alertBand: isDark ? 'rgba(244, 63, 94, 0.14)' : 'rgba(244, 63, 94, 0.12)',
      reference: isDark ? '#475569' : '#cbd5e1',
    }),
    [isDark],
  );
};

export const AXIS_PROPS = {
  tickLine: false,
  axisLine: false,
  tickMargin: 8,
} as const;
