import clsx from 'clsx';
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';

const CONTROL_CLASS =
  'h-9 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink transition-colors duration-200 placeholder:text-ink-faint hover:border-brand-400/60 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/25';

interface FieldProps {
  label: string;
  hint?: ReactNode;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}

export const Field = ({ label, hint, htmlFor, children, className }: FieldProps) => (
  <div className={clsx('flex flex-col gap-1.5', className)}>
    <label htmlFor={htmlFor} className="text-xs font-medium uppercase tracking-wide text-ink-faint">
      {label}
    </label>
    {children}
    {hint ? <p className="text-xs leading-relaxed text-ink-muted">{hint}</p> : null}
  </div>
);

export const TextInput = ({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) => (
  <input className={clsx(CONTROL_CLASS, 'tabular', className)} {...rest} />
);

export const Select = ({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) => (
  <select className={clsx(CONTROL_CLASS, 'cursor-pointer appearance-none pr-8', className)} {...rest}>
    {children}
  </select>
);
