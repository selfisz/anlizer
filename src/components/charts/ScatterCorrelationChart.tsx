import { CartesianGrid, Legend, ReferenceLine, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from 'recharts';
import { REGION_LABELS } from '@/data/seed';
import { formatCompactCurrency, formatInteger, formatNumber } from '@/lib/format';
import type { ScatterSeries } from '@/lib/series';
import { AXIS_PROPS, useChartPalette } from './chartTheme';
import { ChartFrame } from './ChartFrame';

interface ScatterCorrelationChartProps {
  series: ScatterSeries[];
}

interface PointPayload {
  transfers: number;
  total: number;
  label: string;
}

/** Zaokrąglenie granic osi w dół i w górę do czytelnego kroku. */
const roundedDomain = (values: number[], step: number): [number, number] => {
  if (values.length === 0) return [0, step];
  return [Math.floor(Math.min(...values) / step) * step, Math.ceil(Math.max(...values) / step) * step];
};

export const ScatterCorrelationChart = ({ series }: ScatterCorrelationChartProps) => {
  const palette = useChartPalette();
  const colorFor = (region: string) => (region === 'R1' ? palette.region1 : palette.region2);

  const allPoints = series.flatMap((item) => item.points);
  const xDomain = roundedDomain(allPoints.map((point) => point.transfers), 100);
  const yDomain = roundedDomain(
    [...allPoints.map((point) => point.total), ...series.flatMap((item) => item.line.map((point) => point.fit))],
    500_000,
  );

  const summary = series
    .map((item) => `${REGION_LABELS[item.region]}: R² = ${formatNumber(item.r2, 3)}`)
    .join(' · ');

  return (
    <ChartFrame
      title="Liczba przelewów a kwota (korelacja)"
      subtitle="Każdy punkt to jeden miesiąc. Linia przerywana to regresja liniowa RAZEM = f(ZDP) dla rejonu."
      insight={`${summary}. Im wyższe R², tym pewniej liczbę przelewów można stosować jako predyktor kwoty.`}
      height={310}
    >
      <ScatterChart margin={{ top: 12, right: 16, bottom: 8, left: 8 }}>
        <CartesianGrid stroke={palette.grid} strokeDasharray="4 4" />
        <XAxis
          type="number"
          dataKey="transfers"
          name="Liczba przelewów"
          domain={xDomain}
          allowDecimals={false}
          tickCount={6}
          {...AXIS_PROPS}
          stroke={palette.axis}
          tickFormatter={(value: number) => formatInteger(value)}
        />
        <YAxis
          type="number"
          dataKey="total"
          name="RAZEM"
          domain={yDomain}
          tickCount={6}
          {...AXIS_PROPS}
          stroke={palette.axis}
          width={62}
          tickFormatter={(value: number) => formatCompactCurrency(value)}
        />
        <ZAxis range={[70, 70]} />
        <Tooltip
          cursor={{ strokeDasharray: '4 4', stroke: palette.axis }}
          content={({ active, payload }) => {
            if (!active || !payload || payload.length === 0) return null;
            const point = payload[0].payload as PointPayload;
            return (
              <div
                className="tabular rounded-xl border px-3 py-2 text-xs shadow-lg"
                style={{ background: palette.tooltipBg, borderColor: palette.tooltipBorder }}
              >
                <p className="mb-1 font-semibold text-ink">{point.label}</p>
                <p className="text-ink-muted">
                  ZDP: <span className="font-semibold text-ink">{formatInteger(point.transfers)}</span>
                </p>
                <p className="text-ink-muted">
                  RAZEM: <span className="font-semibold text-ink">{formatCompactCurrency(point.total)} zł</span>
                </p>
              </div>
            );
          }}
        />
        <Legend wrapperStyle={{ paddingTop: 8 }} />
        {series.map((item) => (
          <ReferenceLine
            key={`fit-${item.region}`}
            segment={[
              { x: item.line[0].transfers, y: item.line[0].fit },
              { x: item.line[1].transfers, y: item.line[1].fit },
            ]}
            stroke={colorFor(item.region)}
            strokeDasharray="6 4"
            strokeWidth={1.75}
            ifOverflow="extendDomain"
          />
        ))}
        {series.map((item) => (
          <Scatter
            key={item.region}
            name={`${REGION_LABELS[item.region]} (R² ${formatNumber(item.r2, 2)})`}
            data={item.points}
            fill={colorFor(item.region)}
            fillOpacity={0.85}
            animationDuration={650}
          />
        ))}
      </ScatterChart>
    </ChartFrame>
  );
};
