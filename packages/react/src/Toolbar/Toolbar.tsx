import { useEffect, useId, useState, type ReactNode } from 'react';
import { Button, OverflowMenu, OverflowMenuItem, Search, Select, SelectItem, Tag } from '@carbon/react';
import { Close, Column, Download, Filter } from '@carbon/icons-react';
import { Sheet } from '../Sheet/Sheet.js';
import { AddButton, type AddOption } from '../AddButton/AddButton.js';
import { FilterTabs, type FilterTabsProps } from '../Tabs/FilterTabs.js';
import { useIsPhone } from '../internal/useIsPhone.js';

export interface ToolbarOption {
  id: string;
  label: string;
}

export interface ToolbarAdd {
  /** Text on desktop, title of the list of choices, accessible name on phone. Default: labels.add ("Add"). */
  label?: string;
  /** One thing to add. */
  onClick?: () => void;
  /** Several things to add, already filtered by the person's rights: the button opens them as a list. Empty: no button. */
  options?: AddOption[];
  disabled?: boolean;
}

export interface ToolbarLabels {
  searchLabel?: string;
  clearSearch?: string;
  quickFilters?: string;
  /** Filter button and sheet title. */
  filters?: string;
  /** Accessible name of the Filter button when filters are on. */
  filtersOn?: (count: number) => string;
  add?: string;
  sort?: string;
  columns?: string;
  /** Primary button of the filter sheet without resultCount. */
  done?: string;
  /** Primary button of the filter sheet with resultCount. */
  show?: (count: number) => string;
  /** The line under the tabs with search or filters on. */
  results?: (count: number, total: number) => string;
  /** Clear button in the filter sheet. */
  clear?: string;
  clearFilters?: string;
  activeFilters?: string;
  /** Accessible name of the x on an active filter chip. */
  removeFilter?: (label: string) => string;
}

const DEFAULT_LABELS: Required<ToolbarLabels> = {
  searchLabel: 'Search',
  clearSearch: 'Clear search',
  quickFilters: 'Quick filters',
  filters: 'Filter',
  filtersOn: (count) => `Filter, ${count} on`,
  add: 'Add',
  sort: 'Sort',
  columns: 'Columns',
  done: 'Done',
  show: (count) => `Show ${count}`,
  results: (count, total) => `${count} of ${total}`,
  clear: 'Clear',
  clearFilters: 'Clear filters',
  activeFilters: 'Active filters',
  removeFilter: (label) => `${label}, remove filter`,
};

export interface ToolbarProps {
  /** shortcut false: "/" does not move to the search field (a person can switch single keys off, WCAG 2.1.4). */
  search?: { value: string; onChange: (value: string) => void; placeholder?: string; shortcut?: boolean };
  /** Filter controls. Always in one Sheet behind the Filter button. */
  filters?: ReactNode;
  /** Number of filters that are on, shown on the Filter button. Default: the length of activeFilters. */
  filterCount?: number;
  /** Rows left with the filters that are set now: the sheet's button reads "Show 12". Without it: "Done". */
  resultCount?: number;
  /** Rows in the whole list, from the server when the list loads in parts. With search or filters on: "12 of 143". */
  total?: number;
  /** Active filters as small chips under the row, in one line with the count. onRemove (optional) removes one. */
  activeFilters?: Array<{ id: string; label: string; onRemove?: () => void }>;
  /** Clears every filter: the Clear button in the sheet, and next to the chips when two or more are on. */
  onClearFilters?: () => void;
  /** Sort choice. Sits in the filter sheet. */
  sort?: { options: ToolbarOption[]; value: string; onChange: (id: string) => void };
  /** The one Add button of the page. Leave it out when the person may not add: the rest keeps its place. */
  add?: ToolbarAdd;
  /** One line of tabs under the row, usually the status. */
  tabs?: FilterTabsProps;
  /** Icon button that downloads the visible rows (for example CSV). */
  download?: { label: string; onDownload: () => void };
  /** Column visibility: each option toggles its id in value. */
  columns?: { options: ToolbarOption[]; value: string[]; onChange: (ids: string[]) => void };
  /** Your own summary under the row, in place of "12 of 143". */
  count?: ReactNode;
  density?: 'default' | 'compact';
  labels?: ToolbarLabels;
  /** @deprecated Use tabs for one choice and filters for the rest. */
  quick?: Array<{ id: string; label: string; selected: boolean }>;
  /** @deprecated See quick. */
  onQuick?: (id: string) => void;
  /** @deprecated Use add. On a phone these buttons wrap to a second row. */
  actions?: ReactNode;
}

const TYPING = 'input, textarea, select, [contenteditable="true"]';

// "/" moves to the search field, unless the person is typing or a dialog is open.
function useSearchShortcut(id: string, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof Element && event.target.closest(TYPING)) return;
      if (document.querySelector('.cds--modal.is-visible')) return;
      event.preventDefault();
      document.getElementById(id)?.focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [id, enabled]);
}

// The one row above every list: Search, Filter, Add, always in this order. Under it: the tabs, then one line with the active filters and the count.
// With only tabs and download, the download icon sits at the end of the tabs line.
// Phone: Search and Filter (an icon) in one 48px row that stays at the top while the list scrolls; Add floats at the
// bottom right.
export function Toolbar({
  search,
  filters,
  filterCount,
  resultCount,
  total,
  activeFilters,
  onClearFilters,
  sort,
  add,
  tabs,
  download,
  columns,
  count,
  density = 'default',
  labels,
  quick,
  onQuick,
  actions,
}: ToolbarProps) {
  const L = { ...DEFAULT_LABELS, ...labels };
  const phone = useIsPhone();
  const searchId = useId();
  const sortId = useId();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const shortcut = Boolean(search) && search?.shortcut !== false;
  useSearchShortcut(searchId, shortcut);

  const small = density === 'compact' ? 'sm' : 'md';
  const size = phone ? 'lg' : small;
  const chips = activeFilters ?? [];
  const on = filterCount ?? chips.length;
  const filterName = on > 0 ? L.filtersOn(on) : L.filters;
  const hasSheet = Boolean(filters || sort);
  const narrowed = on > 0 || Boolean(search?.value.trim());
  const results = narrowed && resultCount !== undefined && total !== undefined ? L.results(resultCount, total) : undefined;
  const summary = count ?? results;
  const line = chips.length > 0 || summary !== undefined || Boolean(columns) || Boolean(download);
  const addName = add?.label ?? L.add;
  const addOptions = add?.options ?? (add?.onClick ? [{ id: 'add', label: addName, onClick: add.onClick }] : []);
  const addButton = add ? <AddButton label={addName} options={addOptions} disabled={add.disabled} size={small} /> : null;
  const badge = on > 0 ? <span className="rds-toolbar__badge" aria-hidden="true">{on}</span> : null;
  // Download alone under the tabs would be a row of its own: it takes the end of the tabs line instead.
  const downloadOnTabs =
    Boolean(tabs && download) && !search && !hasSheet && !actions && addOptions.length === 0 &&
    !columns && chips.length === 0 && summary === undefined && !quick?.length;
  const downloadButton = download ? (
    <Button
      kind="ghost"
      size={small}
      hasIconOnly
      renderIcon={Download}
      iconDescription={download.label}
      tooltipPosition="bottom"
      tooltipAlignment="end"
      onClick={download.onDownload}
      className="rds-toolbar__download"
    />
  ) : null;
  const openFilters = () => setFiltersOpen(true);
  const closeFilters = () => setFiltersOpen(false);

  return (
    <div className={`rds-toolbar rds-toolbar--${density}`}>
      {search || hasSheet || (addOptions.length > 0 && !phone) || actions ? (
        <div className={actions ? 'rds-toolbar__main rds-toolbar__main--actions' : 'rds-toolbar__main'}>
          {search ? (
            <Search
              id={searchId}
              size={size}
              labelText={L.searchLabel}
              placeholder={search.placeholder ?? L.searchLabel}
              closeButtonLabelText={L.clearSearch}
              aria-keyshortcuts={shortcut ? '/' : undefined}
              value={search.value}
              onChange={(event) => search.onChange(event.target.value)}
              onClear={() => search.onChange('')}
              className="rds-toolbar__search"
            />
          ) : null}
          {hasSheet ? (
            <span className="rds-toolbar__filter">
              {phone ? (
                <Button
                  kind="tertiary"
                  size={size}
                  hasIconOnly
                  renderIcon={Filter}
                  iconDescription={filterName}
                  tooltipPosition="bottom"
                  tooltipAlignment="end"
                  onClick={openFilters}
                  className="rds-toolbar__filter-button"
                />
              ) : (
                <Button kind="tertiary" size={size} renderIcon={Filter} aria-label={filterName} onClick={openFilters} className="rds-toolbar__filter-button">
                  {L.filters}
                </Button>
              )}
              {badge}
            </span>
          ) : null}
          {phone ? null : addButton}
          {actions ? <div className="rds-toolbar__actions">{actions}</div> : null}
        </div>
      ) : null}

      {phone ? addButton : null}

      {tabs || (quick && quick.length > 0) || line ? (
        <div className={downloadOnTabs ? 'rds-toolbar__under rds-toolbar__under--tabline' : 'rds-toolbar__under'}>
          {tabs ? <FilterTabs {...tabs} /> : null}

          {quick && quick.length > 0 ? (
            <div className="rds-toolbar__chips" role="group" aria-label={L.quickFilters}>
              {quick.map((chip) => (
                <Tag
                  key={chip.id}
                  as="button"
                  type={chip.selected ? 'blue' : 'gray'}
                  size="md"
                  aria-pressed={chip.selected}
                  onClick={() => onQuick?.(chip.id)}
                  className="rds-toolbar__chip"
                >
                  {chip.label}
                </Tag>
              ))}
            </div>
          ) : null}

          {downloadOnTabs ? (
            <div className="rds-toolbar__controls">{downloadButton}</div>
          ) : line ? (
            <div className="rds-toolbar__row">
              {chips.length > 0 ? (
                <div className="rds-toolbar__chips" role="group" aria-label={L.activeFilters}>
                  {chips.map((chip) =>
                    chip.onRemove ? (
                      <Tag
                        key={chip.id}
                        as="button"
                        type="blue"
                        size="md"
                        aria-label={L.removeFilter(chip.label)}
                        onClick={chip.onRemove}
                        className="rds-toolbar__chip rds-toolbar__active"
                      >
                        {chip.label}
                        <Close size={16} aria-hidden="true" className="rds-toolbar__x" />
                      </Tag>
                    ) : (
                      <Tag key={chip.id} type="blue" size="md" className="rds-toolbar__chip rds-toolbar__active">
                        {chip.label}
                      </Tag>
                    ),
                  )}
                  {onClearFilters && chips.length > 1 ? (
                    <Button kind="ghost" size="sm" onClick={onClearFilters} className="rds-toolbar__clear">
                      {L.clearFilters}
                    </Button>
                  ) : null}
                </div>
              ) : null}
              {summary !== undefined ? <span className="rds-toolbar__count" role="status">{summary}</span> : null}
              {columns || download ? (
                <div className="rds-toolbar__controls">
                  {columns ? (
                    <OverflowMenu aria-label={L.columns} iconDescription={L.columns} renderIcon={Column} size={small} flipped>
                      {columns.options.map((option) => {
                        const shown = columns.value.includes(option.id);
                        return (
                          <OverflowMenuItem
                            key={option.id}
                            itemText={option.label}
                            role="menuitemcheckbox"
                            aria-checked={shown}
                            onClick={() =>
                              columns.onChange(shown ? columns.value.filter((id) => id !== option.id) : [...columns.value, option.id])
                            }
                          />
                        );
                      })}
                    </OverflowMenu>
                  ) : null}
                  {downloadButton}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {hasSheet ? (
        <Sheet
          open={filtersOpen}
          onClose={closeFilters}
          title={L.filters}
          primary={{ label: resultCount === undefined ? L.done : L.show(resultCount), onClick: closeFilters }}
          secondary={onClearFilters ? { label: L.clear, onClick: onClearFilters } : undefined}
        >
          <div className="rds-toolbar__sheet">
            {filters}
            {sort ? (
              <Select id={sortId} labelText={L.sort} value={sort.value} onChange={(event) => sort.onChange(event.target.value)}>
                {sort.options.map((option) => (
                  <SelectItem key={option.id} value={option.id} text={option.label} />
                ))}
              </Select>
            ) : null}
          </div>
        </Sheet>
      ) : null}
    </div>
  );
}
