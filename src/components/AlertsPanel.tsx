import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { AlertItem } from '@/types';

interface AlertsPanelProps {
  alerts: AlertItem[];
}

const INITIAL_VISIBLE = 5;

export const AlertsPanel = ({ alerts }: AlertsPanelProps) => {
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
                    Wartość <span className="font-semibold text-ink">{alert.value}</span> przy progu {alert.threshold}
                    {' · '}
                    {alert.note}
                  </p>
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
