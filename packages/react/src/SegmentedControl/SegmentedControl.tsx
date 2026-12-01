import { useRef, type KeyboardEvent } from 'react';

export interface SegmentedOption {
  id: string;
  label: string;
  disabled?: boolean;
}

export interface SegmentedControlProps {
  /** Accessible name of the group (shown above it by the caller). */
  label: string;
  options: SegmentedOption[];
  value: string;
  onChange: (id: string) => void;
  disabled?: boolean;
}

// One choice among 2 to 5 short options (for example theme: light, system, dark). role=radiogroup with role=radio
// buttons: arrow keys move and select, Home and End jump to the ends. Each option is at least 44px tall.
export function SegmentedControl({ label, options, value, onChange, disabled = false }: SegmentedControlProps) {
  if (options.length < 2 || options.length > 5) {
    throw new Error('SegmentedControl needs 2 to 5 options');
  }
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const selectedIndex = options.findIndex((option) => option.id === value);
  // The checked option is the tab stop; with no match the first enabled option is.
  const tabStop = selectedIndex >= 0 ? selectedIndex : options.findIndex((option) => !option.disabled);

  const move = (from: number, step: number) => {
    let index = from;
    for (let i = 0; i < options.length; i += 1) {
      index = (index + step + options.length) % options.length;
      if (!options[index].disabled) break;
    }
    const next = options[index];
    if (!next || next.disabled) return;
    onChange(next.id);
    refs.current[index]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      move(index, 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      move(index, -1);
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      const enabled = options.flatMap((option, i) => (option.disabled ? [] : [i]));
      const target = event.key === 'Home' ? enabled[0] : enabled[enabled.length - 1];
      if (target !== undefined) {
        onChange(options[target].id);
        refs.current[target]?.focus();
      }
    }
  };

  return (
    <div className="rds-segmented" role="radiogroup" aria-label={label}>
      {options.map((option, index) => {
        const checked = option.id === value;
        return (
          <button
            key={option.id}
            ref={(node) => {
              refs.current[index] = node;
            }}
            type="button"
            role="radio"
            className="rds-segmented__option"
            aria-checked={checked}
            tabIndex={index === tabStop ? 0 : -1}
            disabled={disabled || option.disabled}
            onClick={() => onChange(option.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
