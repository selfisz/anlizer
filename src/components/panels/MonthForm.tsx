import { Check, Plus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { MONTH_NAMES, REGION_LABELS } from '@/data/seed';
import { formatCurrency, parsePlNumber } from '@/lib/format';
import type { MonthEntry, RegionId } from '@/types';

interface MonthFormProps {
  editing: MonthEntry | null;
  defaultYear: number;
  onSubmit: (entry: MonthEntry) => void;
  onCancelEdit: () => void;
}

interface FormState {
  region: RegionId;
  year: string;
  month: string;
  commission: string;
  noCommission: string;
  refunds: string;
  transfers: string;
  incomplete: boolean;
}

const emptyState = (year: number): FormState => ({
  region: 'R1',
  year: String(year),
  month: '12',
  commission: '',
  noCommission: '',
  refunds: '',
  transfers: '',
  incomplete: false,
});

const toFormState = (entry: MonthEntry): FormState => ({
  region: entry.region,
  year: String(entry.year),
  month: String(entry.month),
  commission: String(entry.commission).replace('.', ','),
  noCommission: String(entry.noCommission).replace('.', ','),
  refunds: String(entry.refunds).replace('.', ','),
  transfers: String(entry.transfers),
  incomplete: Boolean(entry.incomplete),
});

export const MonthForm = ({ editing, defaultYear, onSubmit, onCancelEdit }: MonthFormProps) => {
  const [form, setForm] = useState<FormState>(() => emptyState(defaultYear));
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setForm(editing ? toFormState(editing) : emptyState(defaultYear));
    setError(null);
  }, [editing, defaultYear]);

  const commission = parsePlNumber(form.commission) ?? 0;
  const noCommission = parsePlNumber(form.noCommission) ?? 0;
  const refunds = parsePlNumber(form.refunds) ?? 0;
  const total = commission + noCommission;
  const grandTotal = total + refunds;

  const update = (patch: Partial<FormState>) => {
    setForm((current) => ({ ...current, ...patch }));
    setSaved(false);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const transfers = parsePlNumber(form.transfers);
    const year = Number(form.year);
    const month = Number(form.month);

    if (parsePlNumber(form.commission) === null && parsePlNumber(form.noCommission) === null) {
      setError('Podaj co najmniej jedną kwotę wpłat (prowizyjne lub bezprowizyjne).');
      return;
    }
    if (transfers === null || transfers < 0) {
      setError('Liczba przelewów (ZDP) musi być liczbą nieujemną.');
      return;
    }
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      setError('Rok musi mieścić się w przedziale 2000–2100.');
      return;
    }

    onSubmit({
      id: `${form.region}-${year}-${String(month).padStart(2, '0')}`,
      region: form.region,
      year,
      month,
      commission,
      noCommission,
      refunds,
      transfers: Math.round(transfers),
      incomplete: form.incomplete || undefined,
    });

    setError(null);
    setSaved(true);
    if (!editing) setForm(emptyState(defaultYear));
  };

  return (
    <Card>
      <CardHeader
        title={editing ? 'Edycja miesiąca' : 'Dodaj miesiąc'}
        subtitle="RAZEM i RAZEM WSZYSTKO liczone są automatycznie ze składników, więc sumy kontrolne zawsze się zgadzają."
        icon={<Plus size={16} />}
        actions={
          editing ? (
            <Button size="sm" variant="ghost" icon={<X size={14} />} onClick={onCancelEdit}>
              Anuluj edycję
            </Button>
          ) : null
        }
      />
      <form onSubmit={handleSubmit} className="space-y-4 px-4 pb-4 pt-4 sm:px-5 sm:pb-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Rejon" htmlFor="form-region">
            <Select
              id="form-region"
              value={form.region}
              onChange={(event) => update({ region: event.target.value as RegionId })}
            >
              <option value="R1">{REGION_LABELS.R1}</option>
              <option value="R2">{REGION_LABELS.R2}</option>
            </Select>
          </Field>
          <Field label="Rok" htmlFor="form-year">
            <TextInput
              id="form-year"
              inputMode="numeric"
              value={form.year}
              onChange={(event) => update({ year: event.target.value })}
            />
          </Field>
          <Field label="Miesiąc" htmlFor="form-month">
            <Select id="form-month" value={form.month} onChange={(event) => update({ month: event.target.value })}>
              {MONTH_NAMES.map((name, index) => (
                <option key={name} value={index + 1}>
                  {name}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Prowizyjne" htmlFor="form-commission">
            <TextInput
              id="form-commission"
              inputMode="decimal"
              placeholder="1 248 374,45"
              value={form.commission}
              onChange={(event) => update({ commission: event.target.value })}
            />
          </Field>
          <Field label="Bezprowizyjne" htmlFor="form-nocommission">
            <TextInput
              id="form-nocommission"
              inputMode="decimal"
              placeholder="61 501,11"
              value={form.noCommission}
              onChange={(event) => update({ noCommission: event.target.value })}
            />
          </Field>
          <Field label="Zwroty" htmlFor="form-refunds">
            <TextInput
              id="form-refunds"
              inputMode="decimal"
              placeholder="82 418,17"
              value={form.refunds}
              onChange={(event) => update({ refunds: event.target.value })}
            />
          </Field>
          <Field label="ZDP — liczba przelewów" htmlFor="form-transfers">
            <TextInput
              id="form-transfers"
              inputMode="numeric"
              placeholder="616"
              value={form.transfers}
              onChange={(event) => update({ transfers: event.target.value })}
            />
          </Field>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-muted px-3 py-2.5">
          <dl className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs">
            <div className="flex items-center gap-2">
              <dt className="text-ink-faint">RAZEM</dt>
              <dd className="tabular font-semibold text-ink">{formatCurrency(total)}</dd>
            </div>
            <div className="flex items-center gap-2">
              <dt className="text-ink-faint">RAZEM WSZYSTKO</dt>
              <dd className="tabular font-semibold text-ink">{formatCurrency(grandTotal)}</dd>
            </div>
          </dl>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-muted">
            <input
              type="checkbox"
              checked={form.incomplete}
              onChange={(event) => update({ incomplete: event.target.checked })}
              className="h-4 w-4 rounded border-line text-brand-600 focus:ring-brand-500/40"
            />
            Dane niepełne — wyklucz z porównań m/m
          </label>
        </div>

        {error ? (
          <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-300">
            {error}
          </p>
        ) : null}

        <div className="flex items-center gap-3">
          <Button type="submit" variant="primary" icon={<Check size={15} />}>
            {editing ? 'Zapisz zmiany' : 'Dodaj miesiąc'}
          </Button>
          {saved ? <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Zapisano lokalnie.</span> : null}
        </div>
      </form>
    </Card>
  );
};
