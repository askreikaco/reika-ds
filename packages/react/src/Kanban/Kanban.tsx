import { useId, useState, type DragEvent, type ReactNode } from 'react';

export interface KanbanCard {
  id: string;
  title: ReactNode;
  /** Optional second line (amount, date, owner). */
  meta?: ReactNode;
}

export interface KanbanColumn {
  id: string;
  title: ReactNode;
  cards: KanbanCard[];
}

export interface KanbanLabels {
  /** Text of the per-card menu button. Default "Move to…". */
  moveTo?: string;
  /** Empty column text. */
  empty?: string;
  /** Count suffix read by screen readers, for example "cards". */
  cards?: string;
}

const DEFAULT_LABELS: Required<KanbanLabels> = { moveTo: 'Move to…', empty: 'No cards', cards: 'cards' };

export interface KanbanProps {
  columns: KanbanColumn[];
  /** Called when a card moves (menu or native drag and drop). */
  onMove?: (cardId: string, fromColumnId: string, toColumnId: string) => void;
  /** Replaces the default card body (title and meta). */
  renderCard?: (card: KanbanCard) => ReactNode;
  labels?: KanbanLabels;
  /** Accessible name of the board. */
  label?: string;
  className?: string;
}

// Columns side by side; on a phone they scroll sideways with snap. Moving is a keyboard-first menu per card;
// native drag and drop is only an extra when onMove is set. No drag library.
export function Kanban({ columns, onMove, renderCard, labels, label, className }: KanbanProps) {
  const L = { ...DEFAULT_LABELS, ...labels };
  const [dragging, setDragging] = useState<{ cardId: string; from: string } | null>(null);
  const [overCol, setOverCol] = useState<string | null>(null);

  const drop = (e: DragEvent, toId: string) => {
    e.preventDefault();
    setOverCol(null);
    if (dragging && dragging.from !== toId) onMove?.(dragging.cardId, dragging.from, toId);
    setDragging(null);
  };

  return (
    <div className={['rds-kanban', className ?? ''].filter(Boolean).join(' ')} role="region" aria-label={label}>
      {columns.map((col) => (
        <section
          className={['rds-kanban__col', overCol === col.id ? 'rds-kanban__col--over' : ''].filter(Boolean).join(' ')}
          key={col.id}
          aria-labelledby={`${col.id}-title`}
          onDragOver={onMove ? (e) => {
            e.preventDefault();
            setOverCol(col.id);
          } : undefined}
          onDragLeave={onMove ? () => setOverCol(null) : undefined}
          onDrop={onMove ? (e) => drop(e, col.id) : undefined}
        >
          <header className="rds-kanban__head">
            <h3 className="rds-kanban__title" id={`${col.id}-title`}>
              {col.title}
            </h3>
            <span className="rds-kanban__count">
              {col.cards.length}
              <span className="rds-vh"> {L.cards}</span>
            </span>
          </header>
          <ul className="rds-kanban__cards">
            {col.cards.length === 0 ? <li className="rds-kanban__empty">{L.empty}</li> : null}
            {col.cards.map((card) => (
              <KanbanCardItem
                key={card.id}
                card={card}
                column={col}
                columns={columns}
                labels={L}
                renderCard={renderCard}
                onMove={onMove}
                onDragStart={(cardId) => setDragging({ cardId, from: col.id })}
                onDragEnd={() => {
                  setDragging(null);
                  setOverCol(null);
                }}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

interface ItemProps {
  card: KanbanCard;
  column: KanbanColumn;
  columns: KanbanColumn[];
  labels: Required<KanbanLabels>;
  renderCard?: (card: KanbanCard) => ReactNode;
  onMove?: (cardId: string, fromColumnId: string, toColumnId: string) => void;
  onDragStart: (cardId: string) => void;
  onDragEnd: () => void;
}

function KanbanCardItem({ card, column, columns, labels, renderCard, onMove, onDragStart, onDragEnd }: ItemProps) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const others = columns.filter((c) => c.id !== column.id);
  return (
    <li
      className="rds-kanban__card"
      draggable={onMove ? true : undefined}
      onDragStart={onMove ? (e) => {
        e.dataTransfer.setData('text/plain', card.id);
        e.dataTransfer.effectAllowed = 'move';
        onDragStart(card.id);
      } : undefined}
      onDragEnd={onMove ? onDragEnd : undefined}
    >
      <div className="rds-kanban__card-body">
        {renderCard ? renderCard(card) : (
          <>
            <span className="rds-kanban__card-title">{card.title}</span>
            {card.meta ? <span className="rds-kanban__card-meta">{card.meta}</span> : null}
          </>
        )}
      </div>
      {others.length > 0 && onMove ? (
        <div className="rds-kanban__move">
          <button
            type="button"
            className="rds-kanban__move-btn"
            aria-expanded={open}
            aria-controls={menuId}
            onClick={() => setOpen((o) => !o)}
          >
            {labels.moveTo}
            <span className="rds-vh"> {typeof card.title === 'string' ? card.title : ''}</span>
          </button>
          {open ? (
            <ul className="rds-kanban__move-list" id={menuId}>
              {others.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    className="rds-kanban__move-item"
                    onClick={() => {
                      setOpen(false);
                      onMove(card.id, column.id, c.id);
                    }}
                  >
                    {c.title}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}
