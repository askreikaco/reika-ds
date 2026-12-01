import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';

export interface ImageViewerItem {
  src: string;
  alt: string;
  caption?: ReactNode;
}

export interface ImageViewerLabels {
  close?: string;
  previous?: string;
  next?: string;
  /** Dialog name. */
  title?: string;
  /** Counter template: {current} and {total} are replaced. */
  counter?: string;
}

const DEFAULT_LABELS: Required<ImageViewerLabels> = {
  close: 'Close',
  previous: 'Previous image',
  next: 'Next image',
  title: 'Image gallery',
  counter: '{current} / {total}',
};

export interface ImageViewerProps {
  images: ImageViewerItem[];
  /** Controlled: the dialog is shown while true. */
  open: boolean;
  /** Controlled: index of the image shown. */
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  labels?: ImageViewerLabels;
}

const FOCUSABLE = 'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

// Full-screen gallery dialog: prev/next (buttons, ← and →), counter, caption, Esc closes, focus is trapped
// inside while open and returns to the opener on close.
export function ImageViewer({ images, open, index, onIndexChange, onClose, labels }: ImageViewerProps) {
  const L = { ...DEFAULT_LABELS, ...labels };
  const root = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const opener = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus();
    return () => opener?.focus?.();
  }, [open]);

  if (!open || images.length === 0) return null;

  const total = images.length;
  const i = Math.min(Math.max(0, index), total - 1);
  const item = images[i];
  const go = (n: number) => onIndexChange(Math.min(total - 1, Math.max(0, n)));

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(i - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(i + 1);
    } else if (e.key === 'Tab' && root.current) {
      // Focus trap: wrap Tab / Shift+Tab inside the dialog.
      const items = Array.from(root.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !root.current.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !root.current.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  return (
    <div className="rds-viewer" role="dialog" aria-modal="true" aria-label={L.title} ref={root} onKeyDown={onKeyDown}>
      <div className="rds-viewer__bar">
        <span className="rds-viewer__counter" aria-live="polite">
          {L.counter.replace('{current}', String(i + 1)).replace('{total}', String(total))}
        </span>
        <button type="button" className="rds-viewer__btn" ref={closeBtn} aria-label={L.close} onClick={onClose}>
          <span aria-hidden="true">×</span>
        </button>
      </div>
      <div className="rds-viewer__stage">
        <button type="button" className="rds-viewer__btn rds-viewer__btn--prev" aria-label={L.previous} onClick={() => go(i - 1)} disabled={i === 0}>
          <span aria-hidden="true">‹</span>
        </button>
        <figure className="rds-viewer__figure">
          <img className="rds-viewer__img" src={item.src} alt={item.alt} />
          {item.caption ? <figcaption className="rds-viewer__caption">{item.caption}</figcaption> : null}
        </figure>
        <button type="button" className="rds-viewer__btn rds-viewer__btn--next" aria-label={L.next} onClick={() => go(i + 1)} disabled={i === total - 1}>
          <span aria-hidden="true">›</span>
        </button>
      </div>
    </div>
  );
}

export interface ImageThumbGridProps {
  images: ImageViewerItem[];
  onSelect: (index: number) => void;
  /** Accessible name of the grid. */
  label?: string;
  /** Accessible name pattern for each thumbnail button: {alt} is replaced. */
  openLabel?: string;
}

// Grid of square thumbnails (object-fit cover); each button opens the viewer at that image.
export function ImageThumbGrid({ images, onSelect, label, openLabel = 'Open image: {alt}' }: ImageThumbGridProps) {
  return (
    <ul className="rds-thumb-grid" aria-label={label}>
      {images.map((img, n) => (
        <li key={`${img.src}-${n}`}>
          <button type="button" className="rds-thumb-grid__btn" onClick={() => onSelect(n)} aria-label={openLabel.replace('{alt}', img.alt)}>
            <img className="rds-thumb-grid__img" src={img.src} alt="" loading="lazy" decoding="async" />
          </button>
        </li>
      ))}
    </ul>
  );
}
