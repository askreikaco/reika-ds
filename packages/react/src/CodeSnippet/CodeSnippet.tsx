import { useState } from 'react';
import { Button } from '@carbon/react';
import { Copy, Checkmark } from '@carbon/icons-react';

export interface CodeSnippetLabels {
  copy?: string;
  copied?: string;
  /** Accessible name of the code block. */
  label?: string;
}

const DEFAULT_LABELS: Required<CodeSnippetLabels> = { copy: 'Copy code', copied: 'Copied', label: 'Code' };

export interface CodeSnippetProps {
  code: string;
  /** Accessible name of the block, for example "Example command". */
  label?: string;
  labels?: CodeSnippetLabels;
}

// Monospace block with a copy button. The text stays selectable without the button (no JS needed to read it).
export function CodeSnippet({ code, label, labels }: CodeSnippetProps) {
  const L = { ...DEFAULT_LABELS, ...labels };
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="rds-code">
      <pre className="rds-code__pre" tabIndex={0} aria-label={label ?? L.label}>
        <code>{code}</code>
      </pre>
      <Button kind="ghost" size="sm" className="rds-code__copy" renderIcon={copied ? Checkmark : Copy} onClick={copy}>
        {copied ? L.copied : L.copy}
      </Button>
      <span className="rds-vh" role="status" aria-live="polite">{copied ? L.copied : ''}</span>
    </div>
  );
}
