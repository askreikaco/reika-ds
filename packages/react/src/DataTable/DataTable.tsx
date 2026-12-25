import { isValidElement, useId, type ReactNode } from 'react';
import {
  Checkbox,
  OverflowMenu,
  OverflowMenuItem,
  Pagination,
  Table,
  TableBatchAction,
  TableBatchActions,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  TableSelectAll,
  TableSelectRow,
  TableToolbar,
  ContainedList,
} from '@carbon/react';
import { Toggle } from '../Wrappers/Wrappers.js';
import { ListRow, type ListRowProps } from '../ListRow/ListRow.js';
import { StateBlock } from '../StateBlock/StateBlock.js';
import { useIsPhone } from '../internal/useIsPhone.js';

export type DataTableSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type DataTableSortDirection = 'asc' | 'desc';

export interface DataTableColumn {
  key: string;
  header: string;
  /** Right-aligned, tabular figures. */
  numeric?: boolean;
  sortable?: boolean;
  /** The cell is a Toggle bound to the boolean value of this key (see onToggle). */
  toggle?: boolean;
  /** Table cells: one line with an ellipsis; the title attribute holds the full value (the cell's title, or its text). */
  truncate?: boolean;
}

/** A text cell with an optional title attribute (the full value of a truncated cell) and an optional link. */
export interface DataTableCellObject {
  text: string;
  title?: string;
  href?: string;
}

/** A row: id is unique; every other key is the cell content of the column with that key (a ReactNode, or a DataTableCellObject). */
export type DataTableRow = { id: string } & Record<string, ReactNode | DataTableCellObject>;

function isCellObject(value: unknown): value is DataTableCellObject {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value) && !isValidElement(value) && 'text' in (value as object);
}

/** The rendered content of a cell, and the title for a truncated one. */
function cellContent(value: unknown): { content: ReactNode; title?: string } {
  if (isCellObject(value)) {
    const link = value.href ? <a className="rds-data-table__cell-link" href={value.href}>{value.text}</a> : value.text;
    return { content: link, title: value.title ?? value.text };
  }
  const plain = typeof value === 'string' || typeof value === 'number' ? String(value) : undefined;
  return { content: value as ReactNode, title: plain };
}

export interface DataTableBulkAction {
  id: string;
  label: string;
  /** Called with the ids of the selected rows. */
  onClick: (ids: string[]) => void;
}

/** One item in the overflow (⋯) menu of a row. */
export interface DataTableRowMenuItem {
  id: string;
  label: string;
  onClick: () => void;
  /** Error colour for destructive items. */
  danger?: boolean;
}

export interface DataTableLabels {
  selectAll?: string;
  /** Toggle state text, off and on. */
  toggleOff?: string;
  toggleOn?: string;
  selectRow?: string;
  /** Batch bar: clears the selection. */
  clearSelection?: string;
  /** Batch bar count, for example "3 selected". */
  selectedCount?: (count: number) => string;
  empty?: string;
  loading?: string;
  error?: string;
  retry?: string;
  previous?: string;
  next?: string;
  itemsPerPage?: string;
  pageNumber?: string;
  /** Pagination range, for example "1-10 of 42". */
  itemRange?: (min: number, max: number, total: number) => string;
  /** Accessible name of the ⋯ button in each row. */
  rowMenu?: string;
  /** Summary of the column picker. */
  columns?: string;
  /** Column picker: a column that is shown. */
  showColumn?: (header: string) => string;
}

const DEFAULT_LABELS: Required<DataTableLabels> = {
  selectAll: 'Select all rows',
  selectRow: 'Select row',
  clearSelection: 'Cancel',
  toggleOff: 'Off',
  toggleOn: 'On',
  selectedCount: (count) => `${count} selected`,
  empty: 'No results',
  loading: 'Loading',
  error: 'Could not load the rows',
  retry: 'Retry',
  previous: 'Previous page',
  next: 'Next page',
  itemsPerPage: 'Items per page:',
  pageNumber: 'Page number',
  itemRange: (min, max, total) => `${min}-${max} of ${total}`,
  rowMenu: 'Row actions',
  columns: 'Columns',
  showColumn: (header) => `Show ${header}`,
};

export interface DataTablePagination {
  /** Current page, in pageBase units. */
  page: number;
  pageSize: number;
  total: number;
  onChange: (state: { page: number; pageSize: number }) => void;
  /** First page number: 1 (default, Carbon style) or 0 (zero-based API). onChange uses the same base. */
  pageBase?: 0 | 1;
}

export interface DataTableProps {
  columns: DataTableColumn[];
  rows: DataTableRow[];
  /** Active sort. The caller sorts the rows; this component only shows the state. */
  sort?: { key: string; dir: DataTableSortDirection } | null;
  onSort?: (key: string) => void;
  size?: DataTableSize;
  selectable?: boolean;
  /** Selected row ids. */
  selected?: string[];
  onSelect?: (ids: string[]) => void;
  /** Shown in the batch bar while rows are selected. */
  bulkActions?: DataTableBulkAction[];
  /** Phone (below md): render each row as a ListRow instead of the table. Selection stays on the table. */
  phoneList?: (row: DataTableRow) => ListRowProps;
  /** Phone (below md): render each row as a card with label: value pairs. Ignored when phoneList is set. */
  phoneCards?: boolean;
  /** Makes each row a link. Return undefined for a row without a link. Keep one link per row. */
  rowHref?: (row: DataTableRow) => string | undefined;
  /** Inline actions for each row (rendered in the last cell; keep to one or two). */
  rowActions?: (row: DataTableRow) => ReactNode;
  /** Items for the ⋯ overflow menu of each row. Return an empty array for no menu. */
  rowMenu?: (row: DataTableRow) => DataTableRowMenuItem[];
  /** Toggle columns: called with the row id, the column key and the new value. */
  onToggle?: (id: string, key: string, checked: boolean) => void;
  /** Column visibility: the keys in `hidden` are not rendered (table and cards). Shows a column picker. */
  columnVisibility?: { hidden: string[]; onChange: (hidden: string[]) => void };
  /** Header row stays on screen while the body scrolls (md and up). */
  stickyHeader?: boolean;
  /** Total row at the end, by column key: { name: 'Total', amount: '12.500.000 ₫' }. On phone it closes the list or the
   *  cards as label: value pairs. The caller works the totals out, over all rows and not only the ones on the page. */
  total?: Record<string, ReactNode | DataTableCellObject>;
  /** Table caption (screen readers; shown as a visible caption too). */
  caption?: string;
  pagination?: DataTablePagination;
  /** Loading: a skeleton replaces the rows. */
  loading?: boolean;
  /** Error: a notice replaces the rows. Pass a string (message) or ReactNode. */
  error?: ReactNode;
  /** Called by the Retry button of the error state. Retry is hidden without it. */
  onRetry?: () => void;
  /** Shown instead of the table when there are no rows. Default: StateBlock empty. */
  empty?: ReactNode;
  labels?: DataTableLabels;
}

const PAGE_SIZES = [10, 20, 50];

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

// Table with optional selection, bulk actions, sort, pagination, loading/error states, row links, row actions and
// menu, toggle cells, column visibility and a phone mode (ListRow list or label: value cards). Built on Carbon Table
// primitives (TableBatchActions, Pagination, OverflowMenu), so selection, sort and paging stay controlled by the caller.
export function DataTable({
  columns: allColumns,
  rows,
  sort = null,
  onSort,
  size = 'md',
  selectable = false,
  selected = [],
  onSelect,
  bulkActions,
  phoneList,
  phoneCards = false,
  rowHref,
  rowActions,
  rowMenu,
  onToggle,
  columnVisibility,
  stickyHeader = false,
  caption,
  total,
  pagination,
  loading = false,
  error,
  onRetry,
  empty,
  labels,
}: DataTableProps) {
  const L = { ...DEFAULT_LABELS, ...labels };
  const phone = useIsPhone();
  const baseId = useId();

  const hiddenSet = new Set(columnVisibility?.hidden ?? []);
  const columns = allColumns.filter((column) => !hiddenSet.has(column.key));
  const hasActions = Boolean(rowActions || rowMenu);

  if (loading) {
    return (
      <div className="rds-data-table">
        <StateBlock kind="loading" title={L.loading} />
      </div>
    );
  }
  if (error) {
    return (
      <div className="rds-data-table">
        <StateBlock
          kind="error"
          title={L.error}
          message={error}
          onRetry={onRetry}
          labels={{ retry: L.retry }}
        />
      </div>
    );
  }
  if (rows.length === 0) {
    return <div className="rds-data-table">{empty ?? <StateBlock kind="empty" title={L.empty} />}</div>;
  }

  const selectedSet = new Set(selected);
  const selectedCount = rows.filter((row) => selectedSet.has(row.id)).length;
  const allSelected = selectedCount === rows.length;
  const someSelected = selectedCount > 0 && !allSelected;

  const toggle = (id: string) => {
    const next = selectedSet.has(id) ? selected.filter((item) => item !== id) : [...selected, id];
    onSelect?.(next);
  };
  const toggleAll = () => onSelect?.(allSelected ? [] : rows.map((row) => row.id));

  const pageBase = pagination?.pageBase ?? 1;
  const pageSizes = pagination ? [...new Set([...PAGE_SIZES, pagination.pageSize])].sort((a, b) => a - b) : [];

  // Batch bar: a Carbon TableToolbar, so the bar replaces the toolbar strip above the table and never covers rows.
  const picker = columnVisibility ? (
    <details className="rds-data-table__columns">
      <summary className="rds-data-table__columns-summary">{L.columns}</summary>
      <fieldset className="rds-data-table__columns-list">
        <legend className="rds-vh">{L.columns}</legend>
        {allColumns.map((column) => (
          <Checkbox
            key={column.key}
            id={`${baseId}-col-${column.key}`}
            labelText={L.showColumn(column.header)}
            checked={!hiddenSet.has(column.key)}
            onChange={(_e, { checked }) => {
              const next = checked ? columnVisibility.hidden.filter((key) => key !== column.key) : [...columnVisibility.hidden, column.key];
              columnVisibility.onChange(next);
            }}
          />
        ))}
      </fieldset>
    </details>
  ) : null;

  const toolbar = selectable || picker ? (
    <TableToolbar>
      {selectable ? (
        <TableBatchActions
          shouldShowBatchActions={selectedCount > 0}
          totalSelected={selectedCount}
          onCancel={() => onSelect?.([])}
          translateWithId={(id, options) => {
            if (id === 'carbon.table.batch.cancel') return L.clearSelection;
            if (id === 'carbon.table.batch.selectAll') return L.selectAll;
            return L.selectedCount(options?.totalSelected ?? selectedCount);
          }}
        >
          {(bulkActions ?? []).map((action) => (
            <TableBatchAction key={action.id} onClick={() => action.onClick(selected)}>
              {action.label}
            </TableBatchAction>
          ))}
        </TableBatchActions>
      ) : null}
      {picker}
    </TableToolbar>
  ) : null;

  const rowMenuFor = (row: DataTableRow) => (rowMenu ? rowMenu(row) : []);
  const actionsFor = (row: DataTableRow) => (
    <>
      {rowActions ? rowActions(row) : null}
      {rowMenu && rowMenuFor(row).length > 0 ? (
        <OverflowMenu
          size="md"
          flipped
          iconDescription={L.rowMenu}
          aria-label={L.rowMenu}
          className="rds-data-table__menu"
        >
          {rowMenuFor(row).map((item) => (
            <OverflowMenuItem
              key={item.id}
              itemText={item.label}
              isDelete={item.danger}
              onClick={item.onClick}
            />
          ))}
        </OverflowMenu>
      ) : null}
    </>
  );

  // Whole-row link: one anchor in the first column, stretched over the row with ::after (CSS). Actions sit above it.
  const linkFor = (row: DataTableRow, content: ReactNode) => {
    const href = rowHref?.(row);
    return href ? <a className="rds-data-table__rowlink" href={href}>{content}</a> : content;
  };

  // Phone total: the first column with a value is the heading, the rest are label: value pairs.
  const totalColumns = total ? columns.filter((column) => total[column.key] !== undefined && total[column.key] !== null) : [];
  const totalHead = totalColumns[0] && !totalColumns[0].numeric ? totalColumns[0] : undefined;
  const phoneTotal =
    total && totalColumns.length > 0 ? (
      <div className="rds-data-table__total-block">
        {totalHead ? <p className="rds-data-table__card-title">{cellContent(total[totalHead.key]).content}</p> : null}
        <dl className="rds-data-table__card-fields">
          {totalColumns
            .filter((column) => column !== totalHead)
            .map((column) => (
              <div key={column.key} className="rds-data-table__card-field">
                <dt>{column.header}</dt>
                <dd className={cx(column.numeric && 'rk-tabular rds-data-table__numeric')}>{cellContent(total[column.key]).content}</dd>
              </div>
            ))}
        </dl>
      </div>
    ) : null;

  const cardMode = phoneCards && !phoneList && phone;
  const listMode = Boolean(phoneList && phone);

  const body = listMode ? (
    <>
      {toolbar}
      <ContainedList className="rds-data-table__list">
        {rows.map((row) => {
          const props = phoneList!(row);
          const check = selectable ? (
            <Checkbox
              id={`${baseId}-phone-${row.id}`}
              labelText={L.selectRow}
              hideLabel
              checked={selectedSet.has(row.id)}
              onChange={() => toggle(row.id)}
            />
          ) : null;
          return <ListRow key={row.id} {...props} leading={check ?? props.leading} />;
        })}
      </ContainedList>
      {phoneTotal}
    </>
  ) : cardMode ? (
    <>
      {toolbar}
      <ul className="rds-data-table__cards">
        {rows.map((row) => {
          const titleColumn = columns[0];
          const href = rowHref?.(row);
          const menu = hasActions ? <div className="rds-data-table__card-actions">{actionsFor(row)}</div> : null;
          return (
            <li key={row.id} className={cx('rds-data-table__card', href && 'rds-data-table__card--link', selectedSet.has(row.id) && 'rds-data-table__card--selected')}>
              <div className="rds-data-table__card-head">
                {selectable ? (
                  <Checkbox
                    id={`${baseId}-card-${row.id}`}
                    labelText={L.selectRow}
                    hideLabel
                    checked={selectedSet.has(row.id)}
                    onChange={() => toggle(row.id)}
                  />
                ) : null}
                <span className="rds-data-table__card-title">
                  {titleColumn ? linkFor(row, cellContent(row[titleColumn.key]).content) : null}
                </span>
                {menu}
              </div>
              <dl className="rds-data-table__card-fields">
                {columns.slice(1).map((column) => (
                  <div key={column.key} className="rds-data-table__card-field">
                    <dt>{column.header}</dt>
                    <dd className={cx(column.numeric && 'rk-tabular rds-data-table__numeric')}>{cellContent(row[column.key]).content}</dd>
                  </div>
                ))}
              </dl>
            </li>
          );
        })}
      </ul>
      {phoneTotal}
    </>
  ) : (
    <TableContainer className="rds-data-table__scroll">
      {toolbar}
      <Table size={size} className="rds-data-table__table">
        {caption ? <caption className="rds-data-table__caption">{caption}</caption> : null}
        <TableHead>
          <TableRow>
            {selectable ? (
              <TableSelectAll
                id={`${baseId}-all`}
                name={`${baseId}-all`}
                ariaLabel={L.selectAll}
                checked={allSelected}
                indeterminate={someSelected}
                onSelect={toggleAll}
              />
            ) : null}
            {columns.map((column) => {
              const active = sort?.key === column.key;
              return (
                <TableHeader
                  key={column.key}
                  className={cx(column.numeric && 'rds-data-table__numeric')}
                  isSortable={Boolean(column.sortable)}
                  isSortHeader={active}
                  sortDirection={active ? (sort.dir === 'asc' ? 'ASC' : 'DESC') : 'NONE'}
                  onClick={() => onSort?.(column.key)}
                >
                  {column.header}
                </TableHeader>
              );
            })}
            {hasActions ? <th scope="col" className="rds-data-table__actions-head"><span className="rds-vh">{L.rowMenu}</span></th> : null}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow
              key={row.id}
              isSelected={selectedSet.has(row.id)}
              className={cx(rowHref?.(row) && 'rds-data-table__row--link')}
            >
              {selectable ? (
                <TableSelectRow
                  id={`${baseId}-row-${row.id}`}
                  name={`${baseId}-row-${row.id}`}
                  ariaLabel={L.selectRow}
                  checked={selectedSet.has(row.id)}
                  onSelect={() => toggle(row.id)}
                />
              ) : null}
              {columns.map((column, index) => {
                const cell = cellContent(row[column.key]);
                const truncated = column.truncate && !column.toggle;
                // Truncate: the ellipsis span wraps the content; in the first column the row link wraps the span.
                const body = truncated ? <span className="rds-data-table__ellipsis" title={cell.title}>{cell.content}</span> : cell.content;
                return (
                <TableCell
                  key={column.key}
                  title={truncated ? cell.title : undefined}
                  className={cx(
                    column.numeric && 'rk-tabular rds-data-table__numeric',
                    column.toggle && 'rds-data-table__toggle',
                    truncated && 'rds-data-table__truncate',
                  )}
                >
                  {column.toggle ? (
                    <Toggle
                      id={`${baseId}-tg-${row.id}-${column.key}`}
                      labelText={column.header}
                      size="sm"
                      labelA={L.toggleOff}
                      labelB={L.toggleOn}
                      toggled={Boolean(row[column.key])}
                      onToggle={(checked: boolean) => onToggle?.(row.id, column.key, checked)}
                    />
                  ) : (
                    index === 0 ? linkFor(row, body) : body
                  )}
                </TableCell>
                );
              })}
              {hasActions ? <TableCell className="rds-data-table__actions">{actionsFor(row)}</TableCell> : null}
            </TableRow>
          ))}
        </TableBody>
        {total ? (
          <tfoot className="rds-data-table__total">
            <TableRow>
              {selectable ? <TableCell /> : null}
              {columns.map((column) => (
                <TableCell key={column.key} className={cx(column.numeric && 'rk-tabular rds-data-table__numeric')}>
                  {cellContent(total[column.key]).content}
                </TableCell>
              ))}
              {hasActions ? <TableCell /> : null}
            </TableRow>
          </tfoot>
        ) : null}
      </Table>
    </TableContainer>
  );

  return (
    <div
      className={cx(
        'rds-data-table',
        `rds-data-table--${size}`,
        stickyHeader && 'rds-data-table--sticky',
        cardMode && 'rds-data-table--cards',
      )}
    >
      {body}

      {pagination ? (
        <Pagination
          page={pagination.page + 1 - pageBase}
          pageSize={pagination.pageSize}
          pageSizes={pageSizes}
          totalItems={pagination.total}
          backwardText={L.previous}
          forwardText={L.next}
          itemsPerPageText={L.itemsPerPage}
          pageNumberText={L.pageNumber}
          itemRangeText={L.itemRange}
          onChange={({ page, pageSize }) => pagination.onChange({ page: page - 1 + pageBase, pageSize })}
        />
      ) : null}
    </div>
  );
}
