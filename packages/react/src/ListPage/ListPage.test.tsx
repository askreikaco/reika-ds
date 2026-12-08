import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ListPage } from './ListPage.js';

describe('ListPage', () => {
  it('ready state renders children and the count in the header meta', () => {
    render(
      <ListPage title="Example staff" count={8}>
        <p>Example row list</p>
      </ListPage>,
    );
    expect(screen.getByRole('heading', { name: 'Example staff' })).toBeInTheDocument();
    expect(screen.getByText('8 items')).toBeInTheDocument();
    expect(screen.getByText('Example row list')).toBeInTheDocument();
  });

  it('countLabel formats the count in the header meta', () => {
    render(<ListPage title="Example staff" count={8} countLabel={(n) => `${n} people`} />);
    expect(screen.getByText('8 people')).toBeInTheDocument();
  });

  it('loading state shows a status block and hides children', () => {
    render(
      <ListPage title="Example staff" state="loading">
        <p>Example row list</p>
      </ListPage>,
    );
    expect(document.querySelector('[data-kind="loading"]')).not.toBeNull();
    expect(screen.queryByText('Example row list')).toBeNull();
  });

  it('error state offers retry; empty state shows the empty title', () => {
    const onRetry = vi.fn();
    const { unmount } = render(<ListPage title="Example" state="error" onRetry={onRetry} />);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    unmount();
    render(<ListPage title="Example" state="empty" emptyTitle="Example empty" />);
    expect(screen.getByText('Example empty')).toBeInTheDocument();
  });

  it('fullBleedPhone adds the modifier class to the body', () => {
    const { container } = render(<ListPage title="Example" fullBleedPhone />);
    expect(container.querySelector('.rds-list-page__body--full-bleed-phone')).not.toBeNull();
  });
});
