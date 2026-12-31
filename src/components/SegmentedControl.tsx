import React from 'react';

export interface SegmentedOption<T extends string> {
  id: T;
  label: string;
  count?: number;
}

export interface SegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className = '',
}: SegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex items-center gap-1 p-1 rounded-[var(--pb-radius-md)] bg-[var(--pb-bg-subtle)] max-w-full overflow-x-auto ${className}`}
    >
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--pb-radius-sm)] text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--pb-accent)] ${
              active
                ? 'bg-[var(--pb-bg-surface)] text-[var(--pb-text-primary)] shadow-xs'
                : 'text-[var(--pb-text-secondary)] hover:text-[var(--pb-text-primary)]'
            }`}
          >
            <span>{opt.label}</span>
            {typeof opt.count === 'number' && (
              <span className="tabular-nums text-[var(--pb-text-muted)]">{opt.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
