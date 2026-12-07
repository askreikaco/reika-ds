import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { Kanban, type KanbanColumn } from './Kanban.js';

const columns: KanbanColumn[] = [
  { id: 'todo', title: 'Example to do', cards: [{ id: 'c1', title: 'Example card one', meta: 'Example meta' }] },
  { id: 'doing', title: 'Example doing', cards: [] },
  { id: 'done', title: 'Example done', cards: [{ id: 'c2', title: 'Example card two' }] },
];

describe('Kanban', () => {
  it('renders columns with header, count and cards', () => {
    render(<Kanban label="Example board" columns={columns} />);
    expect(screen.getByRole('region', { name: 'Example board' })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(3);
    expect(screen.getByText('Example meta')).toBeInTheDocument();
    expect(screen.getByText('No cards')).toBeInTheDocument();
  });

  it('without onMove there is no move menu and no drag', () => {
    const { container } = render(<Kanban columns={columns} />);
    expect(container.querySelector('.rds-kanban__move-btn')).toBeNull();
    expect(container.querySelector('[draggable]')).toBeNull();
  });

  it('move menu: keyboard-reachable button opens a list of other columns and moves the card', () => {
    const onMove = vi.fn();
    render(<Kanban columns={columns} onMove={onMove} />);
    const btn = screen.getAllByRole('button', { name: /Move to/ })[0];
    expect(btn).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(btn);
    expect(btn).toHaveAttribute('aria-expanded', 'true');
    const list = document.getElementById(btn.getAttribute('aria-controls') as string) as HTMLElement;
    expect(within(list).getAllByRole('button').map((b) => b.textContent)).toEqual(['Example doing', 'Example done']);
    fireEvent.click(within(list).getByRole('button', { name: 'Example doing' }));
    expect(onMove).toHaveBeenCalledWith('c1', 'todo', 'doing');
  });

  it('native drag and drop moves the card to the column it is dropped on', () => {
    const onMove = vi.fn();
    const { container } = render(<Kanban columns={columns} onMove={onMove} />);
    const card = container.querySelector('[draggable="true"]') as HTMLElement;
    const store: Record<string, string> = {};
    const dataTransfer = { setData: (k: string, v: string) => (store[k] = v), effectAllowed: '', getData: (k: string) => store[k] };
    fireEvent.dragStart(card, { dataTransfer });
    const cols = container.querySelectorAll('.rds-kanban__col');
    fireEvent.dragOver(cols[1], { dataTransfer });
    fireEvent.drop(cols[1], { dataTransfer });
    expect(onMove).toHaveBeenCalledWith('c1', 'todo', 'doing');
  });
});
