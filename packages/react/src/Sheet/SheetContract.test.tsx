import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Sheet } from './Sheet.js';
import { setViewport } from '../../test/viewport.js';

const base = { open: true, title: 'Example sheet', onClose: () => {} };

describe('Sheet submit contract', () => {
  afterEach(() => vi.restoreAllMocks());

  it('onSubmit returning false keeps the sheet open (onClose not called)', async () => {
    setViewport('desktop');
    const onClose = vi.fn();
    render(<Sheet {...base} onClose={onClose} primary={{ label: 'Example save', onClick: () => {}, onSubmit: () => false }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Example save' }));
    await act(async () => {});
    expect(onClose).not.toHaveBeenCalled();
  });

  it('onSubmit throwing keeps the sheet open and shows the message in the error slot', async () => {
    setViewport('desktop');
    const onClose = vi.fn();
    render(
      <Sheet
        {...base}
        onClose={onClose}
        primary={{
          label: 'Example save',
          onClick: () => {},
          onSubmit: () => {
            throw new Error('Example failure');
          },
        }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Example save' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Example failure'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('onSubmit resolving to nothing closes through onClose', async () => {
    setViewport('desktop');
    const onClose = vi.fn();
    render(<Sheet {...base} onClose={onClose} primary={{ label: 'Example save', onClick: () => {}, onSubmit: async () => undefined }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Example save' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it('halves footer and a custom footer slot render', () => {
    setViewport('desktop');
    const { container, rerender } = render(
      <Sheet {...base} halves primary={{ label: 'Example ok', onClick: () => {} }} secondary={{ label: 'Example back', onClick: () => {} }} />,
    );
    expect(container.querySelector('.rds-sheet__footer--halves')).not.toBeNull();
    rerender(<Sheet {...base} footer={<span>Example slot</span>} />);
    expect(screen.getByText('Example slot')).toBeInTheDocument();
  });
});
