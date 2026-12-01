import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { FormSection } from './FormSection.js';

describe('FormSection', () => {
  it('closed by default: the header is aria-expanded false, the body is hidden and the summary shows', () => {
    render(
      <FormSection title="Example section" summary="Example summary line">
        <p>Example field</p>
      </FormSection>,
    );
    const toggle = screen.getByRole('button', { name: 'Example section' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('region', { hidden: true })).not.toBeVisible();
    expect(screen.getByText('Example summary line')).toBeInTheDocument();
  });

  it('opening shows the body and hides the summary', () => {
    render(
      <FormSection title="Example section" summary="Example summary line">
        <p>Example field</p>
      </FormSection>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Example section' }));
    expect(screen.getByRole('button', { name: 'Example section' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('region')).toBeVisible();
    expect(screen.queryByText('Example summary line')).toBeNull();
  });
});
