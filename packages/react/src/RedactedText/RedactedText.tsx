import type { ReactNode } from 'react';

export interface RedactedTextProps {
  /** Accessible name (and tooltip). Default: "Hidden for privacy". Long text is fine here; it is never shown. */
  label?: string;
  /** Short visible text, for example "Đã ẩn". Default: "Hidden for privacy". */
  placeholder?: string;
  /** Full-width striped bar instead of an inline placeholder. */
  block?: boolean;
  className?: string;
  children?: ReactNode;
}

// Placeholder for a value the viewer may not see. The real value is never rendered, so nothing leaks to the DOM.
export function RedactedText({ label = 'Hidden for privacy', placeholder = 'Hidden for privacy', block = false, className }: RedactedTextProps) {
  const classes = ['rds-redacted', block ? 'rds-redacted--block' : '', className ?? ''].filter(Boolean).join(' ');
  return (
    <span className={classes} role="img" aria-label={label} title={label}>
      <span className="rds-redacted__text" aria-hidden="true">
        {placeholder}
      </span>
    </span>
  );
}
