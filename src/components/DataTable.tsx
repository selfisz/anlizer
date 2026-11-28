import clsx from 'clsx';
import { ArrowDown, ArrowUp, ArrowUpDown, Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { REGION_COLORS, REGION_SHORT } from '@/data/seed';
import { downloadCsv, rowsToCsv } from '@/lib/csv';
import { formatCurrency, formatInteger, formatNumber, formatPercent, formatSignedPercent } from '@/lib/format';
import { aggregate } from '@/lib/metrics';
import type { MonthMetrics, RegionFilter } from '@/types';

type SortKey =
  | 'region'
  | 'month'
  | 'commission'
  | 'noCommission'
  | 'total'
  | 'refunds'
  | 'grandTotal'
  | 'transfers'
  | 'net'
  | 'avgTransfer'
  | 'refundRate'
  | 'refundsPerTransfer'
  | 'noCommissionShare'
  | 'totalPerWorkingDay'
  | 'totalMoM';

interface ColumnDefinition {
  key: SortKey;
  label: string;
  title?: string;
  align: 'left' | 'right';
  render: (row: MonthMetrics) => string;
  sticky?: boolean;
}

const COLUMNS: ColumnDefinition[] = [
  { key: 'region', label: 'Rejon', align: 'left', render: (row) => REGION_SHORT[row.region], sticky: true },
  { key: 'month', label: 'Miesiąc', align: 'left', render: (row) => row.monthLabel },
  { key: 'commission', label: 'Prowizyjne', align: 'right', render: (row) => formatNumber(row.commission) },
  { key: 'noCommission', label: 'Bezprowizyjne', align: 'right', render: (row) => formatNumber(row.noCommission) },
  { key: 'total', label: 'RAZEM', align: 'right', render: (row) => formatNumber(row.total) },
  { key: 'refunds', label: 'Zwroty', align: 'right', render: (row) => formatNumber(row.refunds) },
  { key: 'grandTotal', label: 'RAZEM WSZYSTKO', align: 'right', render: (row) => formatNumber(row.grandTotal) },
  { key: 'transfers', label: 'ZDP', title: 'Liczba przelewów', align: 'right', render: (row) => formatInteger(row.transfers) },
  { key: 'net', label: 'Netto', title: 'RAZEM − ZWROTY', align: 'right', render: (row) => formatNumber(row.net) },
  { key: 'avgTransfer', label: 'Śr. przelew', title: 'RAZEM / ZDP', align: 'right', render: (row) => formatNumber(row.avgTransfer) },
  { key: 'refundRate', label: 'Stopa zwr.', title: 'ZWROTY / RAZEM', align: 'right', render: (row) => formatPercent(row.refundRate) },
  {
    key: 'refundsPerTransfer',
    label: 'Zwroty/przelew',
    align: 'right',
    render: (row) => formatNumber(row.refundsPerTransfer),
  },
  {
    key: 'noCommissionShare',
    label: 'Udział bezprow.',
    align: 'right',
    render: (row) => formatPercent(row.noCommissionShare, 3),
  },
  {
    key: 'totalPerWorkingDay',
    label: 'RAZEM / dzień rob.',
    title: 'Kalendarz dni roboczych PL',
    align: 'right',
    render: (row) => formatNumber(row.totalPerWorkingDay, 0),
  },
  { key: 'totalMoM', label: 'm/m', title: 'Dynamika RAZEM', align: 'right', render: (row) => formatSignedPercent(row.totalMoM) },
];

interface DataTableProps {
  rows: MonthMetrics[];
  region: RegionFilter;
}

export const DataTable = ({ rows, region }: DataTableProps) => {
  const [sortKey, setSortKey] = useState<SortKey>('month');
  const [direction, setDirection] = useState<'asc' | 'desc'>('asc');

  const sorted = useMemo(() => {
    const factor = direction === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      if (sortKey === 'region') return factor * a.region.localeCompare(b.region) || a.month - b.month;
      const left = a[sortKey];
      const right = b[sortKey];
      const leftValue = left === null ? Number.NEGATIVE_INFINITY : Number(left);
      const rightValue = right === null ? Number.NEGATIVE_INFINITY : Number(right);
      if (leftValue === rightValue) return a.region.localeCompare(b.region);
      return factor * (leftValue - rightValue);
    });
  }, [rows, sortKey, direction]);

  const totals = useMemo(() => aggregate(rows, region), [rows, region]);

  const toggleSort = (key: SortKey) => {
    if (key === sortKey) {
      setDirection((current) => (current === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setDirection(key === 'month' || key === 'region' ? 'asc' : 'desc');
    }
  };

  const handleExport = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsv(`analiza-rejonow-${stamp}.csv`, rowsToCsv(sorted));
  };

  return (
    <Card>
      <CardHeader
        title="Dane i wskaźniki"
        subtitle="Kliknij nagłówek, aby posortować. Kwoty w PLN, format polski. Eksport zapisuje aktualny widok wraz z kolejnością sortowania."
        actions={
          <Button size="sm" variant="secondary" icon={<Download size={14} />} onClick={handleExport}>
            Eksport CSV
          </Button>
        }
      />
      <div className="scrollbar-slim overflow-x-auto">
        <table className="w-full min-w-[1180px] border-collapse text-xs">
          <thead>
            <tr className="border-y border-line bg-surface-muted/70">
              {COLUMNS.map((column) => {
                const active = column.key === sortKey;
                return (
                  <th
                    key={column.key}
                    scope="col"
                    title={column.title}
                    className={clsx(
                      'whitespace-nowrap px-3 py-2.5 font-medium',
                      column.align === 'right' ? 'text-right' : 'text-left',
                      column.sticky && 'sticky left-0 z-10 bg-surface-muted',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort(column.key)}
                      className={clsx(
                        'no-tap-highlight inline-flex items-center gap-1 rounded transition-colors',
                        column.align === 'right' && 'flex-row-reverse',
                        active ? 'text-ink' : 'text-ink-muted hover:text-ink',
                      )}
                    >
                      {column.label}
                      {active ? (
                        direction === 'asc' ? (
                          <ArrowUp size={12} />
                        ) : (
                          <ArrowDown size={12} />
                        )
                      ) : (
                        <ArrowUpDown size={12} className="opacity-40" />
                      )}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              <tr key={row.id} className="border-b border-line/70 transition-colors hover:bg-surface-muted/60">
                {COLUMNS.map((column) => (
                  <td
                    key={column.key}
                    className={clsx(
                      'tabular whitespace-nowrap px-3 py-2',
                      column.align === 'right' ? 'text-right' : 'text-left',
                      column.sticky && 'sticky left-0 z-10 bg-surface',
                      column.key === 'total' && 'font-semibold text-ink',
                      column.key === 'refundRate' && row.refundRate >= 20 && 'font-semibold text-rose-600 dark:text-rose-400',
                      column.key === 'totalMoM' &&
                        row.totalMoM !== null &&
                        (row.totalMoM > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'),
                    )}
                  >
                    {column.key === 'region' ? (
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <span className="h-2 w-2 rounded-full" style={{ background: REGION_COLORS[row.region] }} />
                        {column.render(row)}
                      </span>
                    ) : column.key === 'month' ? (
                      <span className="inline-flex items-center gap-1.5">
                        {column.render(row)}
                        {row.incomplete ? <Badge tone="warn">niepełny</Badge> : null}
                      </span>
                    ) : (
                      column.render(row)
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-line bg-surface-muted/70 font-semibold">
              <td className="sticky left-0 z-10 bg-surface-muted px-3 py-2.5 text-left">Razem</td>
              <td className="px-3 py-2.5 text-left text-ink-muted">{totals.months} mies.</td>
              <td className="tabular px-3 py-2.5 text-right">{formatNumber(totals.commission)}</td>
              <td className="tabular px-3 py-2.5 text-right">{formatNumber(totals.noCommission)}</td>
              <td className="tabular px-3 py-2.5 text-right">{formatNumber(totals.total)}</td>
              <td className="tabular px-3 py-2.5 text-right">{formatNumber(totals.refunds)}</td>
              <td className="tabular px-3 py-2.5 text-right">{formatNumber(totals.grandTotal)}</td>
              <td className="tabular px-3 py-2.5 text-right">{formatInteger(totals.transfers)}</td>
              <td className="tabular px-3 py-2.5 text-right">{formatNumber(totals.net)}</td>
              <td className="tabular px-3 py-2.5 text-right">{formatNumber(totals.avgTransfer)}</td>
              <td className="tabular px-3 py-2.5 text-right">{formatPercent(totals.refundRate)}</td>
              <td className="tabular px-3 py-2.5 text-right">{formatNumber(totals.refundsPerTransfer)}</td>
              <td className="tabular px-3 py-2.5 text-right">{formatPercent(totals.noCommissionShare, 3)}</td>
              <td className="px-3 py-2.5 text-right text-ink-faint">—</td>
              <td className="px-3 py-2.5 text-right text-ink-faint">—</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="border-t border-line px-4 py-3 text-xs text-ink-muted sm:px-5">
        Suma kontrolna okresu: {formatCurrency(totals.total)} wpłat + {formatCurrency(totals.refunds)} zwrotów ={' '}
        {formatCurrency(totals.grandTotal)} obrotu obsłużonego.
      </p>
    </Card>
  );
};
