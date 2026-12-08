import { useRef, type ElementType, type KeyboardEvent } from 'react';

export interface PresetChip {
  id: string;
  label: string;
  /** Optional leading icon (decorative: the label carries the meaning). */
  icon?: ElementType;
  disabled?: boolean;
}

export interface PresetChipsProps {
  /** Accessible name of the group. */
  label: string;
  options: PresetChip[];
  /** The selected chip id. */
  value: string;
  onChange: (id: string) => void;
}

// Chip group with single select (a preset, a period, a view). role=radiogroup with role=radio chips: arrow keys move and select.
// Each chip is at least 44px tall; the chip shape is a pill (the only rounded control with radius 0 elsewhere).
export function PresetChips({ label, options, value, onChange }: PresetChipsProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const selectedIndex = options.findIndex((option) => option.id === value);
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
    }
  };

  return (
    <div className="rds-chips" role="radiogroup" aria-label={label}>
      {options.map((option, index) => {
        const Icon = option.icon;
        const checked = option.id === value;
        return (
          <button
            key={option.id}
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={index === tabStop ? 0 : -1}
            disabled={option.disabled}
            className={`rds-chips__chip${checked ? ' rds-chips__chip--selected' : ''}`}
            onClick={() => onChange(option.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            {Icon ? <Icon size={16} aria-hidden="true" /> : null}
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
