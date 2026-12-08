import { createContext, useContext, useState, type ReactNode } from 'react';
import { Button } from '@carbon/react';
import { Edit } from '@carbon/icons-react';

export interface InlineEditLabels {
  edit?: string;
  cancel?: string;
  save?: string;
}

interface InlineEditState {
  active: string | null;
  open: (id: string) => void;
  close: () => void;
}

const InlineEditContext = createContext<InlineEditState | null>(null);

/** Shared controller: at most one section in edit mode. Wrap the sections of one page or card. */
export function InlineEditGroup({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<string | null>(null);
  return (
    <InlineEditContext.Provider value={{ active, open: setActive, close: () => setActive(null) }}>{children}</InlineEditContext.Provider>
  );
}

export interface InlineEditSectionProps {
  /** Unique within the group. */
  id: string;
  title: ReactNode;
  /** Read-only content, shown when the section is closed. */
  view: ReactNode;
  /** Edit fields, shown in edit mode. */
  children: ReactNode;
  /** Runs on Save; the section closes after it resolves. */
  onSave: () => void | Promise<void>;
  /** Runs on Cancel, before the section closes. */
  onCancel?: () => void;
  labels?: InlineEditLabels;
}

const DEFAULT_LABELS: Required<InlineEditLabels> = { edit: 'Edit', cancel: 'Cancel', save: 'Save' };

// Section with a title, a pencil button and read-only content. Edit mode shows the fields with Cancel and Save.
// In an InlineEditGroup only one section can be open; the other pencil buttons are disabled meanwhile.
export function InlineEditSection({ id, title, view, children, onSave, onCancel, labels }: InlineEditSectionProps) {
  const group = useContext(InlineEditContext);
  const [localOpen, setLocalOpen] = useState(false);
  const L = { ...DEFAULT_LABELS, ...labels };
  const editing = group ? group.active === id : localOpen;
  const blocked = group ? group.active !== null && group.active !== id : false;
  const setEditing = (next: boolean) => {
    if (group) {
      if (next) group.open(id);
      else group.close();
    } else {
      setLocalOpen(next);
    }
  };

  return (
    <section className={`rds-inline-edit${editing ? ' rds-inline-edit--editing' : ''}`} aria-labelledby={`${id}-title`}>
      <div className="rds-inline-edit__head">
        <h3 id={`${id}-title`} className="rds-inline-edit__title">{title}</h3>
        {!editing ? (
          <Button
            kind="ghost"
            size="md"
            hasIconOnly
            renderIcon={Edit}
            iconDescription={L.edit}
            tooltipPosition="left"
            disabled={blocked}
            onClick={() => setEditing(true)}
            className="rds-inline-edit__pencil"
          />
        ) : null}
      </div>
      {editing ? (
        <form
          className="rds-inline-edit__form"
          onSubmit={(event) => {
            event.preventDefault();
            void Promise.resolve(onSave()).then(() => setEditing(false));
          }}
        >
          <div className="rds-inline-edit__fields">{children}</div>
          <div className="rds-inline-edit__actions">
            <Button
              kind="secondary"
              size="md"
              onClick={() => {
                onCancel?.();
                setEditing(false);
              }}
            >
              {L.cancel}
            </Button>
            <Button kind="primary" size="md" type="submit">
              {L.save}
            </Button>
          </div>
        </form>
      ) : (
        <div className="rds-inline-edit__view">{view}</div>
      )}
    </section>
  );
}
