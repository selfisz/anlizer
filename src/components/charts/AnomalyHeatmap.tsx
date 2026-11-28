import clsx from 'clsx';
import { useMemo, useState } from 'react';
import { Card, CardHeader } from '@/components/ui/Card';
import { formatCurrency, formatInteger, formatNumber, formatPercent } from '@/lib/format';
import type { HeatmapMetricKey, HeatmapRow } from '@/lib/series';
import { useThemeMode } from '@/theme-context';

interface AnomalyHeatmapProps {
  rows: HeatmapRow[];
}

interface SelectedCell {
  metricKey: HeatmapMetricKey;
  metricLabel: string;
  month: number;
  monthLabel: string;
  value: number;
  z: number;
}

const cellColor = (z: number, isDark: boolean): string => {
  const intensity = Math.min(Math.abs(z) / 2.2, 1);
  const alpha = 0.1 + intensity * (isDark ? 0.58 : 0.72);
  if (Math.abs(z) < 0.5) return isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(148, 163, 184, 0.12)';
  if (z >= 0) return `rgba(244, 63, 94, ${alpha.toFixed(3)})`;
  return `rgba(13, 148, 136, ${alpha.toFixed(3)})`;
};

const formatCell = (key: HeatmapMetricKey, value: number): string => {
  if (key === 'transfers') return formatInteger(value);
  if (key === 'refundRate') return formatPercent(value, 1);
  if (key === 'noCommissionShare') return formatPercent(value, 2);
  return formatCurrency(value, 0);
};

const zLabel = (z: number): string => {
  const abs = Math.abs(z);
  if (abs >= 2) return z > 0 ? 'mocno powyżej średniej' : 'mocno poniżej średniej';
  if (abs >= 1) return z > 0 ? 'powyżej średniej' : 'poniżej średniej';
  return 'blisko średniej okresu';
};

export const AnomalyHeatmap = ({ rows }: AnomalyHeatmapProps) => {
  const { isDark } = useThemeMode();
  const months = rows[0]?.cells ?? [];
  const [selected, setSelected] = useState<SelectedCell | null>(null);

  const topAnomalies = useMemo(() => {
    const flat: SelectedCell[] = [];
    for (const row of rows) {
      for (const cell of row.cells) {
        if (Math.abs(cell.z) >= 1.5) {
          flat.push({
            metricKey: row.key,
            metricLabel: row.label,
            month: cell.month,
            monthLabel: cell.label,
            value: cell.value,
            z: cell.z,
          });
        }
      }
    }
    return flat.sort((a, b) => Math.abs(b.z) - Math.abs(a.z)).slice(0, 5);
  }, [rows]);

  return (
    <Card>
      <CardHeader
        title="Mapa cieplna anomalii"
        subtitle="W komórce widać wartość i z-score. Czerwony = powyżej średniej okresu, teal = poniżej. Stuknij komórkę, żeby zobaczyć opis."
      />

      <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 text-[11px] text-ink-muted sm:px-5">
        <span className="font-medium text-ink-faint">Legenda</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-6 rounded" style={{ background: cellColor(-2, isDark) }} />
          poniżej
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-6 rounded" style={{ background: cellColor(0, isDark) }} />
          norma
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-6 rounded" style={{ background: cellColor(2, isDark) }} />
          powyżej
        </span>
        <span className="text-ink-faint">|z| ≥ 2 = mocna anomalia</span>
      </div>

      <div className="scrollbar-slim overflow-x-auto px-3 pb-3 pt-3 sm:px-5">
        <table className="w-full min-w-[720px] border-separate border-spacing-1.5 text-xs">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 bg-surface px-2 py-1.5 text-left font-medium text-ink-faint">
                Wskaźnik
              </th>
              {months.map((cell) => (
                <th key={cell.month} className="px-1 py-1.5 text-center font-medium text-ink-faint">
                  {cell.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key}>
                <th className="sticky left-0 z-10 whitespace-nowrap bg-surface px-2 py-1 text-left text-[12px] font-semibold text-ink-muted">
                  {row.label}
                </th>
                {row.cells.map((cell) => {
                  const isHot = Math.abs(cell.z) >= 2;
                  const isSelected =
                    selected?.metricKey === row.key && selected.month === cell.month;
                  return (
                    <td key={`${row.key}-${cell.month}`} className="p-0">
                      <button
                        type="button"
                        onClick={() =>
                          setSelected({
                            metricKey: row.key,
                            metricLabel: row.label,
                            month: cell.month,
                            monthLabel: cell.label,
                            value: cell.value,
                            z: cell.z,
                          })
                        }
                        className={clsx(
                          'no-tap-highlight flex min-h-[3.25rem] w-full min-w-[4.5rem] flex-col items-center justify-center rounded-xl px-1.5 py-1.5 transition-all',
                          isSelected && 'ring-2 ring-brand-600 ring-offset-1 ring-offset-surface',
                          isHot && 'shadow-sm',
                        )}
                        style={{ background: cellColor(cell.z, isDark) }}
                      >
                        <span className="tabular text-[11px] font-semibold leading-tight text-ink">
                          {formatCell(row.key, cell.value)}
                        </span>
                        <span
                          className={clsx(
                            'tabular mt-0.5 text-[10px] font-medium',
                            Math.abs(cell.z) >= 2
                              ? 'text-ink'
                              : 'text-ink-muted',
                          )}
                        >
                          z {formatNumber(cell.z, 1)}
                        </span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected ? (
        <div className="animate-fade-in mx-4 mb-4 rounded-2xl border border-line bg-surface-muted/60 px-4 py-3 sm:mx-5">
          <p className="text-sm font-semibold text-ink">
            {selected.metricLabel} · {selected.monthLabel}
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            Wartość {formatCell(selected.metricKey, selected.value)} · z-score{' '}
            {formatNumber(selected.z, 2)} ({zLabel(selected.z)}).
            {Math.abs(selected.z) >= 2
              ? ' To miesiąc do wyjaśnienia w pierwszej kolejności.'
              : Math.abs(selected.z) >= 1.5
                ? ' Warto mieć na radarze.'
                : ' Bez alarmu — w granicach typowej zmienności.'}
          </p>
        </div>
      ) : null}

      {topAnomalies.length > 0 ? (
        <div className="border-t border-line px-4 py-4 sm:px-5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-faint">
            Najmocniejsze odstępstwa
          </p>
          <ul className="mt-2 space-y-2">
            {topAnomalies.map((item) => (
              <li key={`${item.metricKey}-${item.month}`}>
                <button
                  type="button"
                  onClick={() => setSelected(item)}
                  className="no-tap-highlight w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-left transition-colors hover:bg-surface-muted"
                >
                  <p className="text-sm font-medium text-ink">
                    {item.metricLabel} · {item.monthLabel}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {formatCell(item.metricKey, item.value)} · z {formatNumber(item.z, 2)} · {zLabel(item.z)}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="border-t border-line px-4 py-3 text-xs text-ink-muted sm:px-5">
          W wybranym zakresie nie ma mocnych anomalii (|z| ≥ 1,5).
        </p>
      )}
    </Card>
  );
};
