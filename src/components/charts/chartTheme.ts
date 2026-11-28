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
      grid: isDark ? '#243041' : '#e7ece8',
      axis: isDark ? '#7b8799' : '#8b97a8',
      label: isDark ? '#cbd5e1' : '#475569',
      tooltipBg: isDark ? '#121a22' : '#ffffff',
      tooltipBorder: isDark ? '#2a3646' : '#dbe3dc',
      region1: isDark ? '#2dd4bf' : '#0f766e',
      region2: isDark ? '#e8a35c' : '#c2783a',
      commission: isDark ? '#2dd4bf' : '#0f766e',
      noCommission: isDark ? '#38bdf8' : '#0284c7',
      refunds: isDark ? '#fb7185' : '#e11d48',
      net: isDark ? '#34d399' : '#047857',
      accent: isDark ? '#94a3b8' : '#64748b',
      warnBand: isDark ? 'rgba(194, 120, 58, 0.16)' : 'rgba(194, 120, 58, 0.14)',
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
