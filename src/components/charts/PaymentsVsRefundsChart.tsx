import { Area, AreaChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from 'recharts';
import { formatCompactCurrency } from '@/lib/format';
import type { MonthlyPoint } from '@/lib/series';
import { AXIS_PROPS, useChartPalette } from './chartTheme';
import { ChartTooltip } from './ChartTooltip';
import { ChartFrame } from './ChartFrame';

interface PaymentsVsRefundsChartProps {
  data: MonthlyPoint[];
}

export const PaymentsVsRefundsChart = ({ data }: PaymentsVsRefundsChartProps) => {
  const palette = useChartPalette();

  return (
    <ChartFrame
      title="Wpłaty a obrót obsłużony"
      subtitle="Odstęp między RAZEM WSZYSTKO a RAZEM to kwota zwrotów — im szersze pasmo, tym więcej pracy bez wpływu netto."
      insight="RAZEM WSZYSTKO rośnie, gdy rosną zwroty, więc sam w sobie wygląda jak sukces. Dlatego obok pokazujemy wartość netto (RAZEM − ZWROTY)."
      height={300}
    >
      <AreaChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 8 }}>
        <defs>
          <linearGradient id="gradGrandTotal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.refunds} stopOpacity={0.35} />
            <stop offset="100%" stopColor={palette.refunds} stopOpacity={0.04} />
          </linearGradient>
          <linearGradient id="gradTotal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.commission} stopOpacity={0.55} />
            <stop offset="100%" stopColor={palette.commission} stopOpacity={0.06} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={palette.grid} strokeDasharray="4 4" vertical={false} />
        <XAxis dataKey="label" {...AXIS_PROPS} stroke={palette.axis} />
        <YAxis
          {...AXIS_PROPS}
          stroke={palette.axis}
          width={62}
          tickFormatter={(value: number) => formatCompactCurrency(value)}
        />
        <Tooltip content={<ChartTooltip unit="PLN" />} cursor={{ stroke: palette.grid, strokeWidth: 2 }} />
        <Legend wrapperStyle={{ paddingTop: 8 }} />
        <Area
          type="monotone"
          dataKey="grandTotal"
          name="RAZEM WSZYSTKO"
          stroke={palette.refunds}
          strokeWidth={2}
          fill="url(#gradGrandTotal)"
          animationDuration={650}
        />
        <Area
          type="monotone"
          dataKey="total"
          name="RAZEM (wpłaty)"
          stroke={palette.commission}
          strokeWidth={2.5}
          fill="url(#gradTotal)"
          animationDuration={650}
        />
        <Area
          type="monotone"
          dataKey="net"
          name="Netto (RAZEM − ZWROTY)"
          stroke={palette.net}
          strokeWidth={2}
          strokeDasharray="5 4"
          fill="none"
          animationDuration={650}
        />
      </AreaChart>
    </ChartFrame>
  );
};
