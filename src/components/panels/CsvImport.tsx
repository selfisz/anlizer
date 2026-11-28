import { FileDown, FileUp, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import clsx from 'clsx';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Segmented';
import { CSV_TEMPLATE, downloadCsv, parseCsv } from '@/lib/csv';
import type { MonthEntry } from '@/types';

interface CsvImportProps {
  onImport: (entries: MonthEntry[], mode: 'merge' | 'replace') => void;
}

interface Summary {
  imported: number;
  skipped: number;
  errors: string[];
}

export const CsvImport = ({ onImport }: CsvImportProps) => {
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [summary, setSummary] = useState<Summary | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleText = (text: string) => {
    const result = parseCsv(text);
    if (result.entries.length > 0) onImport(result.entries, mode);
    setSummary({ imported: result.entries.length, skipped: result.skipped, errors: result.errors.slice(0, 5) });
  };

  const handleFiles = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    handleText(await file.text());
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    void handleFiles(event.dataTransfer.files);
  };

  const onInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    void handleFiles(event.target.files);
    event.target.value = '';
  };

  return (
    <Card>
      <CardHeader
        title="Import z pliku CSV"
        subtitle="Rozpoznawane separatory: średnik, przecinek i tabulator. Kwoty mogą być w formacie polskim (1 234,56) lub z kropką."
        icon={<FileUp size={16} />}
        actions={
          <Button
            size="sm"
            variant="ghost"
            icon={<FileDown size={14} />}
            onClick={() => downloadCsv('szablon-import.csv', `\uFEFF${CSV_TEMPLATE}\r\n`)}
          >
            Pobierz szablon
          </Button>
        }
      />
      <div className="space-y-4 px-4 pb-4 pt-4 sm:px-5 sm:pb-5">
        <div>
          <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-ink-faint">Tryb importu</p>
          <Segmented
            ariaLabel="Tryb importu"
            size="sm"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'merge', label: 'Dopisz / nadpisz miesiące' },
              { value: 'replace', label: 'Zastąp cały zbiór' },
            ]}
          />
        </div>

        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={clsx(
            'flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors duration-200',
            dragging ? 'border-brand-500 bg-brand-500/5' : 'border-line bg-surface-muted/50',
          )}
        >
          <Upload size={22} className="text-ink-faint" />
          <p className="text-sm text-ink-muted">Przeciągnij plik CSV tutaj</p>
          <Button size="sm" variant="secondary" onClick={() => inputRef.current?.click()}>
            Wybierz plik
          </Button>
          <input ref={inputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={onInputChange} />
          <p className="mt-1 text-xs text-ink-faint">
            Kolumny: rejon, rok, miesiac, prowizyjne, bezprowizyjne, zwroty, zdp
          </p>
        </div>

        {summary ? (
          <div className="space-y-2 rounded-xl bg-surface-muted px-3 py-3 text-xs">
            <p className="font-medium text-ink">
              Zaimportowano {summary.imported}{' '}
              {summary.imported === 1 ? 'wiersz' : summary.imported < 5 ? 'wiersze' : 'wierszy'}
              {summary.skipped > 0 ? `, pominięto ${summary.skipped}.` : '.'}
            </p>
            {summary.errors.length > 0 ? (
              <ul className="list-inside list-disc space-y-0.5 text-rose-600 dark:text-rose-400">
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
