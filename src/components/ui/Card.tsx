import clsx from 'clsx';
import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
}

export const Card = ({ children, className }: CardProps) => (
  <section className={clsx('card', className)}>{children}</section>
);

interface CardHeaderProps {
  title: string;
  subtitle?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export const CardHeader = ({ title, subtitle, icon, actions, className }: CardHeaderProps) => (
  <header className={clsx('flex flex-wrap items-start justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5', className)}>
    <div className="flex min-w-0 items-start gap-3">
      {icon ? (
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-500/10 text-brand-600 dark:text-brand-300">
          {icon}
        </span>
      ) : null}
      <div className="min-w-0">
        <h2 className="text-[0.95rem] font-semibold leading-tight text-ink">{title}</h2>
        {subtitle ? <p className="mt-1 text-xs leading-relaxed text-ink-muted">{subtitle}</p> : null}
      </div>
    </div>
    {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
  </header>
);
