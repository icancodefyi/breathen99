import type { ReactNode } from 'react';

export interface FieldControlProps {
  id: string;
  'aria-invalid': boolean;
  'aria-describedby'?: string;
  'aria-required': boolean;
  className: string;
}

interface FieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  /** Fixed text shown inside the left edge of the control (e.g. "+91"). */
  prefix?: string;
  /** Renders the control (input/select/textarea) with the accessibility props spread onto it. */
  children: (props: FieldControlProps) => ReactNode;
}

import { CONTROL } from './controls';

export { CONTROL };

export const CONTROL_INVALID = 'border-red bg-[#fffafa] focus:border-red focus:shadow-(--ring-focus-red)';

/** Label + control + error, wired together for screen readers and keyboard users. */
export default function Field({ id, label, error, hint, required, prefix, children }: FieldProps) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;

  const control = children({
    id,
    'aria-invalid': Boolean(error),
    'aria-describedby': describedBy,
    'aria-required': Boolean(required),
    className: [CONTROL, prefix ? 'pl-[62px]' : '', error ? CONTROL_INVALID : ''].filter(Boolean).join(' '),
  });

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={id} className="text-caption font-medium tracking-[-0.005em] text-ink">
        {label}
        {required && (
          <span className="text-ink-3" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      {prefix ? (
        <div className="relative flex">
          <span
            className="pointer-events-none absolute inset-y-0 left-0 grid place-items-center pl-[18px] pr-3.5 font-sans text-(length:--fs-body) text-ink-2"
            aria-hidden="true"
          >
            {prefix}
          </span>
          {control}
        </div>
      ) : (
        control
      )}
      {error && (
        <p id={errorId} className="flex items-start gap-1.5 text-[0.82rem] leading-[1.35] text-red-deep" role="alert">
          <svg className="mt-px h-3.5 w-3.5 flex-none" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.5" />
            <path d="M8 4.75v3.5M8 10.75h.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span>{error}</span>
        </p>
      )}
      {hint && !error && (
        <p id={hintId} className="text-small text-ink-3">
          {hint}
        </p>
      )}
    </div>
  );
}
