import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { InlineEditGroup, InlineEditSection } from './InlineEditSection.js';

function Two({ onSave = () => {}, onCancel }: { onSave?: () => void; onCancel?: () => void }) {
  return (
    <InlineEditGroup>
      <InlineEditSection id="one" title="Example one" view={<p>Example view one</p>} onSave={onSave} onCancel={onCancel}>
        <input aria-label="Example field one" />
      </InlineEditSection>
      <InlineEditSection id="two" title="Example two" view={<p>Example view two</p>} onSave={() => {}}>
        <input aria-label="Example field two" />
      </InlineEditSection>
    </InlineEditGroup>
  );
}

describe('InlineEditSection', () => {
  it('view mode shows the content and a pencil; edit mode shows the fields with Cancel and Save', () => {
    render(<Two />);
    expect(screen.getByText('Example view one')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Edit' })[0]);
    expect(screen.getByLabelText('Example field one')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('only one section is open: the other pencil is disabled while one is editing', () => {
    render(<Two />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Edit' })[0]);
    expect(screen.queryByLabelText('Example field two')).toBeNull();
    // Section two is in view mode, so its pencil is the only Edit button left: disabled.
    expect(screen.getByRole('button', { name: 'Edit' })).toBeDisabled();
  });

  it('Cancel runs onCancel and returns to view mode', () => {
    const onCancel = vi.fn();
    render(<Two onCancel={onCancel} />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Edit' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Example view one')).toBeInTheDocument();
  });

  it('Save runs onSave and closes after it resolves', async () => {
    const onSave = vi.fn();
    render(<Two onSave={onSave} />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Edit' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSave).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.getByText('Example view one')).toBeInTheDocument());
  });
});
