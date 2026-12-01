import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';

// Tabs: a tablist with roving focus and the panel under it. Left/Right move (wrapping), Home/End jump; focus moves
// and the tab is selected (automatic activation). Each panel is hidden unless its tab is selected.
export interface TabItem {
  id: string;
  label: ReactNode;
  disabled?: boolean;
  /** Panel content for this tab. */
  content?: ReactNode;
}

export interface TabsProps {
  /** Accessible name of the tablist. */
  label: string;
  items: TabItem[];
  /** Selected tab id (controlled). */
  value: string;
  onChange: (id: string) => void;
  className?: string;
}

export function Tabs({ label, items, value, onChange, className }: TabsProps) {
  const base = useId();
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const enabled = items.filter((i) => !i.disabled);

  const select = (id: string) => {
    onChange(id);
    refs.current[id]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, id: string) => {
    if (enabled.length === 0) return;
    const at = enabled.findIndex((i) => i.id === id);
    let next: TabItem | undefined;
    if (e.key === 'ArrowRight') next = enabled[(at + 1) % enabled.length];
    else if (e.key === 'ArrowLeft') next = enabled[(at - 1 + enabled.length) % enabled.length];
    else if (e.key === 'Home') next = enabled[0];
    else if (e.key === 'End') next = enabled[enabled.length - 1];
    if (!next) return;
    e.preventDefault();
    select(next.id);
  };

  return (
    <div className={['rds-tabs-wrap', className].filter(Boolean).join(' ')}>
      <div role="tablist" aria-label={label} className="rds-tabs">
        {items.map((item) => {
          const selected = item.id === value;
          return (
            <button
              key={item.id}
              ref={(el) => {
                refs.current[item.id] = el;
              }}
              type="button"
              role="tab"
              id={`${base}-tab-${item.id}`}
              aria-selected={selected}
              aria-controls={`${base}-panel-${item.id}`}
              tabIndex={selected ? 0 : -1}
              disabled={item.disabled}
              className={selected ? 'rds-tabs__tab rds-tabs__tab--selected' : 'rds-tabs__tab'}
              onClick={() => onChange(item.id)}
              onKeyDown={(e) => onKeyDown(e, item.id)}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {items.map((item) => (
        <div
          key={item.id}
          role="tabpanel"
          id={`${base}-panel-${item.id}`}
          aria-labelledby={`${base}-tab-${item.id}`}
          tabIndex={0}
          hidden={item.id !== value}
          className="rds-tabs__panel"
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}
