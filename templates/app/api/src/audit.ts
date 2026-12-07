import { appendFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

// One JSON object per line, written only when a change is applied (never for ?preview=1).
export interface AuditRow {
  ts: string;
  actor: string;
  via: 'machine' | 'assertion';
  operationId: string;
  action: string;
  id: string;
}

export interface AuditLog {
  append(row: AuditRow): Promise<void>;
}

export function jsonlAudit(path: string): AuditLog {
  let dirReady: Promise<unknown> | null = null;
  return {
    async append(row) {
      dirReady ??= mkdir(dirname(path), { recursive: true });
      await dirReady;
      await appendFile(path, `${JSON.stringify(row)}\n`, 'utf8');
    },
  };
}
