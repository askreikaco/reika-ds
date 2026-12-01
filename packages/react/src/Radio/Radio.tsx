import { createContext, useContext, useId, type ReactNode } from 'react';

export interface RadioGroupContextValue {
  name: string;
  value: string | null;
  disabled: boolean;
  onChange: (value: string) => void;
}

// Provided by RadioGroup. A Radio outside a group takes name, checked and onChange from its own props.
export const RadioGroupContext = createContext<RadioGroupContextValue | null>(null);

export type RadioVariant = 'plain' | 'selectable';

export interface RadioProps {
  value: string;
  label: ReactNode;
  helper?: string;
  disabled?: boolean;
  variant?: RadioVariant;
  /** Outside a RadioGroup only. */
  name?: string;
  checked?: boolean;
  onChange?: (value: string) => void;
}

// One radio as a row, with label and helper. The whole row (48px tall) is the touch target.
export function Radio({ value, label, helper, disabled, variant = 'plain', name, checked, onChange }: RadioProps) {
  const group = useContext(RadioGroupContext);
  const id = useId();
  const labelId = `${id}-label`;
  const helperId = `${id}-helper`;
  const isChecked = group ? group.value === value : Boolean(checked);
  const isDisabled = Boolean(disabled || group?.disabled);
  const classes = ['rds-radio', variant === 'selectable' ? 'rds-radio--selectable' : ''].filter(Boolean).join(' ');
  return (
    <div className={classes}>
      <label className="rds-radio__row">
        <input
          id={id}
          className="rds-radio__input"
          type="radio"
          name={group?.name ?? name}
          value={value}
          checked={isChecked}
          disabled={isDisabled}
          aria-labelledby={labelId}
          aria-describedby={helper ? helperId : undefined}
          onChange={() => (group ? group.onChange(value) : onChange?.(value))}
        />
        <span className="rds-radio__text">
          <span id={labelId} className="rds-radio__label">
            {label}
          </span>
          {helper ? (
            <span id={helperId} className="rds-radio__helper">
              {helper}
            </span>
          ) : null}
        </span>
      </label>
    </div>
  );
}
