import { CartesianGrid, Legend, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts';
import { REGION_LABELS } from '@/data/seed';
import { formatCompactCurrency, formatInteger, formatNumber } from '@/lib/format';
import { metricDefinition } from '@/lib/series';
import type { MetricPivotPoint } from '@/lib/series';
import type { MetricKey, RegionId } from '@/types';
import { AXIS_PROPS, useChartPalette } from './chartTheme';
import { ChartTooltip } from './ChartTooltip';
import { ChartFrame } from './ChartFrame';

interface MonthlyTrendChartProps {
  data: MetricPivotPoint[];
  metric: MetricKey;
  regions: RegionId[];
}

export const MonthlyTrendChart = ({ data, metric, regions }: MonthlyTrendChartProps) => {
  const palette = useChartPalette();
  const definition = metricDefinition(metric);
  const unit = definition.unit === 'szt.' ? 'szt.' : definition.unit === '%' ? '%' : 'PLN';

  const tickFormatter = (value: number) => {
    if (definition.unit === 'szt.') return formatInteger(value);
    if (definition.unit === '%') return formatNumber(value, 0);
    return formatCompactCurrency(value);
  };

  return (
    <ChartFrame
      title={`Trend miesięczny — ${definition.label.toLowerCase()}`}
      subtitle={`${definition.description}. Przełącznik metryki zmienia tę serię oraz tabelę pod wykresami.`}
      height={300}
    >
      <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 8 }}>
        <CartesianGrid stroke={palette.grid} strokeDasharray="4 4" vertical={false} />
        <XAxis dataKey="label" {...AXIS_PROPS} stroke={palette.axis} />
        <YAxis {...AXIS_PROPS} stroke={palette.axis} width={62} tickFormatter={tickFormatter} />
        <Tooltip content={<ChartTooltip unit={unit} />} cursor={{ stroke: palette.grid, strokeWidth: 2 }} />
        <Legend iconType="plainline" wrapperStyle={{ paddingTop: 8 }} />
        {regions.includes('R1') ? (
          <Line
            type="monotone"
            dataKey="R1"
            name={REGION_LABELS.R1}
            stroke={palette.region1}
            strokeWidth={2.5}
            dot={{ r: 3, strokeWidth: 0, fill: palette.region1 }}
            activeDot={{ r: 5 }}
            connectNulls
            animationDuration={650}
          />
        ) : null}
        {regions.includes('R2') ? (
          <Line
            type="monotone"
            dataKey="R2"
            name={REGION_LABELS.R2}
            stroke={palette.region2}
            strokeWidth={2.5}
            dot={{ r: 3, strokeWidth: 0, fill: palette.region2 }}
            activeDot={{ r: 5 }}
            connectNulls
            animationDuration={650}
          />
        ) : null}
        {regions.length > 1 ? (
          <Line
            type="monotone"
            dataKey="ALL"
            name="Oba rejony"
            stroke={palette.accent}
            strokeWidth={1.5}
            strokeDasharray="5 4"
            dot={false}
            animationDuration={650}
          />
        ) : null}
      </LineChart>
    </ChartFrame>
  );
};
