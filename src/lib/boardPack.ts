import type { InsightReport } from '@/lib/insights';
import type { AggregateMetrics, RegionId } from '@/types';
import { REGION_LABELS, REGION_SHORT } from '@/data/seed';
import { formatCurrency, formatInteger, formatPercent } from '@/lib/format';
import type { KpiPerspective } from '@/lib/kpiPerspectives';
import { downloadCsv } from '@/lib/csv';

export interface BoardPackInput {
  generatedAt: string;
  periodLabel: string;
  includeExfx: boolean;
  headline: string;
  summary: string;
  insights: InsightReport;
  r1: AggregateMetrics;
  r2: AggregateMetrics;
  perspectives: KpiPerspective[];
  yearCoverageMessage: string;
}

const fmtAgg = (agg: AggregateMetrics): string[] => [
  `Prowizyjne: ${formatCurrency(agg.commission, 0)}`,
  `Bezprowizyjne: ${formatCurrency(agg.noCommission, 0)}`,
  `Wpłaty razem: ${formatCurrency(agg.total, 0)}`,
  `Zwroty (kwity): ${formatCurrency(agg.refunds, 0)}`,
  `Stopa zwrotów: ${formatPercent(agg.refundRate)}`,
  `ZDP: ${formatInteger(agg.transfers)}`,
  `Śr. przelew: ${formatCurrency(agg.avgTransfer)}`,
];

const regionBlock = (id: RegionId, agg: AggregateMetrics): string =>
  [`## ${REGION_LABELS[id]} (${REGION_SHORT[id]})`, ...fmtAgg(agg).map((l) => `- ${l}`)].join('\n');

/** Paczka „dowód do zarządu” — Markdown (druk / PDF z przeglądarki). */
export const buildBoardPackMarkdown = (input: BoardPackInput): string => {
  const exfxLine = input.includeExfx
    ? '⚠️ Widok Z EXFX — do oceny składu preferuj bez EXFX.'
    : '✓ Widok BEZ EXFX — ocena składu rejonu.';

  const verdicts = input.insights.verdicts
    .map((i) => `- **${i.title}**: ${i.body}`)
    .join('\n');
  const actions = input.insights.actions
    .map((i) => `- **${i.title}**: ${i.body}`)
    .join('\n');

  const perspectives = input.perspectives
    .map((p) => {
      const leader = REGION_SHORT[p.leader];
      const v1 =
        p.format === 'count' ? formatInteger(p.r1Value) : formatCurrency(p.r1Value);
      const v2 =
        p.format === 'count' ? formatInteger(p.r2Value) : formatCurrency(p.r2Value);
      return `- **${p.label}** — lider ${leader}: R I ${v1} · R II ${v2}\n  _${p.hint}_`;
    })
    .join('\n');

  return [
    '# Dowód do zarządu — Anlizer',
    '',
    `Wygenerowano: ${input.generatedAt}`,
    `Okres: ${input.periodLabel}`,
    exfxLine,
    '',
    '## Nagłówek',
    input.headline,
    '',
    input.summary,
    '',
    '## Pokrycie roku / YoY',
    input.yearCoverageMessage,
    '',
    '## Werdykty',
    verdicts || '_brak_',
    '',
    '## Akcje',
    actions || '_brak_',
    '',
    '## Duel rejonów (KPI)',
    regionBlock('R1', input.r1),
    '',
    regionBlock('R2', input.r2),
    '',
    '## Perspektywy KPI (ilość wpłat vs wartość jednostkowa)',
    perspectives,
    '',
    '---',
    '_Paczka lokalna PWA — dane nie opuszczają urządzenia. Drukuj do PDF z przeglądarki (Ctrl/Cmd+P)._',
    '',
  ].join('\n');
};

export const downloadBoardPack = (input: BoardPackInput): void => {
  const md = buildBoardPackMarkdown(input);
  const stamp = new Date().toISOString().slice(0, 10);
  downloadCsv(`dowod-do-zarzadu-${stamp}.md`, md);
};

/** Otwiera okno drukowania z gotową treścią (PDF przez systemowy dialog). */
export const printBoardPack = (input: BoardPackInput): void => {
  const md = buildBoardPackMarkdown(input);
  const html = `<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"/><title>Dowód do zarządu</title>
<style>
body{font-family:Georgia,serif;max-width:720px;margin:2rem auto;padding:0 1rem;color:#111;line-height:1.45}
h1{font-size:1.4rem}h2{font-size:1.1rem;margin-top:1.4rem}
pre{white-space:pre-wrap;font-family:inherit}
@media print{body{margin:0}}
</style></head><body><pre>${md
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')}</pre>
<script>window.onload=()=>{window.print()}</script></body></html>`;
  const w = window.open('', '_blank', 'noopener,noreferrer');
  if (!w) return;
  w.document.write(html);
  w.document.close();
};
