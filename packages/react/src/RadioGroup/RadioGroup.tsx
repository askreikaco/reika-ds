import { useId, type ReactNode } from 'react';
import { RadioGroupContext } from '../Radio/Radio.js';

export interface RadioGroupProps {
  /** Visible legend: the question the radios answer. */
  legend: string;
  value: string | null;
  onChange: (value: string) => void;
  /** Radio rows (Radio elements without name, checked or onChange). */
  children: ReactNode;
  disabled?: boolean;
  /** Error text under the group. */
  error?: string;
}

// A fieldset of Radio rows with one legend. Arrow keys, Space and the native group behaviour come from the radios.
export function RadioGroup({ legend, value, onChange, children, disabled = false, error }: RadioGroupProps) {
  const name = useId();
  const errorId = `${name}-error`;
  return (
    <fieldset className="rds-radio-group" aria-describedby={error ? errorId : undefined}>
      <legend className="rds-radio-group__legend">{legend}</legend>
      <RadioGroupContext.Provider value={{ name, value, disabled, onChange }}>{children}</RadioGroupContext.Provider>
      {error ? (
        <p id={errorId} className="rds-radio-group__error" role="alert">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
