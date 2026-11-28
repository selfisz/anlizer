import { Bar, CartesianGrid, ComposedChart, Legend, Line, Tooltip, XAxis, YAxis } from 'recharts';
import { formatCompactCurrency, formatNumber } from '@/lib/format';
import type { MonthlyPoint } from '@/lib/series';
import { AXIS_PROPS, useChartPalette } from './chartTheme';
import { ChartTooltip } from './ChartTooltip';
import { ChartFrame } from './ChartFrame';

interface StructureChartProps {
  data: MonthlyPoint[];
}

export const StructureChart = ({ data }: StructureChartProps) => {
  const palette = useChartPalette();

  return (
    <ChartFrame
      title="Struktura wpłat: prowizyjne i bezprowizyjne"
      subtitle="Słupek skumulowany pokazuje poziom wpłat, linia — udział wpłat bezprowizyjnych w kwocie RAZEM."
      insight="Wpłaty bezprowizyjne są marginalne kwotowo, ale skrajnie nieregularne — każda złotówka bezprowizyjna to utracony przychód prowizyjny."
      height={300}
    >
      <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
        <CartesianGrid stroke={palette.grid} strokeDasharray="4 4" vertical={false} />
        <XAxis dataKey="label" {...AXIS_PROPS} stroke={palette.axis} />
        <YAxis
          yAxisId="amount"
          {...AXIS_PROPS}
          stroke={palette.axis}
          width={62}
          tickFormatter={(value: number) => formatCompactCurrency(value)}
        />
        <YAxis
          yAxisId="share"
          orientation="right"
          {...AXIS_PROPS}
          stroke={palette.axis}
          width={44}
          tickFormatter={(value: number) => `${formatNumber(value, 1)}%`}
        />
        <Tooltip
          content={<ChartTooltip unitByKey={{ commission: 'PLN', noCommission: 'PLN', noCommissionShare: '%' }} />}
          cursor={{ fill: palette.grid, opacity: 0.35 }}
        />
        <Legend wrapperStyle={{ paddingTop: 8 }} />
        <Bar
          yAxisId="amount"
          dataKey="commission"
          name="Prowizyjne"
          stackId="wplaty"
          fill={palette.commission}
          radius={[0, 0, 0, 0]}
          animationDuration={650}
        />
        <Bar
          yAxisId="amount"
          dataKey="noCommission"
          name="Bezprowizyjne"
          stackId="wplaty"
          fill={palette.noCommission}
          radius={[5, 5, 0, 0]}
          animationDuration={650}
        />
        <Line
          yAxisId="share"
          type="monotone"
          dataKey="noCommissionShare"
          name="Udział bezprowizyjnych"
          stroke={palette.accent}
          strokeWidth={2}
          dot={{ r: 2.5, strokeWidth: 0, fill: palette.accent }}
          animationDuration={650}
        />
      </ComposedChart>
    </ChartFrame>
  );
};
