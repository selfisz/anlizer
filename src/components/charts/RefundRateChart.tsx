import { Bar, CartesianGrid, ComposedChart, Legend, Line, ReferenceArea, Tooltip, XAxis, YAxis } from 'recharts';
import { REGION_LABELS } from '@/data/seed';
import { formatCompactCurrency, formatNumber } from '@/lib/format';
import type { MonthlyPoint } from '@/lib/series';
import type { RegionId, ThresholdConfig } from '@/types';
import { AXIS_PROPS, useChartPalette } from './chartTheme';
import { ChartTooltip } from './ChartTooltip';
import { ChartFrame } from './ChartFrame';

interface RefundRateChartProps {
  data: MonthlyPoint[];
  regions: RegionId[];
  thresholds: ThresholdConfig;
}

export const RefundRateChart = ({ data, regions, thresholds }: RefundRateChartProps) => {
  const palette = useChartPalette();
  const singleRegion = regions.length === 1 ? regions[0] : null;
  const bandRegion = singleRegion ?? 'R1';
  const config = thresholds[bandRegion];
  const maxRate = Math.max(
    config.refundRateAlert * 1.2,
    ...data.map((point) => Math.max(point.refundRate, point.r1RefundRate ?? 0, point.r2RefundRate ?? 0)),
  );

  return (
    <ChartFrame
      title="Zwroty i stopa zwrotów w czasie"
      subtitle={
        singleRegion
          ? `Słupki to kwota zwrotów, linia — stopa zwrotów. Pasma odpowiadają progom alertowym dla ${REGION_LABELS[singleRegion].toLowerCase()}.`
          : 'Słupki to łączna kwota zwrotów, linie — stopa zwrotów w każdym rejonie. Pasma pokazują progi Rejonu I.'
      }
      insight={`Próg ostrzegawczy ${formatNumber(config.refundRateWarn, 0)} %, alarmowy ${formatNumber(config.refundRateAlert, 0)} % — progi można zmienić w zakładce „Ustawienia”.`}
      height={310}
    >
      <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
        <CartesianGrid stroke={palette.grid} strokeDasharray="4 4" vertical={false} />
        <XAxis dataKey="label" {...AXIS_PROPS} stroke={palette.axis} />
        <YAxis
          yAxisId="amount"
          {...AXIS_PROPS}
          stroke={palette.axis}
          width={56}
          tickFormatter={(value: number) => formatCompactCurrency(value)}
        />
        <YAxis
          yAxisId="rate"
          orientation="right"
          domain={[0, Math.ceil(maxRate / 10) * 10]}
          {...AXIS_PROPS}
          stroke={palette.axis}
          width={44}
          tickFormatter={(value: number) => `${formatNumber(value, 0)}%`}
        />
        <ReferenceArea
          yAxisId="rate"
          y1={config.refundRateWarn}
          y2={config.refundRateAlert}
          fill={palette.warnBand}
          strokeOpacity={0}
        />
        <ReferenceArea
          yAxisId="rate"
          y1={config.refundRateAlert}
          y2={Math.ceil(maxRate / 10) * 10}
          fill={palette.alertBand}
          strokeOpacity={0}
        />
        <Tooltip
          content={
            <ChartTooltip
              unitByKey={{ refunds: 'PLN', refundRate: '%', r1RefundRate: '%', r2RefundRate: '%' }}
            />
          }
          cursor={{ fill: palette.grid, opacity: 0.35 }}
        />
        <Legend wrapperStyle={{ paddingTop: 8 }} />
        <Bar
          yAxisId="amount"
          dataKey="refunds"
          name="Kwota zwrotów"
          fill={palette.refunds}
          fillOpacity={0.35}
          radius={[5, 5, 0, 0]}
          animationDuration={650}
        />
        {singleRegion ? (
          <Line
            yAxisId="rate"
            type="monotone"
            dataKey="refundRate"
            name="Stopa zwrotów"
            stroke={palette.refunds}
            strokeWidth={2.5}
            dot={{ r: 3, strokeWidth: 0, fill: palette.refunds }}
            animationDuration={650}
          />
        ) : (
          <>
            <Line
              yAxisId="rate"
              type="monotone"
              dataKey="r1RefundRate"
              name={`Stopa — ${REGION_LABELS.R1}`}
              stroke={palette.region1}
              strokeWidth={2.5}
              dot={{ r: 3, strokeWidth: 0, fill: palette.region1 }}
              connectNulls
              animationDuration={650}
            />
            <Line
              yAxisId="rate"
              type="monotone"
              dataKey="r2RefundRate"
              name={`Stopa — ${REGION_LABELS.R2}`}
              stroke={palette.region2}
              strokeWidth={2.5}
              dot={{ r: 3, strokeWidth: 0, fill: palette.region2 }}
              connectNulls
              animationDuration={650}
            />
          </>
        )}
      </ComposedChart>
    </ChartFrame>
  );
};
