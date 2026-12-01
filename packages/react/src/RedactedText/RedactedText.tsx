import type { ReactNode } from 'react';

export interface RedactedTextProps {
  /** Accessible name and visible text. Default: "Hidden for privacy". Pass a translation for other languages. */
  label?: string;
  /** Full-width striped bar instead of an inline placeholder. */
  block?: boolean;
  className?: string;
  children?: ReactNode;
}

// Placeholder for a value the viewer may not see. The real value is never rendered, so nothing leaks to the DOM.
export function RedactedText({ label = 'Hidden for privacy', block = false, className }: RedactedTextProps) {
  const classes = ['rds-redacted', block ? 'rds-redacted--block' : '', className ?? ''].filter(Boolean).join(' ');
  return (
    <span className={classes} role="img" aria-label={label}>
      <span className="rds-redacted__text" aria-hidden="true">
        {label}
      </span>
    </span>
  );
}
