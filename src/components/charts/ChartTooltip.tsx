import type { TooltipProps } from 'recharts';
import type { NameType, ValueType } from 'recharts/types/component/DefaultTooltipContent';
import { formatCurrency, formatInteger, formatPercent } from '@/lib/format';
import { useChartPalette } from './chartTheme';

export type TooltipUnit = 'PLN' | '%' | 'szt.' | 'none';

const formatValue = (value: number, unit: TooltipUnit): string => {
  switch (unit) {
    case 'PLN':
      return formatCurrency(value);
    case '%':
      return formatPercent(value);
    case 'szt.':
      return `${formatInteger(value)} szt.`;
    default:
      return formatCurrency(value);
  }
};

interface ChartTooltipProps extends TooltipProps<ValueType, NameType> {
  unit?: TooltipUnit;
  /** Jednostka per seria (klucz = dataKey), nadpisuje `unit`. */
  unitByKey?: Record<string, TooltipUnit>;
  titleSuffix?: string;
}

export const ChartTooltip = ({ active, payload, label, unit = 'PLN', unitByKey, titleSuffix }: ChartTooltipProps) => {
  const palette = useChartPalette();
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div
      className="tabular rounded-xl border px-3 py-2 text-xs shadow-lg backdrop-blur"
      style={{ background: palette.tooltipBg, borderColor: palette.tooltipBorder }}
    >
      <p className="mb-1.5 font-semibold text-ink">
        {String(label)}
        {titleSuffix ? <span className="ml-1 font-normal text-ink-faint">{titleSuffix}</span> : null}
      </p>
      <ul className="space-y-1">
        {payload.map((item, index) => {
          const key = String(item.dataKey ?? index);
          const itemUnit = unitByKey?.[key] ?? unit;
          const numeric = typeof item.value === 'number' ? item.value : Number(item.value);
          return (
            <li key={`${key}-${index}`} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-ink-muted">
                <span className="h-2 w-2 rounded-full" style={{ background: item.color ?? palette.accent }} />
                {String(item.name ?? key)}
              </span>
              <span className="font-semibold text-ink">
                {Number.isFinite(numeric) ? formatValue(numeric, itemUnit) : '—'}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
