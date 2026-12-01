import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { ImageThumbGrid, ImageViewer, type ImageViewerItem } from './ImageViewer.js';

const images: ImageViewerItem[] = [
  { src: 'https://example.invalid/a.jpg', alt: 'Example one', caption: 'Example caption one' },
  { src: 'https://example.invalid/b.jpg', alt: 'Example two' },
  { src: 'https://example.invalid/c.jpg', alt: 'Example three' },
];

function Harness({ onClose = () => {} }: { onClose?: () => void }) {
  const [index, setIndex] = useState(0);
  return (
    <>
      <button type="button">Example opener</button>
      <ImageViewer images={images} open index={index} onIndexChange={setIndex} onClose={onClose} />
    </>
  );
}

describe('ImageViewer', () => {
  it('renders nothing when closed', () => {
    const { container } = render(<ImageViewer images={images} open={false} index={0} onIndexChange={() => {}} onClose={() => {}} />);
    expect(container.innerHTML).toBe('');
  });

  it('shows counter, caption and moves with prev/next buttons (disabled at the ends)', () => {
    render(<Harness />);
    expect(screen.getByRole('dialog', { name: 'Image gallery' })).toBeInTheDocument();
    expect(screen.getByText('1 / 3')).toBeInTheDocument();
    expect(screen.getByText('Example caption one')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous image' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Next image' }));
    expect(screen.getByText('2 / 3')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Example two' })).toBeInTheDocument();
  });

  it('arrow keys move, Escape closes', () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    const dialog = screen.getByRole('dialog');
    fireEvent.keyDown(dialog, { key: 'ArrowRight' });
    fireEvent.keyDown(dialog, { key: 'ArrowRight' });
    expect(screen.getByText('3 / 3')).toBeInTheDocument();
    fireEvent.keyDown(dialog, { key: 'ArrowRight' });
    expect(screen.getByText('3 / 3')).toBeInTheDocument();
    fireEvent.keyDown(dialog, { key: 'ArrowLeft' });
    expect(screen.getByText('2 / 3')).toBeInTheDocument();
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('focus moves into the dialog on open and wraps with Tab (focus trap)', () => {
    render(<Harness />);
    const close = screen.getByRole('button', { name: 'Close' });
    expect(document.activeElement).toBe(close);
    const next = screen.getByRole('button', { name: 'Next image' });
    next.focus();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Tab' });
    expect(document.activeElement).toBe(close);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(next);
  });

  it('thumbnail grid opens the viewer at the chosen image', () => {
    const onSelect = vi.fn();
    render(<ImageThumbGrid images={images} onSelect={onSelect} label="Example gallery" />);
    expect(screen.getByRole('list', { name: 'Example gallery' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Open image: Example three' }));
    expect(onSelect).toHaveBeenCalledWith(2);
  });
});
