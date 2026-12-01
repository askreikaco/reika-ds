import { useEffect, useId, useState } from 'react';
import { Checkmark, Copy } from '@carbon/icons-react';

export interface CopyFieldLabels {
  copy?: string;
  copied?: string;
  failed?: string;
}

const DEFAULT_LABELS: Required<CopyFieldLabels> = { copy: 'Copy', copied: 'Copied', failed: 'Copy failed' };
const STATUS_MS = 2000;

export interface CopyFieldProps {
  label: string;
  /** The value to show and copy. Shown in monospace; read-only. */
  value: string;
  helper?: string;
  labels?: CopyFieldLabels;
}

// Read-only value (API key, link, code) with a 48px copy button. The result goes to a polite live region:
// "Copied" for two seconds, or the failure text when the clipboard is not available.
export function CopyField({ label, value, helper, labels }: CopyFieldProps) {
  const L = { ...DEFAULT_LABELS, ...labels };
  const id = useId();
  const helperId = `${id}-helper`;
  const [state, setState] = useState<'idle' | 'copied' | 'error'>('idle');

  useEffect(() => {
    if (state === 'idle') return undefined;
    const timer = setTimeout(() => setState('idle'), STATUS_MS);
    return () => clearTimeout(timer);
  }, [state]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setState('copied');
    } catch {
      setState('error');
    }
  };

  return (
    <div className="rds-copy-field">
      <label className="rds-copy-field__label" htmlFor={id}>
        {label}
      </label>
      <div className="rds-copy-field__row">
        <input
          id={id}
          className="rds-copy-field__value"
          type="text"
          readOnly
          value={value}
          aria-describedby={helper ? helperId : undefined}
          onFocus={(event) => event.currentTarget.select()}
        />
        <button type="button" className="rds-copy-field__button" onClick={copy}>
          {state === 'copied' ? <Checkmark size={20} aria-hidden="true" /> : <Copy size={20} aria-hidden="true" />}
          <span>{L.copy}</span>
        </button>
      </div>
      <p className="rds-copy-field__status" role="status" aria-live="polite" data-state={state === 'error' ? 'error' : undefined}>
        {state === 'copied' ? L.copied : state === 'error' ? L.failed : ''}
      </p>
      {helper ? (
        <p id={helperId} className="rds-copy-field__helper">
          {helper}
        </p>
      ) : null}
    </div>
  );
}
