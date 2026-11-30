import { Bar, CartesianGrid, ComposedChart, Legend, Line, Tooltip, XAxis, YAxis } from 'recharts';
import { formatCompactCurrency, formatInteger } from '@/lib/format';
import type { MonthlyPoint } from '@/lib/series';
import { AXIS_PROPS, useChartPalette } from './chartTheme';
import { ChartTooltip } from './ChartTooltip';
import { ChartFrame } from './ChartFrame';

interface VolumeValueChartProps {
  data: MonthlyPoint[];
}

export const VolumeValueChart = ({ data }: VolumeValueChartProps) => {
  const palette = useChartPalette();

  return (
    <ChartFrame
      title="Liczba wpłat a wartość jednostkowa"
      subtitle="Słupki to liczba przelewów (ZDP), linia to średnia wartość przelewu (RAZEM / ZDP)."
      insight="Rozejście się słupków i linii mówi, czy dobry miesiąc wynikał z liczby wpłat, czy z ich wielkości."
      height={300}
    >
      <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
        <CartesianGrid stroke={palette.grid} strokeDasharray="4 4" vertical={false} />
        <XAxis dataKey="label" {...AXIS_PROPS} stroke={palette.axis} />
        <YAxis
          yAxisId="count"
          {...AXIS_PROPS}
          stroke={palette.axis}
          width={48}
          tickFormatter={(value: number) => formatInteger(value)}
        />
        <YAxis
          yAxisId="value"
          orientation="right"
          {...AXIS_PROPS}
          stroke={palette.axis}
          width={56}
          tickFormatter={(value: number) => formatCompactCurrency(value)}
        />
        <Tooltip
          content={<ChartTooltip unitByKey={{ transfers: 'szt.', avgTransfer: 'PLN' }} />}
          cursor={{ fill: palette.grid, opacity: 0.35 }}
        />
        <Legend wrapperStyle={{ paddingTop: 8 }} />
        <Bar
          yAxisId="count"
          dataKey="transfers"
          name="Liczba przelewów"
          fill={palette.region1}
          fillOpacity={0.75}
          radius={[5, 5, 0, 0]}
          animationDuration={650}
        />
        <Line
          yAxisId="value"
          type="monotone"
          dataKey="avgTransfer"
          name="Śr. wartość przelewu"
          stroke={palette.region2}
          strokeWidth={2.5}
          dot={{ r: 3, strokeWidth: 0, fill: palette.region2 }}
          animationDuration={650}
        />
      </ComposedChart>
    </ChartFrame>
  );
};
