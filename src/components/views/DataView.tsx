import { useState } from 'react';
import { CsvImport } from '@/components/panels/CsvImport';
import { EntriesManager } from '@/components/panels/EntriesManager';
import { MonthForm } from '@/components/panels/MonthForm';
import { ThresholdSettings } from '@/components/panels/ThresholdSettings';
import type { MonthEntry, ThresholdConfig } from '@/types';

interface DataViewProps {
  entries: MonthEntry[];
  defaultYear: number;
  thresholds: ThresholdConfig;
  onUpsert: (entry: MonthEntry) => void;
  onRemove: (id: string) => void;
  onImport: (entries: MonthEntry[], mode: 'merge' | 'replace') => void;
  onReset: () => void;
  onThresholdsChange: (next: ThresholdConfig) => void;
}

export const DataView = ({
  entries,
  defaultYear,
  thresholds,
  onUpsert,
  onRemove,
  onImport,
  onReset,
  onThresholdsChange,
}: DataViewProps) => {
  const [editing, setEditing] = useState<MonthEntry | null>(null);

  return (
    <div className="space-y-5">
      <MonthForm
        editing={editing}
        defaultYear={defaultYear}
        onCancelEdit={() => setEditing(null)}
        onSubmit={(entry) => {
          onUpsert(entry);
          setEditing(null);
        }}
      />

      <div className="grid gap-5 xl:grid-cols-2">
        <CsvImport onImport={onImport} />
        <EntriesManager
          entries={entries}
          onEdit={(entry) => {
            setEditing(entry);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onRemove={onRemove}
          onReset={() => {
            onReset();
            setEditing(null);
          }}
        />
      </div>

      <ThresholdSettings thresholds={thresholds} onChange={onThresholdsChange} />
    </div>
  );
};
