import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--pb-accent)] text-[var(--pb-accent-fg)] hover:bg-[var(--pb-accent-hover)] border border-transparent',
  secondary:
    'bg-[var(--pb-bg-surface)] text-[var(--pb-text-primary)] hover:bg-[var(--pb-bg-hover)] border border-[var(--pb-border-hairline)]',
  ghost:
    'bg-transparent text-[var(--pb-text-secondary)] hover:text-[var(--pb-text-primary)] hover:bg-[var(--pb-bg-hover)] border border-transparent',
  danger:
    'bg-[var(--pb-status-danger)] text-white hover:opacity-90 border border-transparent',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-9 px-4 text-sm gap-2',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center rounded-[var(--pb-radius-sm)] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pb-accent)] ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
