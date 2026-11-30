import clsx from 'clsx';
import { ArrowDown, ArrowUp, ArrowUpDown, Download } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Segmented } from '@/components/ui/Segmented';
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
  | 'avgTransfer'
  | 'refundRate'
  | 'refundsPerTransfer'
  | 'noCommissionShare'
  | 'totalPerWorkingDay'
  | 'totalMoM';

type Density = 'key' | 'all';

interface ColumnDefinition {
  key: SortKey;
  label: string;
  title?: string;
  align: 'left' | 'right';
  render: (row: MonthMetrics) => string;
  sticky?: boolean;
  essential?: boolean;
}

const COLUMNS: ColumnDefinition[] = [
  { key: 'region', label: 'Rejon', align: 'left', render: (row) => REGION_SHORT[row.region], sticky: true, essential: true },
  { key: 'month', label: 'Miesiąc', align: 'left', render: (row) => row.monthLabel, sticky: true, essential: true },
  { key: 'commission', label: 'Prowizyjne', align: 'right', render: (row) => formatNumber(row.commission, 0), essential: true },
  { key: 'noCommission', label: 'Bezprowizyjne', align: 'right', render: (row) => formatNumber(row.noCommission, 0), essential: true },
  { key: 'total', label: 'RAZEM', align: 'right', render: (row) => formatNumber(row.total, 0), essential: true },
  { key: 'refunds', label: 'Zwroty', align: 'right', render: (row) => formatNumber(row.refunds, 0), essential: true },
  { key: 'refundRate', label: 'Stopa zwr.', title: 'ZWROTY / RAZEM', align: 'right', render: (row) => formatPercent(row.refundRate), essential: true },
  { key: 'transfers', label: 'ZDP', title: 'Liczba przelewów', align: 'right', render: (row) => formatInteger(row.transfers), essential: true },
  { key: 'grandTotal', label: 'RAZEM WSZYSTKO', align: 'right', render: (row) => formatNumber(row.grandTotal, 0) },
  { key: 'avgTransfer', label: 'Śr. przelew', title: 'RAZEM / ZDP', align: 'right', render: (row) => formatNumber(row.avgTransfer) },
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
    render: (row) => formatPercent(row.noCommissionShare, 2),
  },
  {
    key: 'totalPerWorkingDay',
    label: 'RAZEM / dzień rob.',
    title: 'Kalendarz dni roboczych PL',
    align: 'right',
    render: (row) => formatNumber(row.totalPerWorkingDay, 0),
  },
  { key: 'totalMoM', label: 'm/m', title: 'Dynamika RAZEM', align: 'right', render: (row) => formatSignedPercent(row.totalMoM), essential: true },
];

interface DataTableProps {
  rows: MonthMetrics[];
  region: RegionFilter;
  /** false = serie już bez kwot EXFX (przełącznik w filtrze). */
  includeExfx?: boolean;
  /** Wyróżnij wiersz po deep-linku z alertu (P1.6). */
  highlightEntryId?: string | null;
  onHighlightHandled?: () => void;
}

const cellTone = (column: SortKey, row: MonthMetrics): string => {
  if (column === 'commission') return 'font-semibold text-ink';
  if (column === 'refundRate') {
    if (row.refundRate >= 20) return 'font-semibold text-rose-700 dark:text-rose-300';
    if (row.refundRate >= 10) return 'font-medium text-amber-700 dark:text-amber-300';
  }
  if (column === 'refunds' && row.refundRate >= 15) return 'text-rose-700 dark:text-rose-300';
  if (column === 'noCommission' && row.noCommissionShare >= 3) return 'text-amber-700 dark:text-amber-300';
  if (column === 'totalMoM' && row.totalMoM !== null) {
    return row.totalMoM > 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300';
  }
  return 'text-ink';
};

export const DataTable = ({
  rows,
  region,
  includeExfx = true,
  highlightEntryId = null,
  onHighlightHandled,
}: DataTableProps) => {
  const [sortKey, setSortKey] = useState<SortKey>('month');
  const [direction, setDirection] = useState<'asc' | 'desc'>('asc');
  const [density, setDensity] = useState<Density>('key');
  const highlightRef = useRef<HTMLElement | null>(null);

  const visibleColumns = useMemo(
    () => (density === 'key' ? COLUMNS.filter((column) => column.essential) : COLUMNS),
    [density],
  );

  useEffect(() => {
    if (!highlightEntryId) return;
    const node = highlightRef.current;
    if (node) {
      node.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    const timer = window.setTimeout(() => onHighlightHandled?.(), 4000);
    return () => window.clearTimeout(timer);
  }, [highlightEntryId, onHighlightHandled, rows]);

  const sorted = useMemo(() => {
    const factor = direction === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      if (sortKey === 'region') return factor * a.region.localeCompare(b.region) || a.month - b.month;
      if (sortKey === 'month') return factor * (a.month - b.month) || a.region.localeCompare(b.region);
      const left = a[sortKey];
      const right = b[sortKey];
      const leftValue = left === null ? Number.NEGATIVE_INFINITY : Number(left);
      const rightValue = right === null ? Number.NEGATIVE_INFINITY : Number(right);
      if (leftValue === rightValue) return a.region.localeCompare(b.region) || a.month - b.month;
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

  const footerValue = (key: SortKey): string => {
    switch (key) {
      case 'region':
        return 'Razem';
      case 'month':
        return `${totals.months} mies.`;
      case 'commission':
        return formatNumber(totals.commission, 0);
      case 'noCommission':
        return formatNumber(totals.noCommission, 0);
      case 'total':
        return formatNumber(totals.total, 0);
      case 'refunds':
        return formatNumber(totals.refunds, 0);
      case 'grandTotal':
        return formatNumber(totals.grandTotal, 0);
      case 'transfers':
        return formatInteger(totals.transfers);
      case 'avgTransfer':
        return formatNumber(totals.avgTransfer);
      case 'refundRate':
        return formatPercent(totals.refundRate);
      case 'refundsPerTransfer':
        return formatNumber(totals.refundsPerTransfer);
      case 'noCommissionShare':
        return formatPercent(totals.noCommissionShare, 2);
      default:
        return '—';
    }
  };

  return (
    <Card>
      <CardHeader
        title="Dane i wskaźniki"
        subtitle={
          includeExfx
            ? 'Widok kluczowy na start. Czerwone / bursztynowe wyróżnienia = wysokie zwroty lub bezprowizyjne. Eksport zawsze zawiera pełny zestaw kolumn.'
            : 'Serie bez EXFX (przełącznik w filtrze). Czerwone / bursztynowe wyróżnienia = wysokie zwroty lub bezprowizyjne. Eksport odzwierciedla widok.'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {!includeExfx ? <Badge tone="amber">bez EXFX</Badge> : null}
            <Segmented
              ariaLabel="Gęstość kolumn"
              size="sm"
              options={[
                { value: 'key', label: 'Kluczowe' },
                { value: 'all', label: 'Wszystkie' },
              ]}
              value={density}
              onChange={setDensity}
            />
            <Button size="sm" variant="secondary" icon={<Download size={14} />} onClick={handleExport}>
              Eksport CSV
            </Button>
          </div>
        }
      />

      {/* Mobile: stacked cards */}
      <div className="space-y-3 px-3 pb-4 sm:hidden">
        {sorted.map((row) => (
          <article
            key={row.id}
            ref={highlightEntryId === row.id ? (node) => { highlightRef.current = node; } : undefined}
            className={clsx(
              'rounded-2xl border border-line bg-surface-muted/40 p-3.5',
              row.refundRate >= 20 && 'border-rose-500/35',
              highlightEntryId === row.id && 'ring-2 ring-brand-500/60 bg-brand-500/8',
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: REGION_COLORS[row.region] }} />
                <p className="text-sm font-semibold text-ink">
                  {REGION_SHORT[row.region]} · {row.monthLabel}
                </p>
              </div>
              {row.incomplete ? <Badge tone="warn">niepełny</Badge> : null}
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
              <div>
                <dt className="text-ink-faint">Prowizyjne</dt>
                <dd className="tabular font-semibold text-ink">{formatCurrency(row.commission, 0)}</dd>
              </div>
              <div>
                <dt className="text-ink-faint">Zwroty</dt>
                <dd className={clsx('tabular font-semibold', cellTone('refunds', row))}>
                  {formatCurrency(row.refunds, 0)}
                </dd>
              </div>
              <div>
                <dt className="text-ink-faint">Stopa zwrotów</dt>
                <dd className={clsx('tabular font-semibold', cellTone('refundRate', row))}>
                  {formatPercent(row.refundRate)}
                </dd>
              </div>
              <div>
                <dt className="text-ink-faint">ZDP</dt>
                <dd className="tabular font-semibold text-ink">{formatInteger(row.transfers)}</dd>
              </div>
              <div>
                <dt className="text-ink-faint">Bezprowizyjne</dt>
                <dd className={clsx('tabular', cellTone('noCommission', row))}>
                  {formatCurrency(row.noCommission, 0)}
                </dd>
              </div>
              <div>
                <dt className="text-ink-faint">m/m</dt>
                <dd className={clsx('tabular font-medium', cellTone('totalMoM', row))}>
                  {formatSignedPercent(row.totalMoM)}
                </dd>
              </div>
            </dl>
          </article>
        ))}
      </div>

      {/* Desktop / tablet table */}
      <div className="scrollbar-slim hidden overflow-x-auto sm:block">
        <table className="w-full min-w-[720px] border-collapse text-[13px]">
          <thead>
            <tr className="border-y border-line bg-surface-muted/80">
              {visibleColumns.map((column) => {
                const active = column.key === sortKey;
                return (
                  <th
                    key={column.key}
                    scope="col"
                    title={column.title}
                    className={clsx(
                      'whitespace-nowrap px-3 py-3 font-medium',
                      column.align === 'right' ? 'text-right' : 'text-left',
                      column.sticky && 'sticky z-10 bg-surface-muted',
                      column.key === 'region' && 'left-0',
                      column.key === 'month' && 'left-[4.5rem]',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort(column.key)}
                      className={clsx(
                        'no-tap-highlight inline-flex min-h-9 items-center gap-1 rounded-lg px-1 transition-colors',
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
                        <ArrowUpDown size={12} className="opacity-35" />
                      )}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row, index) => (
              <tr
                key={row.id}
                ref={highlightEntryId === row.id ? (node) => { highlightRef.current = node; } : undefined}
                className={clsx(
                  'border-b border-line/70 transition-colors hover:bg-brand-500/5',
                  index % 2 === 1 && 'bg-surface-muted/25',
                  row.refundRate >= 20 && 'bg-rose-500/[0.06]',
                  highlightEntryId === row.id && 'bg-brand-500/12 ring-2 ring-inset ring-brand-500/50',
                )}
              >
                {visibleColumns.map((column) => (
                  <td
                    key={column.key}
                    className={clsx(
                      'tabular whitespace-nowrap px-3 py-2.5',
                      column.align === 'right' ? 'text-right' : 'text-left',
                      column.sticky && 'sticky z-10 bg-surface',
                      column.key === 'region' && 'left-0',
                      column.key === 'month' && 'left-[4.5rem]',
                      cellTone(column.key, row),
                    )}
                  >
                    {column.key === 'region' ? (
                      <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                        <span className="h-2 w-2 rounded-full" style={{ background: REGION_COLORS[row.region] }} />
                        {column.render(row)}
                      </span>
                    ) : column.key === 'month' ? (
                      <span className="inline-flex items-center gap-1.5 text-ink">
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
            <tr className="border-t-2 border-line bg-surface-muted/80 font-semibold text-ink">
              {visibleColumns.map((column) => (
                <td
                  key={column.key}
                  className={clsx(
                    'tabular whitespace-nowrap px-3 py-3',
                    column.align === 'right' ? 'text-right' : 'text-left',
                    column.sticky && 'sticky z-10 bg-surface-muted',
                    column.key === 'region' && 'left-0',
                    column.key === 'month' && 'left-[4.5rem] text-ink-muted font-medium',
                  )}
                >
                  {footerValue(column.key)}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>

      <p className="border-t border-line px-4 py-3 text-xs text-ink-muted sm:px-5">
        Suma kontrolna: {formatCurrency(totals.commission, 0)} prowizyjnych + {formatCurrency(totals.noCommission, 0)}{' '}
        bezprowizyjnych = {formatCurrency(totals.total, 0)} wpłat; zwroty {formatCurrency(totals.refunds, 0)}.
      </p>
    </Card>
  );
};
