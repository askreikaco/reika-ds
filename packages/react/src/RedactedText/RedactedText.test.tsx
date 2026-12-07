import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { RedactedText } from './RedactedText.js';

describe('RedactedText', () => {
  it('shows the default placeholder with an accessible name', () => {
    render(<RedactedText />);
    const el = screen.getByRole('img', { name: 'Hidden for privacy' });
    expect(el).toHaveClass('rds-redacted');
    expect(el).not.toHaveClass('rds-redacted--block');
    expect(el).toHaveTextContent('Hidden for privacy');
  });

  it('block variant; the long label is only the accessible name, the visible text is the short placeholder', () => {
    const text = 'Đã ẩn vì lý do quyền riêng tư và bảo mật dữ liệu cá nhân';
    render(<RedactedText block label={text} placeholder="Đã ẩn" />);
    const el = screen.getByRole('img', { name: text });
    expect(el).toHaveClass('rds-redacted--block');
    expect(el).toHaveAttribute('title', text);
    expect(el).toHaveTextContent('Đã ẩn');
    expect(el).not.toHaveTextContent(text);
  });
});
