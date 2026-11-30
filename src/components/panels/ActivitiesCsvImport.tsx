import { FileDown, FileUp, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import clsx from 'clsx';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Segmented';
import {
  ACTIVITIES_CSV_TEMPLATE,
  parseActivitiesCsv,
} from '@/lib/activityCsv';
import { downloadCsv } from '@/lib/csv';
import type { EmployeeActivityReport } from '@/data/employees';

interface ActivitiesCsvImportProps {
  onImport: (reports: EmployeeActivityReport[], mode: 'merge' | 'replace') => void;
}

interface Summary {
  imported: number;
  skipped: number;
  errors: string[];
}

export const ActivitiesCsvImport = ({ onImport }: ActivitiesCsvImportProps) => {
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [summary, setSummary] = useState<Summary | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleText = (text: string) => {
    const result = parseActivitiesCsv(text);
    if (result.reports.length > 0) onImport(result.reports, mode);
    setSummary({
      imported: result.reports.length,
      skipped: result.skipped,
      errors: result.errors.slice(0, 5),
    });
  };

  const handleFiles = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    handleText(await file.text());
  };

  return (
    <Card>
      <CardHeader
        title="Import czynności (CSV)"
        subtitle="Kolumny: kod, rejon, czynność, liczba; opcjonalnie miesiąc (1–12) i okres. Wiersze z miesiącem budują byMonth."
        icon={<FileUp size={16} />}
        actions={
          <Button
            size="sm"
            variant="ghost"
            icon={<FileDown size={14} />}
            onClick={() =>
              downloadCsv('szablon-czynnosci.csv', `\uFEFF${ACTIVITIES_CSV_TEMPLATE}\r\n`)
            }
          >
            Szablon
          </Button>
        }
      />
      <div className="space-y-4 px-4 pb-4 pt-4 sm:px-5 sm:pb-5">
        <Segmented
          ariaLabel="Tryb importu czynności"
          size="sm"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'merge', label: 'Dopisz / scal po kodzie' },
            { value: 'replace', label: 'Zastąp cały zbiór' },
          ]}
        />
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event: DragEvent<HTMLDivElement>) => {
            event.preventDefault();
            setDragging(false);
            void handleFiles(event.dataTransfer.files);
          }}
          className={clsx(
            'flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors',
            dragging ? 'border-brand-500 bg-brand-500/5' : 'border-line bg-surface-muted/50',
          )}
        >
          <Upload size={22} className="text-ink-faint" />
          <p className="text-sm text-ink-muted">Przeciągnij CSV czynności</p>
          <Button size="sm" variant="secondary" onClick={() => inputRef.current?.click()}>
            Wybierz plik
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(event: ChangeEvent<HTMLInputElement>) => {
              void handleFiles(event.target.files);
              event.target.value = '';
            }}
          />
        </div>
        {summary ? (
          <div className="rounded-xl bg-surface-muted px-3 py-3 text-xs">
            <p className="font-medium text-ink">
              Zaimportowano {summary.imported}{' '}
              {summary.imported === 1 ? 'pracownika' : 'pracowników'}
              {summary.skipped > 0 ? `, pominięto ${summary.skipped}.` : '.'}
            </p>
            {summary.errors.length > 0 ? (
              <ul className="mt-1 list-inside list-disc text-rose-600 dark:text-rose-400">
                {summary.errors.map((message) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>
    </Card>
  );
};
