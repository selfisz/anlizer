import { useMemo, useState } from 'react';
import { Columns3 } from 'lucide-react';
import clsx from 'clsx';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { EMPLOYEE_REGION_LABELS, regionKey, type EmployeeActivityReport } from '@/data/employees';
import { REGION_COLORS } from '@/data/seed';
import {
  buildPersonalQualityRows,
  sortPersonalQuality,
  type PersonalQualitySortKey,
} from '@/lib/personalQuality';
import { formatInteger, formatPercent } from '@/lib/format';

interface PersonalQualityTableProps {
  reports: EmployeeActivityReport[];
}

const COLS: Array<{ key: PersonalQualitySortKey; label: string; hint: string }> = [
  { key: 'cashShare', label: 'Udział kasowy', hint: 'koszyk / razem' },
  { key: 'cash', label: 'Absolut kasowy', hint: 'szt. koszyka' },
  {
    key: 'wplatyWierzycielowiShare',
    label: 'Wierzycielowi',
    hint: 'sztuki poza sys. · 0 zł rejonowych',
  },
  { key: 'ustaleniaShare', label: 'Ustalenia majątku', hint: 'udział automatycznych ustaleń' },
];

/**
 * §5.2 — ranking 4 kolumn, zero jednego zwycięzcy (HAZO/BKZC nie ginie w „Razem”).
 */
export const PersonalQualityTable = ({ reports }: PersonalQualityTableProps) => {
  const [sortKey, setSortKey] = useState<PersonalQualitySortKey>('cashShare');
  const rows = useMemo(() => buildPersonalQualityRows(reports, { regionOnly: true }), [reports]);
  const sorted = useMemo(() => sortPersonalQuality(rows, sortKey, 'desc'), [rows, sortKey]);

  return (
    <Card>
      <CardHeader
        title="Jakość egzekucji osobowej"
        subtitle="Cztery kolumny: udział kasowy · absolut kasowy · wpłaty wierzycielowi · ustalenia majątku — bez jednego zwycięzcy"
        icon={<Columns3 size={16} />}
        actions={<Badge tone="neutral">{sorted.length} osób</Badge>}
      />
      <div className="px-4 pb-4 sm:px-5">
        <p className="mb-3 text-xs leading-relaxed text-ink-muted">
          HAZO wygląda słabo na % kasowym przez ustalenia; BKZC/BYWT — przez wpłaty wierzycielowi
          (poza systemem, 0 zł rejonowych — nie mylić z kasą). Sortuj kolumnami; nie ma jednej
          „najlepszej” osoby.
        </p>
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full min-w-[720px] border-collapse text-left text-xs">
            <thead className="bg-surface-muted/80 text-ink-muted">
              <tr>
                <th className="px-3 py-2 font-medium">Osoba</th>
                <th className="px-3 py-2 font-medium">Rejon</th>
                {COLS.map((col) => (
                  <th key={col.key} className="px-3 py-2 font-medium">
                    <button
                      type="button"
                      className={clsx(
                        'text-left transition-colors',
                        sortKey === col.key ? 'text-brand-600 dark:text-brand-300' : 'hover:text-ink',
                      )}
                      onClick={() => setSortKey(col.key)}
                      title={col.hint}
                    >
                      {col.label}
                      {sortKey === col.key ? ' ↓' : ''}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {sorted.map((row) => (
                <tr key={row.code} className="tabular text-ink">
                  <td className="px-3 py-2 font-semibold">{row.code}</td>
                  <td className="px-3 py-2">
                    <span className="inline-flex items-center gap-1.5">
                      {row.region ? (
                        <span
                          className="inline-block h-2 w-2 rounded-full"
                          style={{ backgroundColor: REGION_COLORS[row.region] }}
                        />
                      ) : null}
                      {EMPLOYEE_REGION_LABELS[regionKey(row.region)]}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    {formatPercent(row.cashShare, 1)}
                    <span className="ml-1 text-ink-faint">#{row.rankCashShare}</span>
                  </td>
                  <td className="px-3 py-2">
                    {formatInteger(row.cash)}
                    <span className="ml-1 text-ink-faint">#{row.rankCashAbs}</span>
                  </td>
                  <td className="px-3 py-2">
                    {formatPercent(row.wplatyWierzycielowiShare, 1)}
                    <span className="ml-1 text-ink-muted">
                      ({formatInteger(row.wplatyWierzycielowi)})
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    {formatPercent(row.ustaleniaShare, 1)}
                    <span className="ml-1 text-ink-muted">
                      ({formatInteger(row.ustaleniaMajatku)})
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Card>
  );
};
