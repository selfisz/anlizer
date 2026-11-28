import clsx from 'clsx';
import { TrendingDown, TrendingUp, Minus } from 'lucide-react';
import type { ReactNode } from 'react';
import { Sparkline } from '@/components/ui/Sparkline';
import { REGION_COLORS, REGION_LABELS } from '@/data/seed';
import { formatSignedPercent } from '@/lib/format';

export type KpiAccent = 'brand' | 'amber' | 'rose' | 'emerald' | 'sky';

const ACCENTS: Record<KpiAccent, { text: string; glow: string; spark: string }> = {
  brand: { text: 'text-brand-700 dark:text-brand-300', glow: 'from-brand-500/12', spark: '#0f766e' },
  amber: { text: 'text-amber-600 dark:text-amber-300', glow: 'from-amber-500/12', spark: '#f59e0b' },
  rose: { text: 'text-rose-600 dark:text-rose-300', glow: 'from-rose-500/12', spark: '#f43f5e' },
  emerald: { text: 'text-emerald-600 dark:text-emerald-300', glow: 'from-emerald-500/12', spark: '#10b981' },
  sky: { text: 'text-sky-600 dark:text-sky-300', glow: 'from-sky-500/12', spark: '#0ea5e9' },
};

export interface KpiCardProps {
  label: string;
  value: string;
  hint?: string;
  icon?: ReactNode;
  accent?: KpiAccent;
  delta?: number | null;
  deltaLabel?: string;
  /** true, gdy wzrost wskaźnika jest zjawiskiem negatywnym (zwroty, stopa zwrotów) */
  invertDelta?: boolean;
  spark?: number[];
  split?: { r1: string; r2: string } | null;
}

export const KpiCard = ({
  label,
  value,
  hint,
  icon,
  accent = 'brand',
  delta,
  deltaLabel = 'm/m',
  invertDelta = false,
  spark,
  split,
}: KpiCardProps) => {
  const tone = ACCENTS[accent];
  const hasDelta = delta !== undefined && delta !== null && Number.isFinite(delta);
  const positive = hasDelta ? (invertDelta ? delta! < 0 : delta! > 0) : false;
  const neutral = hasDelta ? Math.abs(delta!) < 0.05 : true;

  return (
    <article className="card relative overflow-hidden p-4 transition-transform duration-300 hover:-translate-y-0.5 sm:p-5">
      <div className={clsx('pointer-events-none absolute inset-x-0 -top-16 h-32 bg-gradient-to-b to-transparent', tone.glow)} />
      <div className="relative">
        <div className="flex items-start justify-between gap-2">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-faint">{label}</p>
          {icon ? <span className={clsx('shrink-0', tone.text)}>{icon}</span> : null}
        </div>

        <p className="tabular mt-2.5 text-[1.35rem] font-semibold leading-tight text-ink sm:text-[1.5rem]">{value}</p>

        <div className="mt-2 flex items-end justify-between gap-3">
          <div className="min-w-0">
            {hasDelta ? (
              <span
                className={clsx(
                  'tabular inline-flex items-center gap-1 text-xs font-semibold',
                  neutral
                    ? 'text-ink-faint'
                    : positive
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400',
                )}
              >
                {neutral ? (
                  <Minus size={13} strokeWidth={2.5} />
                ) : (delta ?? 0) > 0 ? (
                  <TrendingUp size={13} strokeWidth={2.5} />
                ) : (
                  <TrendingDown size={13} strokeWidth={2.5} />
                )}
                {formatSignedPercent(delta ?? null)}
                <span className="font-normal text-ink-faint">{deltaLabel}</span>
              </span>
            ) : null}
            {hint ? <p className="mt-1 truncate text-xs text-ink-muted">{hint}</p> : null}
          </div>
          {spark && spark.length > 1 ? <Sparkline values={spark} color={tone.spark} /> : null}
        </div>

        {split ? (
          <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3 text-xs">
            {(['r1', 'r2'] as const).map((key) => (
              <div key={key} className="min-w-0">
                <dt className="flex items-center gap-1.5 text-ink-faint">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ background: key === 'r1' ? REGION_COLORS.R1 : REGION_COLORS.R2 }}
                  />
                  {key === 'r1' ? REGION_LABELS.R1 : REGION_LABELS.R2}
                </dt>
                <dd className="tabular mt-0.5 truncate font-semibold text-ink">{split[key]}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
    </article>
  );
};
