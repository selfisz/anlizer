import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ExfxToggle } from '@/components/ExfxToggle';
import { Segmented } from '@/components/ui/Segmented';
import { Select } from '@/components/ui/Field';
import { MONTH_NAMES, REGION_LABELS } from '@/data/seed';
import { METRIC_DEFINITIONS } from '@/lib/series';
import type { MetricKey, RegionFilter } from '@/types';

export interface FilterState {
  region: RegionFilter;
  monthFrom: number;
  monthTo: number;
  year: number;
  metric: MetricKey;
  /** true = serie źródłowe z kwotami EXFX; false = odjęte EXFX */
  includeExfx: boolean;
}

interface FilterBarProps {
  value: FilterState;
  years: number[];
  onChange: (next: Partial<FilterState>) => void;
  onReset: () => void;
  isDefault: boolean;
}

const REGION_OPTIONS: Array<{ value: RegionFilter; label: string }> = [
  { value: 'ALL', label: 'Oba rejony' },
  { value: 'R1', label: REGION_LABELS.R1 },
  { value: 'R2', label: REGION_LABELS.R2 },
];

export const FilterBar = ({ value, years, onChange, onReset, isDefault }: FilterBarProps) => {
  const monthOptions = MONTH_NAMES.map((name, index) => ({ value: index + 1, label: name }));

  return (
    <section className="card z-30 p-3 sm:p-4 lg:sticky lg:top-[4.5rem]">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.5fr)_minmax(0,1.2fr)_auto] lg:items-end">
        <div>
          <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-ink-faint">Rejon</p>
          <Segmented
            ariaLabel="Wybór rejonu"
            options={REGION_OPTIONS}
            value={value.region}
            onChange={(region) => onChange({ region })}
            size="sm"
          />
        </div>

        <div>
          <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-ink-faint">Zakres miesięcy</p>
          <div className="flex items-center gap-2">
            <Select
              aria-label="Miesiąc początkowy"
              value={value.monthFrom}
              onChange={(event) => {
                const monthFrom = Number(event.target.value);
                onChange({ monthFrom, monthTo: Math.max(monthFrom, value.monthTo) });
              }}
            >
              {monthOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            <span className="shrink-0 text-xs text-ink-faint">—</span>
            <Select
              aria-label="Miesiąc końcowy"
              value={value.monthTo}
              onChange={(event) => {
                const monthTo = Number(event.target.value);
                onChange({ monthTo, monthFrom: Math.min(monthTo, value.monthFrom) });
              }}
            >
              {monthOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            {years.length > 1 ? (
              <Select
                aria-label="Rok"
                className="max-w-[6.5rem]"
                value={value.year}
                onChange={(event) => onChange({ year: Number(event.target.value) })}
              >
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </Select>
            ) : null}
          </div>
        </div>

        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-ink-faint">
            <SlidersHorizontal size={12} />
            Metryka wykresu trendu
          </p>
          <Select
            aria-label="Wybór metryki"
            value={value.metric}
            onChange={(event) => onChange({ metric: event.target.value as MetricKey })}
          >
            {METRIC_DEFINITIONS.map((definition) => (
              <option key={definition.key} value={definition.key}>
                {definition.label}
              </option>
            ))}
          </Select>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={onReset}
          disabled={isDefault}
          icon={<RotateCcw size={14} />}
          className="justify-self-start lg:justify-self-end"
        >
          Wyczyść filtry
        </Button>
      </div>

      <div className="mt-3 flex flex-col gap-2 border-t border-line/70 pt-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-ink-faint">EXFX</p>
          <p className="max-w-xl text-[11px] leading-relaxed text-ink-muted">
            Nieruchomości poza składem rejonu — kwoty w seriach RI/RII. Domyślnie „bez EXFX”
            (ocena składu); „z EXFX” przywraca kwoty źródłowe w Porównaniu i Tabeli.
          </p>
        </div>
        <ExfxToggle
          className="w-full max-w-xs sm:w-64"
          value={value.includeExfx ? 'with' : 'without'}
          onChange={(mode) => onChange({ includeExfx: mode === 'with' })}
        />
      </div>
    </section>
  );
};
