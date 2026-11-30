import clsx from 'clsx';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  hint?: string;
}

interface SegmentedProps<T extends string> {
  options: Array<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Equal-width segments when space allows; horizontal scroll (no clip) when labels
 * overflow — e.g. five Czynności modes on a narrow phone.
 */
export const Segmented = <T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = 'md',
  className,
}: SegmentedProps<T>) => (
  <div
    role="radiogroup"
    aria-label={ariaLabel}
    className={clsx(
      'inline-flex w-full min-w-0 items-center gap-1 overflow-x-auto overscroll-x-contain rounded-xl border border-line bg-surface-muted p-1',
      '[-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
      className,
    )}
  >
    {options.map((option) => {
      const active = option.value === value;
      return (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={active}
          title={option.hint}
          onClick={() => onChange(option.value)}
          className={clsx(
            'no-tap-highlight shrink-0 grow whitespace-nowrap rounded-lg font-medium transition-all duration-200',
            size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm',
            active
              ? 'bg-surface text-ink shadow-sm ring-1 ring-line dark:bg-surface-raised'
              : 'text-ink-muted hover:text-ink',
          )}
        >
          {option.label}
        </button>
      );
    })}
  </div>
);
