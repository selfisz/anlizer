import { Download, Printer } from 'lucide-react';
import { useMemo } from 'react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { downloadBoardPack, printBoardPack } from '@/lib/boardPack';
import { buildInsightReport } from '@/lib/insights';
import { buildKpiPerspectives } from '@/lib/kpiPerspectives';
import { buildYearCoverage } from '@/lib/yearCoverage';
import type { Analysis } from '@/lib/analysis';
import type { MonthEntry } from '@/types';

interface BoardPackExportProps {
  analysis: Analysis;
  periodLabel: string;
  includeExfx: boolean;
  sourceEntries: MonthEntry[];
  year: number;
}

export const BoardPackExport = ({
  analysis,
  periodLabel,
  includeExfx,
  sourceEntries,
  year,
}: BoardPackExportProps) => {
  const packInput = useMemo(() => {
    const insights = buildInsightReport(analysis);
    const perspectives = buildKpiPerspectives(analysis.byRegion.R1, analysis.byRegion.R2);
    const coverage = buildYearCoverage(sourceEntries, year);
    const generatedAt = new Intl.DateTimeFormat('pl-PL', {
      dateStyle: 'long',
      timeStyle: 'short',
      timeZone: 'Europe/Warsaw',
    }).format(new Date());

    return {
      generatedAt: `${generatedAt} (Europe/Warsaw)`,
      periodLabel,
      includeExfx,
      headline: insights.headline,
      summary: insights.summary,
      insights,
      r1: analysis.byRegion.R1,
      r2: analysis.byRegion.R2,
      perspectives,
      yearCoverageMessage: coverage.message,
    };
  }, [analysis, periodLabel, includeExfx, sourceEntries, year]);

  return (
    <Card>
      <CardHeader
        title="Dowód do zarządu"
        subtitle="Paczka: wnioski + duel KPI + perspektywy + status YoY/grudnia. Markdown do pobrania albo druk → PDF."
        icon={<Download size={16} />}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              icon={<Download size={14} />}
              onClick={() => downloadBoardPack(packInput)}
              disabled={analysis.isEmpty}
            >
              Pobierz .md
            </Button>
            <Button
              size="sm"
              variant="primary"
              icon={<Printer size={14} />}
              onClick={() => printBoardPack(packInput)}
              disabled={analysis.isEmpty}
            >
              Druk / PDF
            </Button>
          </div>
        }
      />
      <p className="px-4 pb-4 text-xs text-ink-muted sm:px-5">
        Eksport używa bieżących filtrów (w tym EXFX). Do spotkania zarządu ustaw „bez EXFX” i pełny
        zakres miesięcy składu.
      </p>
    </Card>
  );
};
