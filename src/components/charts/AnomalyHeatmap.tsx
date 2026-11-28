import { Card, CardHeader } from '@/components/ui/Card';
import { formatCurrency, formatInteger, formatNumber, formatPercent } from '@/lib/format';
import type { HeatmapMetricKey, HeatmapRow } from '@/lib/series';
import { useThemeMode } from '@/theme-context';

interface AnomalyHeatmapProps {
  rows: HeatmapRow[];
}

const cellColor = (z: number, isDark: boolean): string => {
  const intensity = Math.min(Math.abs(z) / 2.5, 1);
  const alpha = 0.08 + intensity * (isDark ? 0.62 : 0.78);
  if (z >= 0) return `rgba(244, 63, 94, ${alpha.toFixed(3)})`;
  return `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
};

const formatCell = (key: HeatmapMetricKey, value: number): string => {
  if (key === 'transfers') return formatInteger(value);
  if (key === 'refundRate') return formatPercent(value, 1);
  if (key === 'noCommissionShare') return formatPercent(value, 2);
  return formatCurrency(value, 0);
};

export const AnomalyHeatmap = ({ rows }: AnomalyHeatmapProps) => {
  const { isDark } = useThemeMode();
  const months = rows[0]?.cells ?? [];

  return (
    <Card>
      <CardHeader
        title="Mapa cieplna anomalii"
        subtitle="Kolor odpowiada wynikowi standaryzowanemu (z-score) w obrębie wybranego zakresu: czerwony — powyżej średniej, niebieski — poniżej."
      />
      <div className="scrollbar-slim overflow-x-auto px-4 pb-4 pt-3 sm:px-5">
        <table className="w-full min-w-[640px] border-separate border-spacing-1 text-xs">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 bg-surface px-2 py-1 text-left font-medium text-ink-faint">Wskaźnik</th>
              {months.map((cell) => (
                <th key={cell.month} className="px-1 py-1 text-center font-medium text-ink-faint">
                  {cell.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key}>
                <th className="sticky left-0 z-10 whitespace-nowrap bg-surface px-2 py-1 text-left font-medium text-ink-muted">
                  {row.label}
                </th>
                {row.cells.map((cell) => (
                  <td
                    key={`${row.key}-${cell.month}`}
                    title={`${row.label}, ${cell.label}: ${formatCell(row.key, cell.value)} (z = ${formatNumber(cell.z, 2)})`}
                    className="tabular rounded-md px-1 py-2 text-center font-medium text-ink transition-colors duration-300"
                    style={{ background: cellColor(cell.z, isDark) }}
                  >
                    {formatNumber(cell.z, 1)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-line px-4 py-3 text-xs leading-relaxed text-ink-muted sm:px-5">
        Wartości |z| ≥ 2 to miesiące odstające. Najedź na komórkę, aby zobaczyć wartość nominalną.
      </p>
    </Card>
  );
};
