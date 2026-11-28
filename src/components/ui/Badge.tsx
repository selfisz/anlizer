import clsx from 'clsx';
import type { ReactNode } from 'react';

type Tone = 'neutral' | 'positive' | 'negative' | 'warn' | 'brand' | 'amber';

const TONES: Record<Tone, string> = {
  neutral: 'bg-surface-muted text-ink-muted ring-1 ring-line',
  positive: 'bg-emerald-500/12 text-emerald-700 ring-1 ring-emerald-500/25 dark:text-emerald-300',
  negative: 'bg-rose-500/12 text-rose-700 ring-1 ring-rose-500/25 dark:text-rose-300',
  warn: 'bg-amber-500/14 text-amber-700 ring-1 ring-amber-500/30 dark:text-amber-300',
  brand: 'bg-brand-500/12 text-brand-700 ring-1 ring-brand-500/25 dark:text-brand-300',
  amber: 'bg-amber-500/12 text-amber-700 ring-1 ring-amber-500/25 dark:text-amber-300',
};

interface BadgeProps {
  tone?: Tone;
  children: ReactNode;
  className?: string;
  title?: string;
}

export const Badge = ({ tone = 'neutral', children, className, title }: BadgeProps) => (
  <span title={title} className={clsx('chip tabular', TONES[tone], className)}>
    {children}
  </span>
);
