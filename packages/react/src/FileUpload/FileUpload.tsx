import { useId, useRef, useState, type DragEvent } from 'react';
import { Close, Document, DocumentPdf, Image } from '@carbon/icons-react';

export interface UploadItem {
  id: string;
  name: string;
  /** Bytes. */
  size: number;
  /** MIME type, for the icon. */
  type?: string;
  /** 0 to 100 while uploading. Omit when there is no progress to show. */
  progress?: number;
  /** Error for this file (from the upload, not from the checks below). */
  error?: string;
}

export interface FileUploadLabels {
  choose?: string;
  dropHint?: string;
  remove?: (name: string) => string;
  tooLarge?: (name: string, max: string) => string;
  wrongType?: (name: string) => string;
}

const DEFAULT_LABELS: Required<FileUploadLabels> = {
  choose: 'Choose files',
  dropHint: 'Drop files here or',
  remove: (name) => `Remove ${name}`,
  tooLarge: (name, max) => `${name} is larger than ${max}`,
  wrongType: (name) => `${name} is not an allowed file type`,
};

export interface FileUploadProps {
  label: string;
  items: UploadItem[];
  /** Called with the files that pass the accept and maxSize checks. */
  onAdd: (files: File[]) => void;
  onRemove: (id: string) => void;
  /** Comma-separated extensions or MIME patterns, as the input accept attribute: ".pdf,image/*". */
  accept?: string;
  /** Largest file in bytes. */
  maxSize?: number;
  multiple?: boolean;
  helper?: string;
  disabled?: boolean;
  labels?: FileUploadLabels;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// True when the file matches the accept list: an extension (.pdf) or a MIME type (image/png, image/*).
export function matchesAccept(file: { name: string; type: string }, accept: string | undefined): boolean {
  if (!accept) return true;
  const name = file.name.toLowerCase();
  return accept
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)
    .some((rule) => {
      if (rule.startsWith('.')) return name.endsWith(rule);
      if (rule.endsWith('/*')) return file.type.toLowerCase().startsWith(rule.slice(0, -1));
      return file.type.toLowerCase() === rule;
    });
}

// The live line (role=status): the latest item that changed state. Uploading, uploaded, or failed (with its error).
export function statusFor(items: UploadItem[]): { text: string; state: 'progress' | 'done' | 'error' | '' } {
  let result: { text: string; state: 'progress' | 'done' | 'error' | '' } = { text: '', state: '' };
  for (const item of items) {
    if (item.error) {
      result = { text: `${item.name}: ${item.error}`, state: 'error' };
    } else if (item.progress !== undefined && item.progress < 100) {
      result = { text: `Uploading ${item.name}, ${item.progress}%`, state: 'progress' };
    } else if (item.progress === 100) {
      result = { text: `${item.name} uploaded`, state: 'done' };
    }
  }
  return result;
}

function iconFor(type: string | undefined) {
  if (type === 'application/pdf') return DocumentPdf;
  if (type?.startsWith('image/')) return Image;
  return Document;
}

// Drop zone and picker, then a list of files. Files that fail the type or size check are not added; the reason is
// shown in the zone. Upload errors and progress come from the items the caller passes; the status line (role=status)
// announces the latest progress or result.
// multiple={false} (single mode): one file. A new choice replaces the old one: onRemove is called for each item the
// list holds, then onAdd with the new file.
export function FileUpload({ label, items, onAdd, onRemove, accept, maxSize, multiple = true, helper, disabled = false, labels }: FileUploadProps) {
  const L = { ...DEFAULT_LABELS, ...labels };
  const labelId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [rejected, setRejected] = useState<string[]>([]);
  const status = statusFor(items);

  const take = (list: FileList | File[] | null) => {
    const files = Array.from(list ?? []);
    const accepted: File[] = [];
    const messages: string[] = [];
    for (const file of files) {
      if (!matchesAccept(file, accept)) {
        messages.push(L.wrongType(file.name));
      } else if (maxSize !== undefined && file.size > maxSize) {
        messages.push(L.tooLarge(file.name, formatBytes(maxSize)));
      } else {
        accepted.push(file);
      }
    }
    setRejected(messages);
    const chosen = multiple ? accepted : accepted.slice(0, 1);
    if (chosen.length === 0) return;
    if (!multiple) for (const item of items) onRemove(item.id);
    onAdd(chosen);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (!disabled) take(event.dataTransfer.files);
  };

  return (
    <div className="rds-file-upload">
      <span className="rds-file-upload__label" id={labelId}>
        {label}
      </span>
      <div
        className="rds-file-upload__zone"
        data-dragging={dragging ? 'true' : undefined}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <span className="rds-file-upload__hint">
          {L.dropHint}
        </span>
        <button type="button" className="rds-file-upload__browse" disabled={disabled} onClick={() => inputRef.current?.click()}>
          {L.choose}
        </button>
        <input
          ref={inputRef}
          className="rds-file-upload__input"
          type="file"
          // The browse button is the one tab stop and the control; the input is only the picker it opens.
          tabIndex={-1}
          aria-hidden="true"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          aria-labelledby={labelId}
          onChange={(event) => {
            take(event.target.files);
            event.target.value = '';
          }}
        />
        {helper ? <p className="rds-file-upload__helper">{helper}</p> : null}
      </div>
      {rejected.length > 0 ? (
        <div className="rds-file-upload__errors" role="alert">
          {rejected.map((message) => (
            <p key={message} className="rds-file-upload__error-line">
              {message}
            </p>
          ))}
        </div>
      ) : null}
      <p className="rds-file-upload__status rds-sr-only" role="status" aria-live="polite" data-state={status.state || undefined}>
        {status.text}
      </p>
      {items.length > 0 ? (
        <ul className="rds-file-upload__list" aria-label={label}>
          {items.map((item) => {
            const Icon = iconFor(item.type);
            const uploading = item.progress !== undefined && item.progress < 100 && !item.error;
            return (
              <li key={item.id} className="rds-file-upload__item">
                <Icon size={20} aria-hidden="true" className="rds-file-upload__icon" />
                <div className="rds-file-upload__file">
                  <span className="rds-file-upload__name">{item.name}</span>
                  <span className="rds-file-upload__meta">{formatBytes(item.size)}</span>
                  {uploading ? (
                    <div
                      className="rds-file-upload__track"
                      role="progressbar"
                      aria-label={`${item.name} progress`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={item.progress}
                    >
                      <div className="rds-file-upload__fill" style={{ inlineSize: `${item.progress}%` }} />
                    </div>
                  ) : null}
                  {item.error ? (
                    <p className="rds-file-upload__item-error">
                      {item.error}
                    </p>
                  ) : null}
                </div>
                <button type="button" className="rds-file-upload__remove" aria-label={L.remove(item.name)} onClick={() => onRemove(item.id)}>
                  <Close size={20} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
