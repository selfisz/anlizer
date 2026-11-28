import { Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, Tooltip, XAxis, YAxis } from 'recharts';
import { formatNumber } from '@/lib/format';
import type { MonthlyPoint } from '@/lib/series';
import { AXIS_PROPS, useChartPalette } from './chartTheme';
import { ChartTooltip } from './ChartTooltip';
import { ChartFrame } from './ChartFrame';

interface ContributionChartProps {
  data: MonthlyPoint[];
}

export const ContributionChart = ({ data }: ContributionChartProps) => {
  const palette = useChartPalette();
  const norm = data.length > 0 ? 100 / data.length : 0;

  return (
    <ChartFrame
      title="Wkład miesięcy w wynik okresu"
      subtitle={`Udział każdego miesiąca w sumie RAZEM. Linia odniesienia to ${formatNumber(norm, 2)} % — poziom przy równym rozłożeniu.`}
      insight="Miesiące powyżej linii tworzą wynik okresu, miesiące poniżej go nie dowożą."
      height={290}
    >
      <BarChart data={data} margin={{ top: 18, right: 16, bottom: 0, left: 8 }}>
        <CartesianGrid stroke={palette.grid} strokeDasharray="4 4" vertical={false} />
        <XAxis dataKey="label" {...AXIS_PROPS} stroke={palette.axis} />
        <YAxis
          {...AXIS_PROPS}
          stroke={palette.axis}
          width={44}
          tickFormatter={(value: number) => `${formatNumber(value, 0)}%`}
        />
        <Tooltip content={<ChartTooltip unit="%" />} cursor={{ fill: palette.grid, opacity: 0.35 }} />
        <ReferenceLine y={norm} stroke={palette.reference} strokeDasharray="5 4" />
        <Bar dataKey="shareOfPeriod" name="Wkład w okres" radius={[5, 5, 0, 0]} animationDuration={650}>
          <LabelList
            dataKey="shareOfPeriod"
            position="top"
            className="tabular"
            fill={palette.label}
            fontSize={10}
            formatter={(value: number) => `${formatNumber(value, 1)}%`}
          />
          {data.map((point) => (
            <Cell
              key={point.month}
              fill={point.shareOfPeriod >= norm ? palette.region1 : palette.axis}
              fillOpacity={point.shareOfPeriod >= norm ? 0.9 : 0.45}
            />
          ))}
        </Bar>
      </BarChart>
    </ChartFrame>
  );
};
