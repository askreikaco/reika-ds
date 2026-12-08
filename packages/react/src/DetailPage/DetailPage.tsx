import { useState, type ReactNode } from 'react';
import { Tabs } from '../Tabs/Tabs.js';

export interface DetailPageTab {
  id: string;
  label: ReactNode;
  content: ReactNode;
}

export interface DetailPageProps {
  /** Usually a PersonHeader. */
  header: ReactNode;
  tabs?: DetailPageTab[];
  /** Selected tab id. Without it the first tab is selected and changes are kept here. */
  value?: string;
  onChange?: (id: string) => void;
  /** Accessible name of the tab list. */
  tabsLabel?: string;
  /** Side card, usually a Card "Details" with LabelValue rows. */
  aside?: ReactNode;
  /** aside (default): two columns from lg, aside sticky; phone and below: aside above the content. stacked: one column, aside above the content. */
  layout?: 'stacked' | 'aside';
  /** Content when there are no tabs. */
  children?: ReactNode;
}

// Detail page: header, line tabs, and an aside card. The aside is rendered only inside the selected panel, so it
// appears once in the DOM.
export function DetailPage({
  header,
  tabs,
  value,
  onChange,
  tabsLabel = 'Sections',
  aside,
  layout = 'aside',
  children,
}: DetailPageProps) {
  const [internal, setInternal] = useState<string | undefined>(tabs?.[0]?.id);
  const selected = value ?? internal ?? tabs?.[0]?.id;
  const select = (id: string) => {
    setInternal(id);
    onChange?.(id);
  };

  if (!tabs || tabs.length === 0) {
    return (
      <div className={`rds-detail-page rds-detail-page--${layout}`}>
        {header}
        {aside ? <aside className="rds-detail-page__side">{aside}</aside> : null}
        <div className="rds-detail-page__main">{children}</div>
      </div>
    );
  }

  const items = tabs.map((tab) => {
    if (tab.id !== selected) return { id: tab.id, label: tab.label, content: tab.content };
    if (layout === 'aside') {
      return {
        id: tab.id,
        label: tab.label,
        content: (
          <div className="rds-detail-page__split">
            <div className="rds-detail-page__main">{tab.content}</div>
            {aside ? <aside className="rds-detail-page__side">{aside}</aside> : null}
          </div>
        ),
      };
    }
    return {
      id: tab.id,
      label: tab.label,
      content: (
        <div className="rds-detail-page__split">
          {aside ? <aside className="rds-detail-page__side">{aside}</aside> : null}
          <div className="rds-detail-page__main">{tab.content}</div>
        </div>
      ),
    };
  });

  return (
    <div className={`rds-detail-page rds-detail-page--${layout}`}>
      {header}
      <Tabs label={tabsLabel} items={items} value={selected ?? tabs[0].id} onChange={select} />
    </div>
  );
}
