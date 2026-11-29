import type { ReactNode } from 'react';
import styles from './Field.module.css';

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
  /** Render the actual control (input/select/textarea) with the a11y props spread onto it. */
  children: (props: FieldControlProps) => ReactNode;
}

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
    className: [styles.control, error ? styles.invalid : ''].filter(Boolean).join(' '),
  });

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
        {required && (
          <span className={styles.req} aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      {prefix ? (
        <div className={styles.group}>
          <span className={styles.prefix} aria-hidden="true">
            {prefix}
          </span>
          {control}
        </div>
      ) : (
        control
      )}
      {error && (
        <p id={errorId} className={styles.error} role="alert">
          <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.5" />
            <path d="M8 4.75v3.5M8 10.75h.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span>{error}</span>
        </p>
      )}
      {hint && !error && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
    </div>
  );
}
