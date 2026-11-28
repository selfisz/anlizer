import { Bar, BarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from 'recharts';
import { REGION_LABELS } from '@/data/seed';
import { formatCompactCurrency } from '@/lib/format';
import type { QuarterSummary } from '@/lib/metrics';
import type { RegionId } from '@/types';
import { AXIS_PROPS, useChartPalette } from './chartTheme';
import { ChartTooltip } from './ChartTooltip';
import { ChartFrame } from './ChartFrame';

export interface QuarterChartPoint {
  label: string;
  months: number;
  complete: boolean;
  R1: number;
  R2: number;
  R1avg: number;
  R2avg: number;
}

export const buildQuarterPoints = (
  byRegion: Record<RegionId, QuarterSummary[]>,
): QuarterChartPoint[] => {
  const quarters = [...new Set([...byRegion.R1, ...byRegion.R2].map((item) => item.quarter))].sort((a, b) => a - b);
  return quarters.map((quarter) => {
    const r1 = byRegion.R1.find((item) => item.quarter === quarter);
    const r2 = byRegion.R2.find((item) => item.quarter === quarter);
    const months = Math.max(r1?.months ?? 0, r2?.months ?? 0);
    return {
      label: `Q${quarter}`,
      months,
      complete: (r1?.complete ?? true) && (r2?.complete ?? true),
      R1: r1?.total ?? 0,
      R2: r2?.total ?? 0,
      R1avg: r1?.avgMonthly ?? 0,
      R2avg: r2?.avgMonthly ?? 0,
    };
  });
};

interface QuarterChartProps {
  data: QuarterChartPoint[];
  regions: RegionId[];
  perMonth: boolean;
  onTogglePerMonth: () => void;
}

export const QuarterChart = ({ data, regions, perMonth, onTogglePerMonth }: QuarterChartProps) => {
  const palette = useChartPalette();
  const incomplete = data.filter((point) => !point.complete).map((point) => point.label);

  return (
    <ChartFrame
      title="Ujęcie kwartalne"
      subtitle={
        perMonth
          ? 'Średnia miesięczna w kwartale — ujęcie odporne na niepełne kwartały.'
          : 'Suma wpłat RAZEM w kwartale, z podziałem na rejony.'
      }
      insight={
        incomplete.length > 0
          ? `Kwartał ${incomplete.join(', ')} jest niepełny — do porównań używaj przełącznika „średnio na miesiąc”.`
          : undefined
      }
      actions={
        <button
          type="button"
          onClick={onTogglePerMonth}
          className="no-tap-highlight rounded-lg border border-line px-2.5 py-1 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
        >
          {perMonth ? 'Pokaż sumy' : 'Średnio na miesiąc'}
        </button>
      }
      height={290}
    >
      <BarChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 8 }}>
        <CartesianGrid stroke={palette.grid} strokeDasharray="4 4" vertical={false} />
        <XAxis dataKey="label" {...AXIS_PROPS} stroke={palette.axis} />
        <YAxis
          {...AXIS_PROPS}
          stroke={palette.axis}
          width={62}
          tickFormatter={(value: number) => formatCompactCurrency(value)}
        />
        <Tooltip content={<ChartTooltip unit="PLN" />} cursor={{ fill: palette.grid, opacity: 0.35 }} />
        <Legend wrapperStyle={{ paddingTop: 8 }} />
        {regions.includes('R1') ? (
          <Bar
            dataKey={perMonth ? 'R1avg' : 'R1'}
            name={REGION_LABELS.R1}
            fill={palette.region1}
            radius={[5, 5, 0, 0]}
            animationDuration={650}
          />
        ) : null}
        {regions.includes('R2') ? (
          <Bar
            dataKey={perMonth ? 'R2avg' : 'R2'}
            name={REGION_LABELS.R2}
            fill={palette.region2}
            radius={[5, 5, 0, 0]}
            animationDuration={650}
          />
        ) : null}
      </BarChart>
    </ChartFrame>
  );
};
