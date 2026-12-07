import { InlineLoading as CarbonInlineLoading } from '@carbon/react';

export interface InlineLoadingProps {
  /** Text beside the spinner, for example "Saving". */
  text: string;
  /** active: spinner. finished: check. error: cross. */
  status?: 'active' | 'finished' | 'error';
}

// Spinner and text for an action in progress. Announced politely (aria-live) when the text changes.
export function InlineLoading({ text, status = 'active' }: InlineLoadingProps) {
  return (
    <div className="rds-inline-loading" role="status" aria-live="polite">
      <CarbonInlineLoading status={status} description={text} />
    </div>
  );
}
