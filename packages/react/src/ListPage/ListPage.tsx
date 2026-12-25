import type { ReactNode } from 'react';
import { PageHeader } from '../PageHeader/PageHeader.js';
import { StateBlock } from '../StateBlock/StateBlock.js';
import { Toolbar, type ToolbarProps } from '../Toolbar/Toolbar.js';

export type ListPageState = 'loading' | 'error' | 'empty' | 'ready';

export interface ListPageProps {
  title: string;
  /** Shown as the PageHeader meta when count is set. Default: `${n} items`. */
  count?: number;
  countLabel?: (n: number) => string;
  actions?: ReactNode;
  toolbar?: ToolbarProps;
  state?: ListPageState;
  onRetry?: () => void;
  /** Empty state title. */
  emptyTitle?: string;
  /** Usually a DataTable. Rendered when state is ready. */
  children?: ReactNode;
  /** Phone: the title shows in the app bar already, so here it stays for screen readers only. Default: as in PageHeader. */
  hideTitleOnPhone?: boolean;
  /** Phone only: the list body cancels the page gutter so rows run edge to edge. */
  fullBleedPhone?: boolean;
}

// List page: PageHeader, Toolbar and a body that is the list itself or a StateBlock for loading, error and empty.
export function ListPage({
  title,
  count,
  countLabel = (n: number) => `${n} items`,
  actions,
  toolbar,
  state = 'ready',
  onRetry,
  emptyTitle = 'Nothing here yet',
  children,
  hideTitleOnPhone,
  fullBleedPhone = false,
}: ListPageProps) {
  const bodyClass = ['rds-list-page__body', fullBleedPhone ? 'rds-list-page__body--full-bleed-phone' : '']
    .filter(Boolean)
    .join(' ');

  let body: ReactNode;
  if (state === 'loading') body = <StateBlock kind="loading" />;
  else if (state === 'error') body = <StateBlock kind="error" onRetry={onRetry} />;
  else if (state === 'empty') body = <StateBlock kind="empty" title={emptyTitle} />;
  else body = children;

  return (
    <section className="rds-list-page">
      <PageHeader title={title} meta={count !== undefined ? countLabel(count) : undefined} actions={actions} hideTitleOnPhone={hideTitleOnPhone} />
      {toolbar ? <Toolbar {...toolbar} /> : null}
      <div className={bodyClass}>{body}</div>
    </section>
  );
}
