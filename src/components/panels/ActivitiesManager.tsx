import { ClipboardList, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Field, Select, TextInput } from '@/components/ui/Field';
import {
  EMPLOYEE_REGION_LABELS,
  hasMonthlyActivityBreakdown,
  regionKey,
  type ActivityCount,
  type EmployeeActivityReport,
  type EmployeeRegion,
} from '@/data/employees';
import { REGION_COLORS } from '@/data/seed';
import { activitiesToCsv } from '@/lib/activityCsv';
import { downloadCsv } from '@/lib/csv';
import { formatInteger } from '@/lib/format';

interface ActivitiesManagerProps {
  reports: EmployeeActivityReport[];
  onUpsert: (report: EmployeeActivityReport) => void;
  onRemove: (code: string) => void;
  onReset: () => void;
}

interface FormState {
  code: string;
  region: 'R1' | 'R2' | 'OUT';
  periodFrom: string;
  periodTo: string;
  /** Jedna linia = nazwa|liczba albo nazwa|liczba|miesiąc */
  lines: string;
}

const emptyForm = (): FormState => ({
  code: '',
  region: 'R1',
  periodFrom: '01.01.2026',
  periodTo: '30.11.2026',
  lines: '',
});

const toForm = (report: EmployeeActivityReport): FormState => {
  const lines = report.activities
    .flatMap((act) => {
      const months = act.byMonth
        ? Object.keys(act.byMonth)
            .map(Number)
            .sort((a, b) => a - b)
        : [];
      if (months.length > 0) {
        return months.map((m) => `${act.name}|${act.byMonth?.[m] ?? 0}|${m}`);
      }
      return [`${act.name}|${act.count}`];
    })
    .join('\n');
  return {
    code: report.code,
    region: report.region === null ? 'OUT' : report.region,
    periodFrom: report.periodFrom,
    periodTo: report.periodTo,
    lines,
  };
};

const parseLines = (text: string): { activities: ActivityCount[]; error: string | null } => {
  const activitiesMap = new Map<string, ActivityCount>();
  const raw = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (raw.length === 0) return { activities: [], error: 'Dodaj co najmniej jedną czynność.' };

  for (const line of raw) {
    const parts = line.split('|').map((p) => p.trim());
    if (parts.length < 2) {
      return { activities: [], error: `Nieprawidłowa linia: „${line}”. Format: nazwa|liczba[|miesiąc]` };
    }
    const name = parts[0];
    const count = Number(parts[1].replace(',', '.').replace(/\s/g, ''));
    if (!name || !Number.isFinite(count) || count < 0) {
      return { activities: [], error: `Nieprawidłowa liczba w linii: „${line}”.` };
    }
    const month = parts[2] !== undefined ? Number(parts[2]) : null;
    if (month !== null && (!Number.isInteger(month) || month < 1 || month > 12)) {
      return { activities: [], error: `Miesiąc musi być 1–12: „${line}”.` };
    }
    const prev = activitiesMap.get(name) ?? { name, count: 0 };
    if (month !== null) {
      const byMonth = { ...(prev.byMonth ?? {}) };
      byMonth[month] = (byMonth[month] ?? 0) + Math.round(count);
      const sum = Object.values(byMonth).reduce<number>((s, v) => s + (v ?? 0), 0);
      activitiesMap.set(name, { name, count: sum, byMonth });
    } else {
      activitiesMap.set(name, {
        name,
        count: prev.count + Math.round(count),
        byMonth: prev.byMonth,
      });
    }
  }
  return { activities: [...activitiesMap.values()], error: null };
};

export const ActivitiesManager = ({
  reports,
  onUpsert,
  onRemove,
  onReset,
}: ActivitiesManagerProps) => {
  const [editing, setEditing] = useState<EmployeeActivityReport | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const hasMonthly = useMemo(() => hasMonthlyActivityBreakdown(reports), [reports]);

  const startEdit = (report: EmployeeActivityReport | null) => {
    setEditing(report);
    setForm(report ? toForm(report) : emptyForm());
    setError(null);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const code = form.code.trim().toUpperCase();
    if (!/^[A-Z0-9]{2,8}$/.test(code)) {
      setError('Kod pracownika: 2–8 znaków A–Z / cyfry.');
      return;
    }
    const parsed = parseLines(form.lines);
    if (parsed.error) {
      setError(parsed.error);
      return;
    }
    const region: EmployeeRegion = form.region === 'OUT' ? null : form.region;
    onUpsert({
      code,
      region,
      periodFrom: form.periodFrom.trim() || '01.01.2026',
      periodTo: form.periodTo.trim() || '30.11.2026',
      activities: parsed.activities,
      total: parsed.activities.reduce((s, a) => s + a.count, 0),
    });
    startEdit(null);
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title={editing ? `Edycja ${editing.code}` : 'Dodaj / edytuj czynności'}
          subtitle="Każda linia: nazwa|liczba albo nazwa|liczba|miesiąc (1–12). Miesiące scalają się w byMonth."
          icon={<ClipboardList size={16} />}
          actions={
            editing ? (
              <Button size="sm" variant="ghost" onClick={() => startEdit(null)}>
                Anuluj
              </Button>
            ) : (
              <Button size="sm" variant="secondary" icon={<Plus size={14} />} onClick={() => startEdit(null)}>
                Nowy
              </Button>
            )
          }
        />
        <form onSubmit={handleSubmit} className="space-y-3 px-4 pb-5 pt-3 sm:px-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Kod" htmlFor="act-code">
              <TextInput
                id="act-code"
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                placeholder="BYWT"
                disabled={Boolean(editing)}
              />
            </Field>
            <Field label="Rejon" htmlFor="act-region">
              <Select
                id="act-region"
                value={form.region}
                onChange={(e) =>
                  setForm((f) => ({ ...f, region: e.target.value as FormState['region'] }))
                }
              >
                <option value="R1">{EMPLOYEE_REGION_LABELS.R1}</option>
                <option value="R2">{EMPLOYEE_REGION_LABELS.R2}</option>
                <option value="OUT">{EMPLOYEE_REGION_LABELS.OUT}</option>
              </Select>
            </Field>
            <Field label="Okres od" htmlFor="act-from">
              <TextInput
                id="act-from"
                value={form.periodFrom}
                onChange={(e) => setForm((f) => ({ ...f, periodFrom: e.target.value }))}
              />
            </Field>
            <Field label="Okres do" htmlFor="act-to">
              <TextInput
                id="act-to"
                value={form.periodTo}
                onChange={(e) => setForm((f) => ({ ...f, periodTo: e.target.value }))}
              />
            </Field>
          </div>
          <Field
            label="Czynności"
            htmlFor="act-lines"
            hint="Przykład: Zajęcie rachunku bankowego|3107  albo  Zajęcie rachunku bankowego|250|9"
          >
            <textarea
              id="act-lines"
              value={form.lines}
              onChange={(e) => setForm((f) => ({ ...f, lines: e.target.value }))}
              rows={8}
              className="w-full rounded-xl border border-line bg-surface px-3 py-2 font-mono text-xs text-ink outline-none focus:border-brand-500"
            />
          </Field>
          {error ? <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p> : null}
          <Button type="submit" variant="primary" icon={<Plus size={14} />}>
            {editing ? 'Zapisz zmiany' : 'Dodaj raport'}
          </Button>
        </form>
      </Card>

      <Card>
        <CardHeader
          title="Zapisane czynności"
          subtitle={`${reports.length} pracowników · ${
            hasMonthly ? 'część ma rozkład miesięczny' : 'brak dat miesięcznych w seedzie (I–XI łącznie)'
          }`}
          icon={<ClipboardList size={16} />}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => downloadCsv('czynnosci-export.csv', activitiesToCsv(reports))}
              >
                Eksport CSV
              </Button>
              {confirmReset ? (
                <>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => {
                      onReset();
                      setConfirmReset(false);
                      startEdit(null);
                    }}
                  >
                    Potwierdź reset
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setConfirmReset(false)}>
                    Anuluj
                  </Button>
                </>
              ) : (
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<RefreshCw size={14} />}
                  onClick={() => setConfirmReset(true)}
                >
                  Przywróć seed
                </Button>
              )}
            </div>
          }
        />
        <ul className="scrollbar-slim max-h-[22rem] divide-y divide-line overflow-y-auto">
          {reports.map((emp) => {
            const monthly = emp.activities.some((a) => a.byMonth && Object.keys(a.byMonth).length > 0);
            const key = regionKey(emp.region);
            return (
              <li key={emp.code} className="flex items-center gap-3 px-4 py-2.5 sm:px-5">
                <span
                  className="inline-block h-2 w-2 shrink-0 rounded-full"
                  style={{
                    backgroundColor:
                      emp.region === null ? '#94a3b8' : REGION_COLORS[emp.region],
                  }}
                />
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-sm font-semibold text-ink">{emp.code}</p>
                  <p className="text-xs text-ink-muted">
                    {EMPLOYEE_REGION_LABELS[key]} · {formatInteger(emp.total)} szt. ·{' '}
                    {emp.periodFrom}–{emp.periodTo}
                    {monthly ? ' · ma miesiące' : ''}
                  </p>
                </div>
                {monthly ? <Badge tone="brand">miesiące</Badge> : null}
                <Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={() => startEdit(emp)}>
                  Edytuj
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<Trash2 size={14} />}
                  onClick={() => onRemove(emp.code)}
                  aria-label={`Usuń ${emp.code}`}
                />
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
};
