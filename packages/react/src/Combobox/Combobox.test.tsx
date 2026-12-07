import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { Combobox, type ComboboxOption } from './Combobox.js';

const OPTIONS: ComboboxOption[] = [
  { id: 'a', label: 'Example Alpha' },
  { id: 'b', label: 'Example Beta' },
  { id: 'c', label: 'Example Gamma', disabled: true },
];

function Harness({ onChange = () => {}, loadOptions, onAddNew }: { onChange?: (o: ComboboxOption | null) => void; loadOptions?: (q: string) => Promise<ComboboxOption[]>; onAddNew?: (q: string) => void }) {
  const [value, setValue] = useState<ComboboxOption | null>(null);
  return (
    <Combobox
      label="Example pick"
      value={value}
      options={OPTIONS}
      loadOptions={loadOptions}
      onAddNew={onAddNew}
      onChange={(option) => {
        setValue(option);
        onChange(option);
      }}
    />
  );
}

describe('Combobox', () => {
  it('ARIA: combobox with listbox popup, expanded state and active descendant', () => {
    render(<Harness />);
    const input = screen.getByRole('combobox', { name: 'Example pick' });
    expect(input).toHaveAttribute('aria-expanded', 'false');
    fireEvent.focus(input);
    expect(input).toHaveAttribute('aria-expanded', 'true');
    const listbox = screen.getByRole('listbox');
    expect(input).toHaveAttribute('aria-controls', listbox.id);
    const options = within(listbox).getAllByRole('option');
    expect(options).toHaveLength(3);
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input).toHaveAttribute('aria-activedescendant', options[0].id);
    expect(options[0]).toHaveAttribute('data-active', 'true');
  });

  it('keyboard: arrows move (skipping disabled), Enter picks, Escape closes', () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    const input = screen.getByRole('combobox', { name: 'Example pick' });
    fireEvent.keyDown(input, { key: 'ArrowDown' }); // opens
    fireEvent.keyDown(input, { key: 'ArrowDown' }); // Alpha
    fireEvent.keyDown(input, { key: 'ArrowDown' }); // Beta
    fireEvent.keyDown(input, { key: 'ArrowDown' }); // Gamma is disabled, wraps to Alpha
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith(OPTIONS[0]);
    expect(input).toHaveValue('Example Alpha');
    expect(input).toHaveAttribute('aria-expanded', 'false');

    fireEvent.change(input, { target: { value: 'Beta' } });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(input).toHaveValue('Example Alpha');
  });

  it('filters the fixed options by the typed text', () => {
    render(<Harness />);
    const input = screen.getByRole('combobox', { name: 'Example pick' });
    fireEvent.change(input, { target: { value: 'gam' } });
    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveTextContent('Example Gamma');
  });

  it('async: loading status, then the answer; empty state when nothing matches', async () => {
    let resolve: (items: ComboboxOption[]) => void = () => {};
    const loadOptions = vi.fn(() => new Promise<ComboboxOption[]>((r) => (resolve = r)));
    render(<Harness loadOptions={loadOptions} />);
    fireEvent.change(screen.getByRole('combobox', { name: 'Example pick' }), { target: { value: 'ex' } });
    expect(loadOptions).toHaveBeenCalledWith('ex');
    expect(screen.getByRole('status')).toHaveTextContent('Loading');
    resolve([{ id: 'z', label: 'Example Zeta' }]);
    expect(await screen.findByRole('option', { name: 'Example Zeta' })).toBeInTheDocument();
  });

  it('async: empty state text when the search returns nothing', async () => {
    const loadOptions = vi.fn(async () => []);
    render(<Harness loadOptions={loadOptions} />);
    fireEvent.change(screen.getByRole('combobox', { name: 'Example pick' }), { target: { value: 'nothing' } });
    expect(await screen.findByText('No matches')).toBeInTheDocument();
  });

  it('add new: last option calls onAddNew with the typed text', async () => {
    const onAddNew = vi.fn();
    render(<Harness onAddNew={onAddNew} />);
    const input = screen.getByRole('combobox', { name: 'Example pick' });
    fireEvent.change(input, { target: { value: 'Example Delta' } });
    const options = screen.getAllByRole('option');
    const last = options[options.length - 1];
    expect(last).toHaveTextContent('Add new "Example Delta"');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    await waitFor(() => expect(onAddNew).toHaveBeenCalledWith('Example Delta'));
  });
});
