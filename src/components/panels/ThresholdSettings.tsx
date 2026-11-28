import { Gauge, RotateCcw } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Field, TextInput } from '@/components/ui/Field';
import { REGION_LABELS } from '@/data/seed';
import { parsePlNumber } from '@/lib/format';
import { DEFAULT_THRESHOLDS } from '@/lib/thresholds';
import type { RegionId, RegionThresholds, ThresholdConfig } from '@/types';

interface ThresholdSettingsProps {
  thresholds: ThresholdConfig;
  onChange: (next: ThresholdConfig) => void;
}

const FIELDS: Array<{ key: keyof RegionThresholds; label: string; suffix: string }> = [
  { key: 'refundRateWarn', label: 'Stopa zwrotów — ostrzeżenie', suffix: '%' },
  { key: 'refundRateAlert', label: 'Stopa zwrotów — alarm', suffix: '%' },
  { key: 'refundAmountWarn', label: 'Kwota zwrotów — ostrzeżenie', suffix: 'zł' },
  { key: 'refundAmountAlert', label: 'Kwota zwrotów — alarm', suffix: 'zł' },
];

export const ThresholdSettings = ({ thresholds, onChange }: ThresholdSettingsProps) => {
  const update = (region: RegionId, key: keyof RegionThresholds, raw: string) => {
    const value = parsePlNumber(raw);
    if (value === null) return;
    onChange({ ...thresholds, [region]: { ...thresholds[region], [key]: value } });
  };

  const isDefault = (['R1', 'R2'] as const).every((region) =>
    FIELDS.every((field) => thresholds[region][field.key] === DEFAULT_THRESHOLDS[region][field.key]),
  );

  return (
    <Card>
      <CardHeader
        title="Progi alertowe per rejon"
        subtitle="Rejony mają różne rozkłady, więc wspólny próg byłby albo zbyt czuły, albo bezużyteczny. Wartości domyślne pochodzą z sekcji 9.3 raportu."
        icon={<Gauge size={16} />}
        actions={
          <Button
            size="sm"
            variant="ghost"
            icon={<RotateCcw size={14} />}
            disabled={isDefault}
            onClick={() => onChange(DEFAULT_THRESHOLDS)}
          >
            Przywróć domyślne
          </Button>
        }
      />
      <div className="grid gap-5 px-4 pb-5 pt-4 sm:px-5 lg:grid-cols-2">
        {(['R1', 'R2'] as const).map((region) => (
          <div key={region} className="space-y-3">
            <h3 className="text-sm font-semibold text-ink">{REGION_LABELS[region]}</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {FIELDS.map((field) => (
                <Field key={field.key} label={field.label} htmlFor={`${region}-${field.key}`}>
                  <div className="relative">
                    <TextInput
                      id={`${region}-${field.key}`}
                      inputMode="decimal"
                      defaultValue={String(thresholds[region][field.key]).replace('.', ',')}
                      onBlur={(event) => update(region, field.key, event.target.value)}
                      className="pr-10"
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-ink-faint">
                      {field.suffix}
                    </span>
                  </div>
                </Field>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
};
