import { Link2, Plus, RefreshCw, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { REFUND_CAUSE_OPTIONS, refundId } from '@/data/refunds';
import { MONTH_NAMES, REGION_LABELS, REGION_SHORT } from '@/data/seed';
import { formatCurrency } from '@/lib/format';
import { parsePlNumber } from '@/lib/format';
import type { RefundRecord, RegionId } from '@/types';

interface RefundsRegistryProps {
  refunds: RefundRecord[];
  onUpsert: (record: RefundRecord) => void;
  onRemove: (id: string) => void;
  onReset: () => void;
}

interface FormState {
  region: RegionId;
  year: string;
  month: string;
  amount: string;
  cause: string;
  sourcePaymentRef: string;
  exfx: boolean;
  note: string;
}

const emptyForm = (): FormState => ({
  region: 'R1',
  year: '2026',
  month: '9',
  amount: '',
  cause: '',
  sourcePaymentRef: '',
  exfx: false,
  note: '',
});

export const RefundsRegistry = ({
  refunds,
  onUpsert,
  onRemove,
  onReset,
}: RefundsRegistryProps) => {
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const unknownCause = refunds.filter((r) => !r.cause).length;
  const missingLink = refunds.filter((r) => !r.sourcePaymentRef).length;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const amount = parsePlNumber(form.amount);
    const year = Number(form.year);
    const month = Number(form.month);
    if (amount === null || amount < 0) {
      setError('Podaj poprawną kwotę zwrotu.');
      return;
    }
    if (!Number.isInteger(year) || year < 2000 || !Number.isInteger(month) || month < 1 || month > 12) {
      setError('Rok / miesiąc nieprawidłowe.');
      return;
    }
    onUpsert({
      id: refundId({ region: form.region, year, month, suffix: String(Date.now()) }),
      region: form.region,
      year,
      month,
      amount,
      cause: form.cause.trim() || null,
      sourcePaymentRef: form.sourcePaymentRef.trim() || null,
      exfx: form.exfx,
      note: form.note.trim() || undefined,
    });
    setForm(emptyForm());
    setError(null);
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title="Rejestr zwrotów"
          subtitle="Struktura: przyczyna, link do wpłaty, flaga EXFX. Seed ma kwoty EXFX bez przyczyn — uzupełnij danymi z księgowości."
          icon={<RotateCcw size={16} />}
        />
        <div className="space-y-3 px-4 pb-3 pt-2 sm:px-5">
          <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-ink-muted">
            {refunds.length} wpisów · bez przyczyny: {unknownCause} · bez linku do wpłaty:{' '}
            {missingLink}. Agregat miesięczny w Porównaniu nadal pochodzi z pola ZWROTY — rejestr
            jest warstwą szczegółu.
          </p>
          <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Rejon" htmlFor="ref-region">
              <Select
                id="ref-region"
                value={form.region}
                onChange={(e) => setForm((f) => ({ ...f, region: e.target.value as RegionId }))}
              >
                <option value="R1">{REGION_LABELS.R1}</option>
                <option value="R2">{REGION_LABELS.R2}</option>
              </Select>
            </Field>
            <Field label="Rok" htmlFor="ref-year">
              <TextInput
                id="ref-year"
                value={form.year}
                onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))}
              />
            </Field>
            <Field label="Miesiąc" htmlFor="ref-month">
              <Select
                id="ref-month"
                value={form.month}
                onChange={(e) => setForm((f) => ({ ...f, month: e.target.value }))}
              >
                {MONTH_NAMES.map((name, i) => (
                  <option key={name} value={i + 1}>
                    {name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Kwota" htmlFor="ref-amount">
              <TextInput
                id="ref-amount"
                value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                placeholder="29 800,00"
              />
            </Field>
            <Field label="Przyczyna" htmlFor="ref-cause">
              <Select
                id="ref-cause"
                value={form.cause}
                onChange={(e) => setForm((f) => ({ ...f, cause: e.target.value }))}
              >
                <option value="">— nieznana —</option>
                {REFUND_CAUSE_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Link / ref. wpłaty" htmlFor="ref-link" hint="Id księgowe lub opis">
              <TextInput
                id="ref-link"
                value={form.sourcePaymentRef}
                onChange={(e) => setForm((f) => ({ ...f, sourcePaymentRef: e.target.value }))}
                placeholder="np. ZDP-803 / ID …"
              />
            </Field>
            <Field label="Notatka" htmlFor="ref-note">
              <TextInput
                id="ref-note"
                value={form.note}
                onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
              />
            </Field>
            <label className="flex min-h-11 items-center gap-2 self-end text-sm text-ink">
              <input
                type="checkbox"
                checked={form.exfx}
                onChange={(e) => setForm((f) => ({ ...f, exfx: e.target.checked }))}
                className="h-4 w-4 rounded border-line"
              />
              Flaga EXFX
            </label>
            <div className="flex items-end">
              <Button type="submit" variant="primary" icon={<Plus size={14} />}>
                Dodaj zwrot
              </Button>
            </div>
          </form>
          {error ? <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p> : null}
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Wpisy rejestru"
          subtitle="Seed = linie ZWROT z EXFX (przyczyna pusta — wymaga danych użytkownika)."
          actions={
            confirmReset ? (
              <div className="flex gap-2">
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
              <Button
                size="sm"
                variant="ghost"
                icon={<RefreshCw size={14} />}
                onClick={() => setConfirmReset(true)}
              >
                Przywróć seed EXFX
              </Button>
            )
          }
        />
        <ul className="scrollbar-slim max-h-[22rem] divide-y divide-line overflow-y-auto">
          {refunds.length === 0 ? (
            <li className="px-4 py-6 text-center text-sm text-ink-muted sm:px-5">
              Brak wpisów — dodaj zwrot albo przywróć seed EXFX.
            </li>
          ) : (
            refunds.map((row) => (
              <li key={row.id} className="flex flex-wrap items-start gap-3 px-4 py-3 sm:px-5">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold tabular text-ink">
                      {formatCurrency(row.amount)}
                    </span>
                    <Badge tone="neutral">
                      {REGION_SHORT[row.region]} · {MONTH_NAMES[row.month - 1]} {row.year}
                    </Badge>
                    {row.exfx ? <Badge tone="amber">EXFX</Badge> : <Badge tone="brand">skład</Badge>}
                  </div>
                  <p className="text-xs text-ink-muted">
                    Przyczyna:{' '}
                    <span className="text-ink">{row.cause ?? '— nieznana —'}</span>
                    {' · '}
                    <span className="inline-flex items-center gap-1">
                      <Link2 size={12} />
                      {row.sourcePaymentRef ?? 'brak linku do wpłaty'}
                    </span>
                  </p>
                  {row.note ? <p className="text-xs text-ink-faint">{row.note}</p> : null}
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<Trash2 size={14} />}
                  onClick={() => onRemove(row.id)}
                  aria-label="Usuń"
                />
              </li>
            ))
          )}
        </ul>
      </Card>
    </div>
  );
};
