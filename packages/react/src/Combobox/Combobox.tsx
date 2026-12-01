import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

export interface ComboboxOption {
  id: string;
  label: string;
  disabled?: boolean;
}

export interface ComboboxLabels {
  loading?: string;
  empty?: string;
  /** Text of the last option. Receives the typed text. */
  addNew?: (query: string) => string;
}

const DEFAULT_LABELS: Required<ComboboxLabels> = {
  loading: 'Loading…',
  empty: 'No matches',
  addNew: (query) => `Add new "${query}"`,
};

export interface ComboboxProps<T extends ComboboxOption> {
  label: string;
  /** The chosen option, or null. */
  value: T | null;
  onChange: (option: T | null) => void;
  /** A fixed list, filtered by the typed text (label contains it, any case). Ignored when loadOptions is given. */
  options?: T[];
  /** Async search: called with the typed text on every change. The latest answer wins. Debounce in the caller if needed. */
  loadOptions?: (query: string) => Promise<T[]>;
  /** How an option looks in the list. Default: its label. */
  renderOption?: (option: T) => ReactNode;
  /** When set and the text matches no option, a last option "Add new ..." calls this with the text. */
  onAddNew?: (query: string) => void;
  placeholder?: string;
  helper?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  labels?: ComboboxLabels;
}

type Row<T> = { kind: 'option'; option: T } | { kind: 'add'; query: string };

// Combobox (ARIA 1.2 combobox with a listbox popup). Focus stays in the input; aria-activedescendant points at the
// active option. Keys: ArrowDown/ArrowUp move (and open the list), Enter picks the active row, Escape and Tab close.
export function Combobox<T extends ComboboxOption>({
  label,
  value,
  onChange,
  options,
  loadOptions,
  renderOption,
  onAddNew,
  placeholder,
  helper,
  error,
  required = false,
  disabled = false,
  labels,
}: ComboboxProps<T>) {
  const L = { ...DEFAULT_LABELS, ...labels };
  const id = useId();
  const listId = `${id}-list`;
  const optionId = (index: number) => `${id}-option-${index}`;
  const helperId = `${id}-helper`;
  const errorId = `${id}-error`;
  const [query, setQuery] = useState(value?.label ?? '');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [items, setItems] = useState<T[]>(options ?? []);
  const [loading, setLoading] = useState(false);
  const requestRef = useRef(0);

  // Show the chosen label when the value changes from outside.
  useEffect(() => {
    setQuery(value?.label ?? '');
    // Keyed on the id and label, so a new object with the same content does not reset typing.
  }, [value?.id, value?.label]);

  // Search: the async loader when given, otherwise a filter over the fixed list. Runs on the typed text while open.
  useEffect(() => {
    if (!open) return;
    if (!loadOptions) {
      const needle = query.trim().toLowerCase();
      setItems((options ?? []).filter((option) => option.label.toLowerCase().includes(needle)));
      return;
    }
    const request = ++requestRef.current;
    setLoading(true);
    loadOptions(query.trim())
      .then((result) => {
        if (request === requestRef.current) setItems(result);
      })
      .catch(() => {
        if (request === requestRef.current) setItems([]);
      })
      .finally(() => {
        if (request === requestRef.current) setLoading(false);
      });
  }, [query, open]);

  const typed = query.trim();
  const exact = items.some((item) => item.label.toLowerCase() === typed.toLowerCase());
  const rows: Row<T>[] = [
    ...items.map((option) => ({ kind: 'option' as const, option })),
    ...(onAddNew && typed !== '' && !exact ? [{ kind: 'add' as const, query: typed }] : []),
  ];

  const close = () => {
    setOpen(false);
    setActive(-1);
    setQuery(value?.label ?? '');
  };

  const choose = (row: Row<T> | undefined) => {
    if (!row) return;
    if (row.kind === 'add') {
      onAddNew?.(row.query);
      setOpen(false);
      setActive(-1);
      return;
    }
    if (row.option.disabled) return;
    onChange(row.option);
    setQuery(row.option.label);
    setOpen(false);
    setActive(-1);
  };

  const step = (direction: 1 | -1) => {
    if (!open) {
      setOpen(true);
      return;
    }
    if (rows.length === 0) return;
    let next = active;
    for (let i = 0; i < rows.length; i += 1) {
      next = (next + direction + rows.length) % rows.length;
      const row = rows[next];
      if (!(row.kind === 'option' && row.option.disabled)) break;
    }
    setActive(next);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        step(1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        step(-1);
        break;
      case 'Enter':
        if (open && active >= 0) {
          event.preventDefault();
          choose(rows[active]);
        }
        break;
      case 'Escape':
        if (open) {
          event.preventDefault();
          close();
        }
        break;
      case 'Tab':
        if (open) close();
        break;
      default:
        break;
    }
  };

  const describedBy = [error ? errorId : null, helper && !error ? helperId : null].filter(Boolean).join(' ') || undefined;
  const showStatus = open && loading;
  const showEmpty = open && !loading && rows.length === 0;

  return (
    <div className={`rds-combobox${error ? ' rds-combobox--invalid' : ''}`}>
      <label className="rds-combobox__label" htmlFor={`${id}-input`}>
        {label}
        {required ? (
          <span className="rds-field__required" aria-hidden="true">
            {' *'}
          </span>
        ) : null}
      </label>
      <div className="rds-combobox__control">
        <input
          id={`${id}-input`}
          className="rds-combobox__input"
          type="text"
          role="combobox"
          autoComplete="off"
          placeholder={placeholder}
          value={query}
          disabled={disabled}
          required={required}
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => {
            if (!disabled) setOpen(true);
          }}
          onBlur={close}
          onKeyDown={handleKeyDown}
        />
        {open && (showStatus || showEmpty || rows.length > 0) ? (
          <div className="rds-combobox__popup">
            {showStatus ? (
              <p className="rds-combobox__status" role="status">
                {L.loading}
              </p>
            ) : null}
            {showEmpty ? (
              <p className="rds-combobox__status" role="status">
                {L.empty}
              </p>
            ) : null}
            {rows.length > 0 ? (
              <ul id={listId} className="rds-combobox__list" role="listbox" aria-label={label}>
                {rows.map((row, index) => {
                  if (row.kind === 'add') {
                    return (
                      <li
                        key="add-new"
                        id={optionId(index)}
                        role="option"
                        aria-selected={false}
                        data-active={active === index ? 'true' : undefined}
                        className="rds-combobox__add"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => choose(row)}
                      >
                        {L.addNew(row.query)}
                      </li>
                    );
                  }
                  const selected = value?.id === row.option.id;
                  return (
                    <li
                      key={row.option.id}
                      id={optionId(index)}
                      role="option"
                      aria-selected={selected}
                      aria-disabled={row.option.disabled ? true : undefined}
                      data-active={active === index ? 'true' : undefined}
                      className="rds-combobox__option"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => choose(row)}
                    >
                      {renderOption ? renderOption(row.option) : row.option.label}
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>
      {helper && !error ? (
        <p id={helperId} className="rds-combobox__helper">
          {helper}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="rds-combobox__error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
