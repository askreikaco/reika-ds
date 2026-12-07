import { useEffect } from 'react';
import { applyThemeMode, type ThemeMode } from '../internal/theme.js';

export type { ThemeMode } from '../internal/theme.js';

export interface ThemeChoiceLabels {
  /** Group label above the three choices. */
  legend: string;
  system: string;
  light: string;
  dark: string;
}

export interface ThemeChoiceProps {
  value: ThemeMode;
  onChange: (value: ThemeMode) => void;
  labels: ThemeChoiceLabels;
  /**
   * Apply the choice to the page: data-theme on <html> and the Carbon theme class (system removes both).
   * Default true. Storing the choice is still the caller's job.
   */
  apply?: boolean;
  /** Name of the radio group (unique per page). Default: rds-theme. */
  name?: string;
}

const MODES: ThemeMode[] = ['system', 'light', 'dark'];

// Light, system or dark as three 44px segments. Radio inputs under the labels: the arrow keys and the group name
// work natively. With apply (default), the page follows the choice at once.
export function ThemeChoice({ value, onChange, labels, apply = true, name = 'rds-theme' }: ThemeChoiceProps) {
  useEffect(() => {
    if (apply) applyThemeMode(value);
  }, [apply, value]);

  return (
    <fieldset className="rds-theme-choice">
      <legend className="rds-theme-choice__legend">{labels.legend}</legend>
      <div className="rds-theme-choice__row">
        {MODES.map((mode) => {
          const id = `${name}-${mode}`;
          return (
            <span key={mode} className="rds-theme-choice__option">
              <input
                id={id}
                type="radio"
                name={name}
                value={mode}
                checked={value === mode}
                className="rds-theme-choice__input"
                onChange={() => onChange(mode)}
              />
              <label htmlFor={id} className="rds-theme-choice__label">
                {labels[mode]}
              </label>
            </span>
          );
        })}
      </div>
    </fieldset>
  );
}
