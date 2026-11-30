import { useState } from 'react';
import { ActivitiesCsvImport } from '@/components/panels/ActivitiesCsvImport';
import { ActivitiesManager } from '@/components/panels/ActivitiesManager';
import { CsvImport } from '@/components/panels/CsvImport';
import { EntriesManager } from '@/components/panels/EntriesManager';
import { MonthForm } from '@/components/panels/MonthForm';
import { RefundsRegistry } from '@/components/panels/RefundsRegistry';
import { Segmented } from '@/components/ui/Segmented';
import type { EmployeeActivityReport } from '@/data/employees';
import type { MonthEntry, RefundRecord } from '@/types';

type DataSection = 'months' | 'activities' | 'refunds';

interface DataViewProps {
  entries: MonthEntry[];
  defaultYear: number;
  onUpsert: (entry: MonthEntry) => void;
  onRemove: (id: string) => void;
  onImport: (entries: MonthEntry[], mode: 'merge' | 'replace') => void;
  onReset: () => void;
  activityReports: EmployeeActivityReport[];
  onUpsertActivity: (report: EmployeeActivityReport) => void;
  onRemoveActivity: (code: string) => void;
  onImportActivities: (reports: EmployeeActivityReport[], mode: 'merge' | 'replace') => void;
  onResetActivities: () => void;
  refunds: RefundRecord[];
  onUpsertRefund: (record: RefundRecord) => void;
  onRemoveRefund: (id: string) => void;
  onResetRefunds: () => void;
}

export const DataView = ({
  entries,
  defaultYear,
  onUpsert,
  onRemove,
  onImport,
  onReset,
  activityReports,
  onUpsertActivity,
  onRemoveActivity,
  onImportActivities,
  onResetActivities,
  refunds,
  onUpsertRefund,
  onRemoveRefund,
  onResetRefunds,
}: DataViewProps) => {
  const [editing, setEditing] = useState<MonthEntry | null>(null);
  const [section, setSection] = useState<DataSection>('months');

  return (
    <div className="space-y-5">
      <Segmented<DataSection>
        ariaLabel="Sekcja danych"
        value={section}
        onChange={setSection}
        options={[
          { value: 'months', label: 'Miesiące (zł)' },
          { value: 'activities', label: 'Czynności' },
          { value: 'refunds', label: 'Rejestr zwrotów' },
        ]}
      />

      {section === 'months' ? (
        <>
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
              onUpsert={onUpsert}
              onReset={() => {
                onReset();
                setEditing(null);
              }}
            />
          </div>
        </>
      ) : null}

      {section === 'activities' ? (
        <div className="space-y-5">
          <ActivitiesCsvImport onImport={onImportActivities} />
          <ActivitiesManager
            reports={activityReports}
            onUpsert={onUpsertActivity}
            onRemove={onRemoveActivity}
            onReset={onResetActivities}
          />
        </div>
      ) : null}

      {section === 'refunds' ? (
        <RefundsRegistry
          refunds={refunds}
          onUpsert={onUpsertRefund}
          onRemove={onRemoveRefund}
          onReset={onResetRefunds}
        />
      ) : null}
    </div>
  );
};
