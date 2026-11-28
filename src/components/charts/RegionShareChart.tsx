import { Bar, BarChart, CartesianGrid, Legend, ReferenceLine, Tooltip, XAxis, YAxis } from 'recharts';
import { REGION_LABELS } from '@/data/seed';
import { formatNumber } from '@/lib/format';
import type { MonthlyPoint } from '@/lib/series';
import { AXIS_PROPS, useChartPalette } from './chartTheme';
import { ChartTooltip } from './ChartTooltip';
import { ChartFrame } from './ChartFrame';

interface RegionShareChartProps {
  data: MonthlyPoint[];
}

export const RegionShareChart = ({ data }: RegionShareChartProps) => {
  const palette = useChartPalette();

  return (
    <ChartFrame
      title="Udział rejonów miesiąc po miesiącu"
      subtitle="Słupek 100 % — który rejon prowadził w danym miesiącu i jak niestabilny jest ten układ."
      insight="Linia 50 % pokazuje podział równy. Odchylenia od niej są miarą przewagi jednego rejonu w danym miesiącu."
      height={300}
    >
      <BarChart data={data} stackOffset="expand" margin={{ top: 8, right: 16, bottom: 0, left: 8 }}>
        <CartesianGrid stroke={palette.grid} strokeDasharray="4 4" vertical={false} />
        <XAxis dataKey="label" {...AXIS_PROPS} stroke={palette.axis} />
        <YAxis
          {...AXIS_PROPS}
          stroke={palette.axis}
          width={44}
          domain={[0, 1]}
          tickFormatter={(value: number) => `${formatNumber(value * 100, 0)}%`}
        />
        <Tooltip content={<ChartTooltip unit="PLN" />} cursor={{ fill: palette.grid, opacity: 0.35 }} />
        <Legend wrapperStyle={{ paddingTop: 8 }} />
        <ReferenceLine y={0.5} stroke={palette.reference} strokeDasharray="4 4" />
        <Bar
          dataKey="r1Total"
          name={REGION_LABELS.R1}
          stackId="udzial"
          fill={palette.region1}
          fillOpacity={0.88}
          animationDuration={650}
        />
        <Bar
          dataKey="r2Total"
          name={REGION_LABELS.R2}
          stackId="udzial"
          fill={palette.region2}
          fillOpacity={0.88}
          radius={[5, 5, 0, 0]}
          animationDuration={650}
        />
      </BarChart>
    </ChartFrame>
  );
};
