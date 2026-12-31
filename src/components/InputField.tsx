import React from 'react';

export interface InputFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  monospace?: boolean;
}

export function InputField({
  label,
  hint,
  monospace = false,
  id,
  className = '',
  ...props
}: InputFieldProps) {
  const inputId = id ?? React.useId();

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="text-xs font-medium text-[var(--pb-text-secondary)]"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`h-9 w-full px-3 rounded-[var(--pb-radius-sm)] bg-[var(--pb-bg-surface)] border border-[var(--pb-border-hairline)] text-sm text-[var(--pb-text-primary)] placeholder:text-[var(--pb-text-muted)] focus:outline-none focus:border-[var(--pb-accent)] transition-colors duration-150 ${
          monospace ? 'font-[var(--pb-font-mono)] text-xs' : ''
        } ${className}`}
        {...props}
      />
      {hint && (
        <span className="text-xs text-[var(--pb-text-muted)]">{hint}</span>
      )}
    </div>
  );
}
