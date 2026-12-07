import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { Tabs } from './Tabs.js';

function Harness({ onPick }: { onPick: (id: string) => void }) {
  const [value, setValue] = useState('a');
  return (
    <Tabs
      label="Example tabs"
      value={value}
      items={[
        { id: 'a', label: 'Example A', content: 'Panel A' },
        { id: 'b', label: 'Example B', content: 'Panel B' },
        { id: 'c', label: 'Example C', content: 'Panel C', disabled: true },
      ]}
      onChange={(id) => {
        setValue(id);
        onPick(id);
      }}
    />
  );
}

describe('Tabs keyboard', () => {
  it('ArrowRight selects and focuses the next enabled tab, wrapping past the last', () => {
    const onPick = vi.fn();
    render(<Harness onPick={onPick} />);
    const a = screen.getByRole('tab', { name: 'Example A' });
    a.focus();
    fireEvent.keyDown(a, { key: 'ArrowRight' });
    expect(onPick).toHaveBeenLastCalledWith('b');
    expect(screen.getByRole('tab', { name: 'Example B' })).toHaveAttribute('aria-selected', 'true');
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Example B' }));
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Example B' }), { key: 'ArrowRight' });
    expect(onPick).toHaveBeenLastCalledWith('a');
  });

  it('Home and End move to the first and last enabled tab; hidden panels stay hidden', () => {
    const onPick = vi.fn();
    render(<Harness onPick={onPick} />);
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Example A' }), { key: 'End' });
    expect(onPick).toHaveBeenLastCalledWith('b');
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Example B' }), { key: 'Home' });
    expect(onPick).toHaveBeenLastCalledWith('a');
    const panels = screen.getAllByRole('tabpanel', { hidden: true });
    expect(panels.filter((p) => !p.hidden).map((p) => p.textContent)).toEqual(['Panel A']);
  });
});
