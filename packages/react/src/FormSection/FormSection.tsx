import { useId, useState, type ReactNode } from 'react';
import { ChevronDown } from '@carbon/icons-react';

export interface FormSectionProps {
  title: ReactNode;
  /** One line shown under the title while the section is closed (what is set). */
  summary?: ReactNode;
  /** Starting state when uncontrolled. Default closed. */
  defaultOpen?: boolean;
  /** Controlled open state. Pair with onOpenChange. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}

// A collapsible block of a form. The header is a 48px button with aria-expanded; the body is hidden while closed.
export function FormSection({ title, summary, defaultOpen = false, open, onOpenChange, children }: FormSectionProps) {
  const id = useId();
  const [inner, setInner] = useState(defaultOpen);
  const isOpen = open ?? inner;
  const buttonId = `${id}-button`;
  const bodyId = `${id}-body`;

  return (
    <section className="rds-form-section">
      <h3 className="rds-form-section__heading">
        <button
          id={buttonId}
          type="button"
          className="rds-form-section__toggle"
          aria-expanded={isOpen}
          aria-controls={bodyId}
          onClick={() => {
            const next = !isOpen;
            if (open === undefined) setInner(next);
            onOpenChange?.(next);
          }}
        >
          <span className="rds-form-section__title">{title}</span>
          <ChevronDown size={20} aria-hidden="true" className="rds-form-section__chevron" />
        </button>
      </h3>
      {!isOpen && summary ? <p className="rds-form-section__summary">{summary}</p> : null}
      <div id={bodyId} role="region" aria-labelledby={buttonId} className="rds-form-section__body" hidden={!isOpen}>
        {children}
      </div>
    </section>
  );
}
