import { AlertTriangle, CheckCircle2, ExternalLink, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { AlertItem } from '@/types';

interface AlertsPanelProps {
  alerts: AlertItem[];
  /** Deep-link do wiersza Tabeli (P1.6). */
  onOpenInTable?: (alert: AlertItem) => void;
}

const INITIAL_VISIBLE = 5;

export const AlertsPanel = ({ alerts, onOpenInTable }: AlertsPanelProps) => {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? alerts : alerts.slice(0, INITIAL_VISIBLE);
  const alertCount = alerts.filter((item) => item.severity === 'alert').length;
  const warnCount = alerts.length - alertCount;

  return (
    <Card>
      <CardHeader
        title="Alerty progowe"
        subtitle="Progi z sekcji 9.3 raportu, wyznaczone osobno dla każdego rejonu regułą Q3 + 1,5·IQR."
        icon={<ShieldAlert size={16} />}
        actions={
          <div className="flex items-center gap-1.5">
            {alertCount > 0 ? <Badge tone="negative">{alertCount} alarmowych</Badge> : null}
            {warnCount > 0 ? <Badge tone="warn">{warnCount} ostrzegawczych</Badge> : null}
          </div>
        }
      />

      {alerts.length === 0 ? (
        <div className="flex items-center gap-3 px-4 py-6 sm:px-5">
          <CheckCircle2 className="shrink-0 text-emerald-500" size={20} />
          <p className="text-sm text-ink-muted">
            Żaden wskaźnik w wybranym zakresie nie przekracza progów ostrzegawczych.
          </p>
        </div>
      ) : (
        <>
          <ul className="divide-y divide-line">
            {visible.map((alert) => (
              <li key={alert.id} className="flex items-start gap-3 px-4 py-3 sm:px-5">
                <span
                  className={
                    alert.severity === 'alert'
                      ? 'mt-0.5 shrink-0 text-rose-500'
                      : 'mt-0.5 shrink-0 text-amber-500'
                  }
                >
                  <AlertTriangle size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <p className="text-sm font-medium text-ink">{alert.metric}</p>
                    <p className="text-xs text-ink-faint">{alert.monthLabel}</p>
                  </div>
                  <p className="tabular mt-0.5 text-xs text-ink-muted">
                    Wartość <span className="font-semibold text-ink">{alert.value}</span> przy progu{' '}
                    {alert.threshold}
                    {' · '}
                    {alert.note}
                  </p>
                  {alert.priorMonths.length > 0 ? (
                    <p className="mt-1.5 text-[11px] leading-relaxed text-ink-faint">
                      <span className="font-medium text-ink-muted">3 poprzednie:</span>{' '}
                      {alert.priorMonths
                        .map((p) => `${p.monthLabel} ${p.value}`)
                        .join(' · ')}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-[11px] text-ink-faint">Brak wcześniejszych miesięcy w serii.</p>
                  )}
                  {onOpenInTable && alert.entryId ? (
                    <button
                      type="button"
                      onClick={() => onOpenInTable(alert)}
                      className="no-tap-highlight mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-lg px-0 text-xs font-medium text-brand-700 transition hover:text-brand-800 dark:text-brand-300 dark:hover:text-brand-200"
                    >
                      <ExternalLink size={12} />
                      Otwórz w Tabeli
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
          {alerts.length > INITIAL_VISIBLE ? (
            <div className="border-t border-line px-4 py-3 sm:px-5">
              <Button size="sm" variant="ghost" onClick={() => setExpanded((current) => !current)}>
                {expanded ? 'Pokaż mniej' : `Pokaż wszystkie (${alerts.length})`}
              </Button>
            </div>
          ) : null}
        </>
      )}
    </Card>
  );
};
