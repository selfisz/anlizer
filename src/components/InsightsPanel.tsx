import clsx from 'clsx';
import { AlertTriangle, Compass, Lightbulb, Sparkles, Target } from 'lucide-react';
import { REGION_COLORS, REGION_SHORT } from '@/data/seed';
import { formatPercent } from '@/lib/format';
import type { InsightItem, InsightReport, InsightTone } from '@/lib/insights';
import type { RegionId } from '@/types';

interface InsightsPanelProps {
  report: InsightReport;
}

const TONE: Record<InsightTone, string> = {
  good: 'border-emerald-500/25 bg-emerald-500/8 text-emerald-800 dark:text-emerald-200',
  warn: 'border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-100',
  bad: 'border-rose-500/30 bg-rose-500/10 text-rose-900 dark:text-rose-100',
  neutral: 'border-line bg-surface-muted text-ink',
};

const TONE_DOT: Record<InsightTone, string> = {
  good: 'bg-emerald-500',
  warn: 'bg-amber-500',
  bad: 'bg-rose-500',
  neutral: 'bg-ink-faint',
};

const InsightCard = ({ item, index }: { item: InsightItem; index?: number }) => (
  <article className={clsx('rounded-2xl border p-4', TONE[item.tone])}>
    <div className="flex items-start gap-3">
      <span className={clsx('mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full', TONE_DOT[item.tone])} />
      <div className="min-w-0">
        <p className="text-sm font-semibold leading-snug text-ink">
          {typeof index === 'number' ? `${index}. ` : ''}
          {item.title}
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{item.body}</p>
      </div>
    </div>
  </article>
);

const QualityMeter = ({
  region,
  earningsQuality,
  leakage,
}: {
  region: RegionId;
  earningsQuality: number;
  leakage: number;
}) => (
  <div className="rounded-2xl border border-line bg-surface p-4">
    <div className="flex items-center justify-between gap-2">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-faint">{REGION_SHORT[region]}</p>
      <span className="h-2.5 w-2.5 rounded-full" style={{ background: REGION_COLORS[region] }} />
    </div>
    <p className="tabular mt-3 font-display text-3xl font-semibold tracking-tight text-ink">
      {formatPercent(earningsQuality, 1)}
    </p>
    <p className="mt-1 text-xs text-ink-muted">jakość egzekucji · prowizyjne w obrocie</p>
    <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-muted">
      <div
        className="h-full rounded-full transition-[width] duration-700"
        style={{ width: `${Math.min(100, Math.max(4, earningsQuality))}%`, background: REGION_COLORS[region] }}
      />
    </div>
    <p className="mt-2 text-[11px] text-ink-faint">
      {formatPercent(leakage, 1)} obrotu to bezprowizyjne + zwroty
    </p>
  </div>
);

export const InsightsPanel = ({ report }: InsightsPanelProps) => (
  <section className="overflow-hidden rounded-[1.75rem] border border-line bg-surface shadow-card dark:shadow-card-dark">
    <div
      className="border-b border-line px-4 py-5 sm:px-6"
      style={{
        background:
          'radial-gradient(36rem 16rem at 0% 0%, rgb(15 118 110 / 0.1), transparent 55%), radial-gradient(28rem 14rem at 100% 0%, rgb(194 120 58 / 0.1), transparent 50%)',
      }}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-700 text-white shadow-sm">
          <Compass size={18} />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-faint">Wnioski do działania</p>
          <h2 className="font-display mt-1 text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            {report.headline}
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-muted">{report.summary}</p>
        </div>
      </div>

      {report.qualities.length > 0 ? (
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {report.qualities.map((q) => (
            <QualityMeter
              key={q.region}
              region={q.region}
              earningsQuality={q.earningsQuality}
              leakage={q.leakage}
            />
          ))}
        </div>
      ) : null}
    </div>

    <div className="grid gap-0 lg:grid-cols-2">
      <div className="space-y-3 border-b border-line p-4 sm:p-5 lg:border-b-0 lg:border-r">
        <div className="flex items-center gap-2 text-ink">
          <Sparkles size={16} className="text-brand-700" />
          <h3 className="text-sm font-semibold">Na czym się oprzeć</h3>
        </div>
        <div className="space-y-3">
          {report.verdicts.map((item) => (
            <InsightCard key={item.id} item={item} />
          ))}
        </div>
      </div>

      <div className="space-y-3 p-4 sm:p-5">
        <div className="flex items-center gap-2 text-ink">
          <Target size={16} className="text-rose-600 dark:text-rose-400" />
          <h3 className="text-sm font-semibold">Co poprawić w pierwszej kolejności</h3>
        </div>
        <div className="space-y-3">
          {report.actions.length > 0 ? (
            report.actions.map((item, index) => <InsightCard key={item.id} item={item} index={index + 1} />)
          ) : (
            <article className="rounded-2xl border border-emerald-500/25 bg-emerald-500/8 p-4 text-sm text-ink-muted">
              W wybranym zakresie nie ma ostrych odchyłów — utrzymuj udział prowizyjnych i niską stopę zwrotów.
            </article>
          )}
        </div>

        {report.watches.length > 0 ? (
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-2 text-ink">
              <Lightbulb size={16} className="text-amber-600 dark:text-amber-400" />
              <h3 className="text-sm font-semibold">Wzorzec do powtórzenia</h3>
            </div>
            {report.watches.map((item) => (
              <InsightCard key={item.id} item={item} />
            ))}
          </div>
        ) : null}
      </div>
    </div>

    <div className="flex items-start gap-2 border-t border-line bg-surface-muted/50 px-4 py-3 text-xs text-ink-muted sm:px-5">
      <AlertTriangle size={14} className="mt-0.5 shrink-0 text-ink-faint" />
      <p>
        Liczby same w sobie nie mówią, co robić. Ten blok tłumaczy je na decyzje: pchać prowizyjne, obcinać
        bezprowizyjne, gasić zwroty — w tej kolejności sensu biznesowego.
      </p>
    </div>
  </section>
);
