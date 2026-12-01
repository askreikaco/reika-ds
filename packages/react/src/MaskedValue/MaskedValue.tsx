import { useState } from 'react';
import { View, ViewOff } from '@carbon/icons-react';

export interface MaskedValueProps {
  value: string;
  /** Characters left visible at the end. Default 3. */
  keep?: number;
  /** Adds a show and hide button. Without it the value is never rendered: the mask only. */
  canReveal?: boolean;
  labels?: { show?: string; hide?: string };
}

// "•••• 123". Reveal needs canReveal (the caller's permission check); the full value is in the DOM only then.
export function MaskedValue({ value, keep = 3, canReveal = false, labels }: MaskedValueProps) {
  const [shown, setShown] = useState(false);
  const L = { show: 'Show', hide: 'Hide', ...labels };
  const masked = value ? `••••${value.slice(-keep)}` : '—';
  if (!canReveal) {
    return (
      <span className="rds-masked">
        <span className="rds-masked__mask">{masked}</span>
      </span>
    );
  }
  return (
    <span className="rds-masked">
      {shown ? null : <span className="rds-masked__mask">{masked}</span>}
      {shown ? <span className="rds-masked__full">{value}</span> : null}
      <button
        type="button"
        className="rds-ibtn rds-masked__btn"
        aria-pressed={shown}
        aria-label={shown ? L.hide : L.show}
        title={shown ? L.hide : L.show}
        onClick={() => setShown((v) => !v)}
      >
        {shown ? <ViewOff size={20} aria-hidden="true" /> : <View size={20} aria-hidden="true" />}
      </button>
    </span>
  );
}
