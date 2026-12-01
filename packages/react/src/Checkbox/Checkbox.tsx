import { useId, type ReactNode } from 'react';

export type CheckboxVariant = 'plain' | 'selectable';

export interface CheckboxProps {
  /** Visible label (the accessible name). */
  label: ReactNode;
  /** Shown under the label; linked as the description. */
  helper?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  /** Error text under the row. Marks the row invalid. */
  error?: string;
  /** plain: a row. selectable: a bordered row that turns highlighted when checked. */
  variant?: CheckboxVariant;
  name?: string;
  required?: boolean;
}

// One checkbox as a row: the whole row (48px tall) is the touch target; label and helper sit beside the box.
export function Checkbox({ label, helper, checked, onChange, disabled = false, error, variant = 'plain', name, required = false }: CheckboxProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const helperId = `${id}-helper`;
  const errorId = `${id}-error`;
  const classes = ['rds-check', variant === 'selectable' ? 'rds-check--selectable' : '', error ? 'rds-check--invalid' : '']
    .filter(Boolean)
    .join(' ');
  return (
    <div className={classes}>
      <label className="rds-check__row">
        <input
          id={id}
          className="rds-check__input"
          type="checkbox"
          name={name}
          checked={checked}
          required={required}
          disabled={disabled}
          aria-labelledby={labelId}
          aria-describedby={[helper ? helperId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined}
          aria-invalid={error ? true : undefined}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span className="rds-check__text">
          <span id={labelId} className="rds-check__label">
            {label}
          </span>
          {helper ? (
            <span id={helperId} className="rds-check__helper">
              {helper}
            </span>
          ) : null}
        </span>
      </label>
      {error ? (
        <p id={errorId} className="rds-check__error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
