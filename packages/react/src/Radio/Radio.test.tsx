import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Radio } from './Radio.js';
import { RadioGroup } from '../RadioGroup/RadioGroup.js';

describe('Radio and RadioGroup', () => {
  it('a group: legend names the set, the checked radio follows value, a click reports the value', () => {
    const onChange = vi.fn();
    render(
      <RadioGroup legend="Example plan" value="a" onChange={onChange}>
        <Radio value="a" label="Example A" helper="Example first" />
        <Radio value="b" label="Example B" />
      </RadioGroup>,
    );
    expect(screen.getByRole('group', { name: 'Example plan' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Example A' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Example A' })).toHaveAccessibleDescription('Example first');
    fireEvent.click(screen.getByRole('radio', { name: 'Example B' }));
    expect(onChange).toHaveBeenCalledWith('b');
  });

  it('a radio outside a group uses its own checked and onChange', () => {
    const onChange = vi.fn();
    render(<Radio value="x" label="Example solo" checked={false} onChange={onChange} name="example-solo" />);
    fireEvent.click(screen.getByRole('radio', { name: 'Example solo' }));
    expect(onChange).toHaveBeenCalledWith('x');
  });
});
