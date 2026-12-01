import type { ReactNode } from 'react';
import { Tag } from '@carbon/react';

export type LogLevel = 'info' | 'warn' | 'error' | 'debug';

export interface LogRow {
  id: string;
  /** Time column, already formatted (for example "09:41:02"). */
  time: string;
  level: LogLevel;
  message: ReactNode;
}

const LEVEL_TYPE = { info: 'blue', warn: 'magenta', error: 'red', debug: 'gray' } as const;

export interface LogViewProps {
  rows: LogRow[];
  /** Accessible name of the log, for example "Example sync log". */
  label: string;
  /** Shown instead of rows when there are none. */
  empty?: ReactNode;
}

// Monospace log rows: time column, level tag (text, not colour alone), message. Scrolls inside its own box.
export function LogView({ rows, label, empty }: LogViewProps) {
  return (
    <div className="rds-log" role="log" aria-label={label} tabIndex={0}>
      {rows.length === 0 ? (
        <p className="rds-log__empty">{empty ?? 'No entries'}</p>
      ) : (
        <ol className="rds-log__rows">
          {rows.map((row) => (
            <li key={row.id} className="rds-log__row">
              <span className="rds-log__time">{row.time}</span>
              <Tag size="sm" type={LEVEL_TYPE[row.level]} className="rds-log__level">
                {row.level.toUpperCase()}
              </Tag>
              <span className="rds-log__msg">{row.message}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
