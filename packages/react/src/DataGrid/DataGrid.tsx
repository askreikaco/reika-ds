import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { Button } from '@carbon/react';
import { ArrowDown, ArrowUp } from '@carbon/icons-react';
import { List } from '../List/List.js';
import { ListRow, type ListRowProps } from '../ListRow/ListRow.js';
import { useIsPhone } from '../internal/useIsPhone.js';

export interface DataGridEdit<Row> {
  kind: 'text' | 'number' | 'date' | 'select';
  /** The value the field starts with (date: YYYY-MM-DD, select: the id of the option). */
  value: (row: Row) => string;
  /** select only. */
  options?: { id: string; label: string }[];
  /** Answers no for a row that must not be changed here. */
  can?: (row: Row) => boolean;
}

export interface DataGridColumn<Row> {
  key: string;
  header: string;
  /** Width in rem. The last column takes the space that is left. */
  width: number;
  /** Right-aligned, tabular figures. */
  numeric?: boolean;
  sortable?: boolean;
  /** One line; what does not fit ends with an ellipsis. */
  cell: (row: Row) => ReactNode;
  /** The full text of the cell, shown on hover. */
  title?: (row: Row) => string | undefined;
  edit?: DataGridEdit<Row>;
}

export interface DataGridLabels {
  /** Phone: the button for the next rows. */
  more?: string;
  /** Shown when saving breaks without a reason from the caller. */
  saveFailed?: string;
  /** Shown when a date is only half typed. */
  dateUnfinished?: string;
}

const DEFAULT_LABELS: Required<DataGridLabels> = { more: 'Show more', saveFailed: 'Not saved. Try again.', dateUnfinished: 'Finish the date.' };

export type DataGridRowTone = 'waiting' | 'problem' | 'muted';

export interface DataGridProps<Row> {
  /** Name of the table for screen readers. */
  label: string;
  /** All rows, already filtered and sorted. Only the visible ones are drawn. */
  rows: Row[];
  rowId: (row: Row) => string;
  columns: DataGridColumn<Row>[];
  /** Number of first columns that stay in place while the rest scrolls sideways. */
  frozen?: number;
  sort?: { key: string; dir: 'asc' | 'desc' } | null;
  onSort?: (key: string) => void;
  /** Total row, by column key. It stays at the bottom. The caller works it out over all rows. */
  total?: Record<string, ReactNode>;
  /** Saves one cell. A text is the problem: the field stays open and shows it. null: saved. */
  onEdit?: (row: Row, key: string, value: string) => string | null | Promise<string | null>;
  /** Enter or double click on a cell that is not edited here. */
  onOpen?: (row: Row) => void;
  /** Mark at the start of the row. Say the same in words in a cell: colour alone is not enough. */
  rowTone?: (row: Row) => DataGridRowTone | undefined;
  /** Shown instead of the rows when there are none. */
  empty?: ReactNode;
  /** Phone: one ListRow per row in place of the table. */
  phoneRow: (row: Row) => ListRowProps;
  labels?: DataGridLabels;
}

/** Height of the header, of a row and of the total row, in rem. The styles use the same value (--rds-grid-row). */
const ROW_REM = 2.25;
const OVERSCAN = 8;
const STEP = 4;
// Rows drawn before the height is known.
const FIRST_ROWS = 40;
const PHONE_STEP = 60;
const ICON = 16;

type Move = 'stay' | 'down' | 'right' | 'left' | null;
interface Place {
  /** null = the header. */
  id: string | null;
  key: string;
}
interface Editing extends Place {
  /** Where the row stood, for when it is gone after saving (a filter). */
  at: number;
  typed?: string;
}

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ');

function remPx(): number {
  return Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
}

interface EditorProps<Row> {
  row: Row;
  column: DataGridColumn<Row>;
  typed?: string;
  failed: string;
  unfinished: string;
  save: (row: Row, key: string, value: string) => string | null | Promise<string | null>;
  onClose: (move: Move) => void;
}

// The open field in a cell. Enter saves and goes down, Tab saves and goes to the side, Escape leaves it as it was,
// leaving the field saves too.
function Editor<Row>({ row, column, typed, failed, unfinished, save, onClose }: EditorProps<Row>) {
  const edit = column.edit!;
  const [value, setValue] = useState(() => typed ?? edit.value(row));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const phase = useRef<'open' | 'saving' | 'closed'>('open');
  const field = useRef<HTMLInputElement & HTMLSelectElement>(null);
  const note = useRef<HTMLParagraphElement>(null);
  const errorId = `${column.key}-problem`;

  // The problem stands below the field; near the bottom above it, near the end edge aligned with the end of the cell.
  useLayoutEffect(() => {
    const cell = note.current?.parentElement?.getBoundingClientRect();
    const box = note.current?.closest('[role=grid]')?.getBoundingClientRect();
    const own = note.current?.getBoundingClientRect();
    if (!note.current || !cell || !box || !own) return;
    note.current.classList.toggle('rds-data-grid__problem--above', cell.bottom + own.height + cell.height > box.bottom);
    note.current.classList.toggle('rds-data-grid__problem--end', cell.left + own.width > box.right);
  }, [error]);

  useEffect(() => {
    field.current?.focus({ preventScroll: true });
    if (typed === undefined && edit.kind !== 'select' && edit.kind !== 'date') field.current?.select();
    // Only when the field opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finish = (problem: string | null, move: Move) => {
    if (problem === null) {
      phase.current = 'closed';
      onClose(move);
      return;
    }
    phase.current = 'open';
    setBusy(false);
    setError(problem);
  };
  const commit = (move: Move) => {
    if (phase.current !== 'open') return;
    // A half-typed date reads as empty: it must not be saved as "no date".
    if (field.current?.validity?.badInput) {
      setError(unfinished);
      return;
    }
    if (value === edit.value(row)) {
      finish(null, move);
      return;
    }
    phase.current = 'saving';
    let answer: string | null | Promise<string | null>;
    try {
      answer = save(row, column.key, value);
    } catch {
      answer = failed;
    }
    if (answer === null || typeof answer === 'string') {
      finish(answer, move);
      return;
    }
    setBusy(true);
    answer.then(
      (problem) => finish(problem, move),
      () => finish(failed, move),
    );
  };
  const onKeyDown = (event: KeyboardEvent) => {
    event.stopPropagation();
    // Enter that ends a word of an input method (Vietnamese, Chinese) does not save.
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      if (phase.current === 'open') finish(null, 'stay');
    } else if (event.key === 'Enter') {
      event.preventDefault();
      commit('down');
    } else if (event.key === 'Tab') {
      event.preventDefault();
      commit(event.shiftKey ? 'left' : 'right');
    }
  };
  const shared = {
    ref: field,
    className: 'rds-data-grid__field',
    'aria-label': column.header,
    'aria-invalid': error !== null || undefined,
    'aria-describedby': error !== null ? errorId : undefined,
    'aria-busy': busy || undefined,
    value,
    onKeyDown,
    // Going to another window keeps the field open: a half-typed value is not saved.
    onBlur: (event: FocusEvent) => {
      if (document.activeElement !== event.currentTarget) commit(null);
    },
  };

  return (
    <>
      {edit.kind === 'select' ? (
        <select {...shared} onChange={(event) => (busy ? undefined : setValue(event.target.value))}>
          {(edit.options ?? []).map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          {...shared}
          type={edit.kind === 'date' ? 'date' : 'text'}
          inputMode={edit.kind === 'number' ? 'decimal' : undefined}
          autoComplete="off"
          readOnly={busy}
          onChange={(event) => setValue(event.target.value)}
        />
      )}
      {error !== null ? (
        <p ref={note} id={errorId} role="alert" className="rds-data-grid__problem">
          {error}
        </p>
      ) : null}
    </>
  );
}

interface RowViewProps<Row> {
  row: Row;
  id: string;
  index: number;
  columns: DataGridColumn<Row>[];
  offsets: number[];
  frozen: number;
  activeKey: string | null;
  editing: Editing | null;
  tone: DataGridRowTone | undefined;
  editable: boolean;
  failed: string;
  unfinished: string;
  save: EditorProps<Row>['save'];
  onClose: (move: Move) => void;
}

const mayEdit = <Row,>(column: DataGridColumn<Row>, row: Row) => Boolean(column.edit) && (column.edit?.can?.(row) ?? true);

function RowViewInner<Row>({ row, id, index, columns, offsets, frozen, activeKey, editing, tone, editable, failed, unfinished, save, onClose }: RowViewProps<Row>) {
  return (
    <div
      role="row"
      aria-rowindex={index + 2}
      className={cx('rds-data-grid__row', tone && `rds-data-grid__row--${tone}`)}
      style={{ insetBlockStart: `${index * ROW_REM}rem` }}
    >
      {columns.map((column, at) => {
        const open = editing?.key === column.key;
        return (
          <div
            key={column.key}
            role="gridcell"
            aria-colindex={at + 1}
            aria-readonly={editable && !mayEdit(column, row) ? true : undefined}
            tabIndex={!open && activeKey === column.key ? 0 : -1}
            data-row={id}
            data-key={column.key}
            title={open ? undefined : column.title?.(row)}
            className={cx(
              'rds-data-grid__cell',
              column.numeric && 'rds-data-grid__cell--numeric',
              at < frozen && 'rds-data-grid__cell--frozen',
              at === frozen - 1 && 'rds-data-grid__cell--edge',
              open && 'rds-data-grid__cell--open',
            )}
            style={{ inlineSize: `${column.width}rem`, insetInlineStart: at < frozen ? `${offsets[at]}rem` : undefined }}
          >
            {open ? (
              <Editor row={row} column={column} typed={editing.typed} failed={failed} unfinished={unfinished} save={save} onClose={onClose} />
            ) : (
              <span className="rds-data-grid__text">{column.cell(row)}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
const RowView = memo(RowViewInner) as typeof RowViewInner;

/**
 * A table like a sheet: many columns and rows, header, first columns and total row stay in place, cells are changed in
 * place. Only the visible rows are drawn. Search, filters, count, columns and download belong to the Toolbar above it.
 */
export function DataGrid<Row>(props: DataGridProps<Row>) {
  const phone = useIsPhone();
  return phone ? <PhoneRows {...props} /> : <Grid {...props} />;
}

function PhoneRows<Row>({ label, rows, rowId, columns, total, empty, phoneRow, labels }: DataGridProps<Row>) {
  const [shown, setShown] = useState(PHONE_STEP);
  const totals = total ? columns.filter((column) => total[column.key] !== undefined && total[column.key] !== null) : [];
  if (rows.length === 0) return <>{empty}</>;
  return (
    <div className="rds-data-grid-list">
      <List label={label}>
        {rows.slice(0, shown).map((row) => (
          <ListRow key={rowId(row)} truncate {...phoneRow(row)} />
        ))}
      </List>
      {rows.length > shown ? (
        <Button kind="ghost" size="lg" onClick={() => setShown((count) => count + PHONE_STEP)}>
          {labels?.more ?? DEFAULT_LABELS.more}
        </Button>
      ) : null}
      {totals.length > 0 ? (
        <dl className="rds-data-grid-list__total">
          {totals.map((column) => (
            <div key={column.key}>
              <dt>{column.header}</dt>
              <dd>{total?.[column.key]}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </div>
  );
}

function Grid<Row>({ label, rows, rowId, columns, frozen = 1, sort, onSort, total, onEdit, onOpen, rowTone, empty, labels }: DataGridProps<Row>) {
  const box = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ first: 0, count: FIRST_ROWS });
  const [top, setTop] = useState<number | null>(null);
  const [active, setActive] = useState<Place | null>(null);
  const [opened, setEditing] = useState<Editing | null>(null);
  // A place that takes the focus after the next drawing.
  const wanted = useRef<Place | null>(null);

  const indexOf = useMemo(() => new Map(rows.map((row, at) => [rowId(row), at])), [rows, rowId]);
  const offsets = useMemo(() => {
    let sum = 0;
    return columns.map((column) => (sum += column.width) - column.width);
  }, [columns]);
  const width = columns.reduce((sum, column) => sum + column.width, 0);
  const hasTotal = Boolean(total) && rows.length > 0;
  // No open field any more when its row or column is gone, so the other cells can be changed.
  const editing = opened && opened.id !== null && indexOf.has(opened.id) && columns.some((column) => column.key === opened.key) ? opened : null;

  // The active place, or the first cell when its row or column is gone.
  const activeAlive = active && columns.some((column) => column.key === active.key) && (active.id === null || indexOf.has(active.id));
  const place: Place = activeAlive ? active : { id: rows.length > 0 ? rowId(rows[0]) : null, key: columns[0]?.key ?? '' };

  const measure = useCallback(() => {
    const node = box.current;
    if (!node) return;
    const row = ROW_REM * remPx();
    const first = Math.max(0, Math.floor(node.scrollTop / row / STEP) * STEP);
    const count = node.clientHeight > 0 ? Math.ceil(node.clientHeight / row) + STEP : FIRST_ROWS;
    setView((old) => (old.first === first && old.count === count ? old : { first, count }));
  }, []);

  // The table ends at the bottom edge of the window, wherever it starts on the page.
  useLayoutEffect(() => {
    const node = box.current;
    if (!node) return undefined;
    const place = () => {
      let scrolled = 0;
      for (let up = node.parentElement; up; up = up.parentElement) scrolled += up.scrollTop;
      setTop(Math.max(0, Math.round(node.getBoundingClientRect().top + scrolled)));
      measure();
    };
    place();
    window.addEventListener('resize', place);
    const watch = typeof ResizeObserver === 'function' ? new ResizeObserver(place) : null;
    watch?.observe(node);
    // What stands above it (chips, a banner) changes its start without a change of the window.
    if (node.parentElement) watch?.observe(node.parentElement);
    return () => {
      window.removeEventListener('resize', place);
      watch?.disconnect();
    };
  }, [measure]);

  // Fewer rows (a filter): the browser moves the scroll position without an event in some cases.
  useLayoutEffect(measure, [rows.length, measure]);

  const scrollTo = (to: Place) => {
    const node = box.current;
    if (!node || node.clientHeight === 0) return;
    const rem = remPx();
    const row = ROW_REM * rem;
    const index = to.id === null ? undefined : indexOf.get(to.id);
    if (index !== undefined) {
      const room = node.clientHeight - row * (hasTotal ? 2 : 1);
      if (index * row < node.scrollTop) node.scrollTop = index * row;
      else if ((index + 1) * row > node.scrollTop + room) node.scrollTop = (index + 1) * row - room;
    }
    const at = columns.findIndex((column) => column.key === to.key);
    if (at >= frozen) {
      const start = offsets[at] * rem;
      const fixed = (offsets[frozen] ?? 0) * rem;
      const end = start + columns[at].width * rem;
      if (start < node.scrollLeft + fixed) node.scrollLeft = start - fixed;
      else if (end > node.scrollLeft + node.clientWidth) node.scrollLeft = Math.min(end - node.clientWidth, start - fixed);
    }
  };

  const goTo = (to: Place) => {
    wanted.current = to;
    scrollTo(to);
    setActive({ ...to });
  };

  useLayoutEffect(() => {
    const node = box.current;
    if (!node) return;
    // Links in cells are reached with Enter on the cell, so Tab leaves the table at once.
    node.querySelectorAll<HTMLElement>('.rds-data-grid__text :is(a, button)').forEach((item) => {
      item.tabIndex = -1;
    });
    const to = wanted.current;
    if (!to || editing) return;
    wanted.current = null;
    find(node, to)?.focus({ preventScroll: true });
  });

  const step = (from: Place, rowsBy: number, columnsBy: number): Place => {
    const at = from.id === null ? -1 : (indexOf.get(from.id) ?? 0);
    const column = columns.findIndex((item) => item.key === from.key);
    const row = Math.min(rows.length - 1, Math.max(-1, at + rowsBy));
    const next = Math.min(columns.length - 1, Math.max(0, column + columnsBy));
    return { id: row < 0 ? null : rowId(rows[row]), key: columns[next].key };
  };

  const close = (move: Move) => {
    const from = opened;
    setEditing(null);
    if (!from || move === null) return;
    if (from.id !== null && !indexOf.has(from.id)) {
      // The row left the table with this change: go to the one that took its place.
      const next = rows[Math.min(from.at, rows.length - 1)];
      if (next && columns.some((column) => column.key === from.key)) goTo({ id: rowId(next), key: from.key });
      return;
    }
    goTo(move === 'down' ? step(from, 1, 0) : move === 'right' ? step(from, 0, 1) : move === 'left' ? step(from, 0, -1) : { id: from.id, key: from.key });
  };

  // Enter or double click: change the cell, else follow its link, else open the row.
  const enter = (at: Place, typed?: string): boolean => {
    const row = at.id === null ? undefined : rows[indexOf.get(at.id) ?? -1];
    const column = columns.find((item) => item.key === at.key);
    if (!row || !column || editing) return false;
    if (onEdit && mayEdit(column, row)) {
      setActive({ id: at.id, key: at.key });
      setEditing({ id: at.id, key: at.key, at: indexOf.get(at.id ?? '') ?? 0, typed: column.edit?.kind === 'text' || column.edit?.kind === 'number' ? typed : undefined });
      return true;
    }
    if (typed !== undefined) return false;
    const link = box.current ? find(box.current, at)?.querySelector<HTMLElement>('a, button') : null;
    if (link) link.click();
    else onOpen?.(row);
    return true;
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.nativeEvent.isComposing) return;
    const far = event.ctrlKey || event.metaKey;
    const page = Math.max(1, view.count - STEP - 2);
    const last = { id: rows.length > 0 ? rowId(rows[rows.length - 1]) : null, key: place.key };
    const moves: Record<string, () => Place> = {
      ArrowDown: () => (far ? last : step(place, 1, 0)),
      ArrowUp: () => step(place, far ? -rows.length : -1, 0),
      ArrowLeft: () => step(place, 0, far ? -columns.length : -1),
      ArrowRight: () => step(place, 0, far ? columns.length : 1),
      PageDown: () => step(place, page, 0),
      PageUp: () => step(place, -page, 0),
      Home: () => step(place, far ? -rows.length : 0, -columns.length),
      End: () => step(far ? last : place, 0, columns.length),
    };
    const move = Object.hasOwn(moves, event.key) ? moves[event.key] : undefined;
    if (move) {
      event.preventDefault();
      goTo(move());
      return;
    }
    // The header is a button: Enter and Space sort there.
    if (place.id === null) return;
    if (event.key === 'Enter' || event.key === 'F2') {
      if (enter(place)) event.preventDefault();
    } else if (event.key.length === 1 && event.key !== ' ' && !far) {
      if (enter(place, event.key)) event.preventDefault();
    }
  };

  const placeOf = (target: EventTarget): Place | null => {
    const cell = (target as Element).closest<HTMLElement>('[data-key]');
    return cell ? { id: cell.dataset.row ?? null, key: cell.dataset.key ?? '' } : null;
  };
  const onFocus = (event: FocusEvent) => {
    const at = placeOf(event.target);
    if (at && (at.id !== place.id || at.key !== place.key || !active)) setActive(at);
  };
  const onDoubleClick = (event: MouseEvent) => {
    if ((event.target as Element).closest('a, button, input, select')) return;
    const at = placeOf(event.target);
    if (at && at.id !== null) enter(at);
  };

  // The visible rows, and always the active one and the one being changed: their field or focus must not vanish.
  const drawn: number[] = [];
  const from = Math.max(0, view.first - OVERSCAN);
  const to = Math.min(rows.length, view.first + view.count + OVERSCAN);
  for (let at = from; at < to; at += 1) drawn.push(at);
  for (const id of new Set([place.id, editing?.id])) {
    const at = id === null || id === undefined ? undefined : indexOf.get(id);
    if (at !== undefined && at < from) drawn.unshift(at);
    if (at !== undefined && at >= to) drawn.push(at);
  }

  // The rows get the same functions on every drawing, so scrolling draws only the new rows.
  const now = useRef({ onEdit, close });
  now.current = { onEdit, close };
  const save = useCallback<EditorProps<Row>['save']>((row, key, value) => now.current.onEdit?.(row, key, value) ?? null, []);
  const onClose = useCallback((move: Move) => now.current.close(move), []);

  return (
    <div
      ref={box}
      role="grid"
      aria-label={label}
      aria-rowcount={rows.length + 1 + (hasTotal ? 1 : 0)}
      aria-colcount={columns.length}
      className="rds-data-grid"
      style={top === null ? undefined : ({ '--rds-grid-top': `${top}px` } as Record<string, string>)}
      onScroll={measure}
      onKeyDown={onKeyDown}
      onFocus={onFocus}
      onDoubleClick={onDoubleClick}
    >
      <div role="presentation" className="rds-data-grid__sheet" style={{ inlineSize: `${width}rem` }}>
        <div role="row" aria-rowindex={1} className="rds-data-grid__head">
          {columns.map((column, at) => {
            const dir = sort?.key === column.key ? sort.dir : null;
            const focusable = place.id === null && place.key === column.key ? 0 : -1;
            const canSort = Boolean(column.sortable && onSort);
            return (
              <div
                key={column.key}
                role="columnheader"
                aria-colindex={at + 1}
                aria-sort={dir ? (dir === 'asc' ? 'ascending' : 'descending') : canSort ? 'none' : undefined}
                data-key={column.key}
                tabIndex={canSort ? undefined : focusable}
                title={column.header}
                className={cx(
                  'rds-data-grid__cell',
                  'rds-data-grid__cell--head',
                  column.numeric && 'rds-data-grid__cell--numeric',
                  at < frozen && 'rds-data-grid__cell--frozen',
                  at === frozen - 1 && 'rds-data-grid__cell--edge',
                )}
                style={{ inlineSize: `${column.width}rem`, insetInlineStart: at < frozen ? `${offsets[at]}rem` : undefined }}
              >
                {canSort ? (
                  <button type="button" className="rds-data-grid__sort" tabIndex={focusable} onClick={() => onSort?.(column.key)}>
                    <span className="rds-data-grid__text">{column.header}</span>
                    {dir === 'asc' ? <ArrowUp size={ICON} aria-hidden="true" /> : null}
                    {dir === 'desc' ? <ArrowDown size={ICON} aria-hidden="true" /> : null}
                  </button>
                ) : (
                  <span className="rds-data-grid__text">{column.header}</span>
                )}
              </div>
            );
          })}
        </div>
        <div role="rowgroup" className="rds-data-grid__body" style={{ blockSize: `${rows.length * ROW_REM}rem` }}>
          {drawn.map((at) => {
            const row = rows[at];
            const id = rowId(row);
            return (
              <RowView
                key={id}
                row={row}
                id={id}
                index={at}
                columns={columns}
                offsets={offsets}
                frozen={frozen}
                activeKey={place.id === id ? place.key : null}
                editing={editing?.id === id ? editing : null}
                tone={rowTone?.(row)}
                editable={Boolean(onEdit)}
                failed={labels?.saveFailed ?? DEFAULT_LABELS.saveFailed}
                unfinished={labels?.dateUnfinished ?? DEFAULT_LABELS.dateUnfinished}
                save={save}
                onClose={onClose}
              />
            );
          })}
        </div>
        {hasTotal ? (
          <div role="row" aria-rowindex={rows.length + 2} className="rds-data-grid__total">
            {columns.map((column, at) => (
              <div
                key={column.key}
                role="gridcell"
                aria-colindex={at + 1}
                className={cx(
                  'rds-data-grid__cell',
                  column.numeric && 'rds-data-grid__cell--numeric',
                  at < frozen && 'rds-data-grid__cell--frozen',
                  at === frozen - 1 && 'rds-data-grid__cell--edge',
                )}
                style={{ inlineSize: `${column.width}rem`, insetInlineStart: at < frozen ? `${offsets[at]}rem` : undefined }}
              >
                <span className="rds-data-grid__text">{total?.[column.key]}</span>
              </div>
            ))}
          </div>
        ) : null}
      </div>
      {rows.length === 0 ? <div className="rds-data-grid__empty">{empty}</div> : null}
    </div>
  );
}

function find(node: HTMLElement, place: Place): HTMLElement | null {
  for (const cell of node.querySelectorAll<HTMLElement>('[data-key]')) {
    if (cell.dataset.key === place.key && (cell.dataset.row ?? null) === place.id) {
      return place.id === null ? (cell.querySelector<HTMLElement>('button') ?? cell) : cell;
    }
  }
  return null;
}
