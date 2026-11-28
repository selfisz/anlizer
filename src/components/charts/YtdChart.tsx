import { Area, AreaChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from 'recharts';
import { REGION_LABELS } from '@/data/seed';
import { formatCompactCurrency } from '@/lib/format';
import type { MonthlyPoint } from '@/lib/series';
import type { RegionId } from '@/types';
import { AXIS_PROPS, useChartPalette } from './chartTheme';
import { ChartTooltip } from './ChartTooltip';
import { ChartFrame } from './ChartFrame';

interface YtdChartProps {
  data: MonthlyPoint[];
  regions: RegionId[];
}

export const YtdChart = ({ data, regions }: YtdChartProps) => {
  const palette = useChartPalette();

  return (
    <ChartFrame
      title="Narastająco od początku roku (YTD)"
      subtitle="Suma wpłat RAZEM narastająco — pokazuje tempo realizacji roku i moment, w którym rejony się rozjeżdżają."
      height={300}
    >
      <AreaChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 8 }}>
        <defs>
          <linearGradient id="gradYtd1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.region1} stopOpacity={0.4} />
            <stop offset="100%" stopColor={palette.region1} stopOpacity={0.03} />
          </linearGradient>
          <linearGradient id="gradYtd2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.region2} stopOpacity={0.4} />
            <stop offset="100%" stopColor={palette.region2} stopOpacity={0.03} />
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
        {regions.includes('R1') ? (
          <Area
            type="monotone"
            dataKey="r1Ytd"
            name={`${REGION_LABELS.R1} — YTD`}
            stroke={palette.region1}
            strokeWidth={2.5}
            fill="url(#gradYtd1)"
            animationDuration={650}
          />
        ) : null}
        {regions.includes('R2') ? (
          <Area
            type="monotone"
            dataKey="r2Ytd"
            name={`${REGION_LABELS.R2} — YTD`}
            stroke={palette.region2}
            strokeWidth={2.5}
            fill="url(#gradYtd2)"
            animationDuration={650}
          />
        ) : null}
      </AreaChart>
    </ChartFrame>
  );
};
