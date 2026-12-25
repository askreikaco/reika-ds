import { useEffect, useRef, type ReactNode } from 'react';

// FilterTabs: one choice for the list below, as one line of tabs that scrolls sideways and never wraps.
// Use Tabs when each tab has its own panel. These are buttons with aria-pressed, because there is no panel to point at.
export interface FilterTabItem {
  id: string;
  label: ReactNode;
  /** Rows behind this tab, shown after the label. */
  count?: number;
}

export interface FilterTabsProps {
  /** Accessible name of the group, for example "Status". */
  label: string;
  items: FilterTabItem[];
  /** Selected id (controlled). */
  value: string;
  onChange: (id: string) => void;
}

export function FilterTabs({ label, items, value, onChange }: FilterTabsProps) {
  const row = useRef<HTMLDivElement>(null);

  // The selected tab is always in view, also when the page opens with a tab from the address. Only the row moves.
  useEffect(() => {
    const box = row.current;
    const tab = box?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!box || !tab) return;
    const start = tab.offsetLeft;
    const end = start + tab.offsetWidth;
    if (start < box.scrollLeft) box.scrollLeft = start;
    else if (end > box.scrollLeft + box.clientWidth) box.scrollLeft = end - box.clientWidth;
  }, [value, items.length]);

  return (
    <div ref={row} role="group" aria-label={label} className="rds-tabs rds-tabs--filter">
      {items.map((item) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={selected}
            className={selected ? 'rds-tabs__tab rds-tabs__tab--selected' : 'rds-tabs__tab'}
            onClick={() => onChange(item.id)}
          >
            {item.label}
            {item.count !== undefined ? <> <span className="rds-tabs__count">{item.count}</span></> : null}
          </button>
        );
      })}
    </div>
  );
}
