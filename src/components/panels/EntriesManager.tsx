import { Database, Pencil, RefreshCw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { MONTH_NAMES, REGION_COLORS, REGION_SHORT } from '@/data/seed';
import { formatCurrency, formatInteger } from '@/lib/format';
import type { MonthEntry } from '@/types';

interface EntriesManagerProps {
  entries: MonthEntry[];
  onEdit: (entry: MonthEntry) => void;
  onRemove: (id: string) => void;
  onReset: () => void;
}

export const EntriesManager = ({ entries, onEdit, onRemove, onReset }: EntriesManagerProps) => {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <Card>
      <CardHeader
        title="Zapisane dane"
        subtitle={`${entries.length} ${entries.length === 1 ? 'wiersz' : 'wierszy'} w pamięci przeglądarki (localStorage). Dane nie opuszczają urządzenia.`}
        icon={<Database size={16} />}
        actions={
          confirmReset ? (
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="danger"
                onClick={() => {
                  onReset();
                  setConfirmReset(false);
                }}
              >
                Potwierdź
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirmReset(false)}>
                Anuluj
              </Button>
            </div>
          ) : (
            <Button size="sm" variant="ghost" icon={<RefreshCw size={14} />} onClick={() => setConfirmReset(true)}>
              Przywróć dane 2026
            </Button>
          )
        }
      />
      <div className="scrollbar-slim max-h-[26rem] overflow-y-auto">
        <ul className="divide-y divide-line">
          {entries.map((entry) => {
            const total = entry.commission + entry.noCommission;
            return (
              <li key={entry.id} className="flex items-center gap-3 px-4 py-2.5 sm:px-5">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: REGION_COLORS[entry.region] }} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">
                    {REGION_SHORT[entry.region]} · {MONTH_NAMES[entry.month - 1]} {entry.year}
                    {entry.incomplete ? <Badge tone="warn" className="ml-2">niepełny</Badge> : null}
                  </p>
                  <p className="tabular truncate text-xs text-ink-muted">
                    RAZEM {formatCurrency(total)} · zwroty {formatCurrency(entry.refunds)} ·{' '}
                    {formatInteger(entry.transfers)} przelewów
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Edytuj ${MONTH_NAMES[entry.month - 1]}`}
                    onClick={() => onEdit(entry)}
                    icon={<Pencil size={14} />}
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Usuń ${MONTH_NAMES[entry.month - 1]}`}
                    onClick={() => onRemove(entry.id)}
                    icon={<Trash2 size={14} />}
                    className="text-rose-500 hover:bg-rose-500/10 hover:text-rose-600"
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
};
