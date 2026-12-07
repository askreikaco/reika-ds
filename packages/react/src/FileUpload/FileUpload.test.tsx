import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { FileUpload, matchesAccept, statusFor } from './FileUpload.js';

const item = { id: 'f1', name: 'example.pdf', size: 2048, type: 'application/pdf' };

describe('FileUpload', () => {
  it('accept: extensions and MIME patterns', () => {
    expect(matchesAccept({ name: 'a.PDF', type: '' }, '.pdf')).toBe(true);
    expect(matchesAccept({ name: 'a.png', type: 'image/png' }, 'image/*')).toBe(true);
    expect(matchesAccept({ name: 'a.exe', type: 'application/x-msdownload' }, '.pdf,image/*')).toBe(false);
  });

  it('picking files adds the valid ones; a file over maxSize is rejected with its reason', () => {
    const onAdd = vi.fn();
    const { container } = render(<FileUpload label="Example files" items={[]} onAdd={onAdd} onRemove={() => {}} accept=".pdf" maxSize={1024} />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const small = new File(['x'], 'small.pdf', { type: 'application/pdf' });
    const big = new File(['x'.repeat(2048)], 'big.pdf', { type: 'application/pdf' });
    fireEvent.change(input, { target: { files: [small, big] } });
    expect(onAdd).toHaveBeenCalledWith([small]);
    expect(screen.getByRole('alert')).toHaveTextContent('big.pdf is larger than 1 KB');
  });

  it('wrong type is rejected', () => {
    const onAdd = vi.fn();
    const { container } = render(<FileUpload label="Example files" items={[]} onAdd={onAdd} onRemove={() => {}} accept=".pdf" />);
    const exe = new File(['x'], 'run.exe', { type: 'application/octet-stream' });
    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, { target: { files: [exe] } });
    expect(onAdd).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('run.exe is not an allowed file type');
  });

  it('list: name, size, progress bar while uploading, per-file error, remove button', () => {
    const onRemove = vi.fn();
    render(
      <FileUpload
        label="Example files"
        items={[
          { ...item, progress: 40 },
          { id: 'f2', name: 'bad.png', size: 5, type: 'image/png', progress: 100, error: 'Example upload failed' },
        ]}
        onAdd={() => {}}
        onRemove={onRemove}
      />,
    );
    expect(screen.getByText('example.pdf')).toBeInTheDocument();
    expect(screen.getByText('2 KB')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'example.pdf progress' })).toHaveAttribute('aria-valuenow', '40');
    expect(screen.getByText('Example upload failed')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Remove example.pdf' }));
    expect(onRemove).toHaveBeenCalledWith('f1');
  });

  it('single mode: one file; a new choice removes the old items, then adds the new file', () => {
    const calls: string[] = [];
    const onAdd = vi.fn((files: File[]) => calls.push(`add:${files.map((f) => f.name).join(',')}`));
    const onRemove = vi.fn((id: string) => calls.push(`remove:${id}`));
    const { container } = render(<FileUpload label="Example file" items={[item]} onAdd={onAdd} onRemove={onRemove} multiple={false} />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input).not.toHaveAttribute('multiple');
    const first = new File(['x'], 'new.pdf', { type: 'application/pdf' });
    const second = new File(['y'], 'other.pdf', { type: 'application/pdf' });
    fireEvent.change(input, { target: { files: [first, second] } });
    expect(onAdd).toHaveBeenCalledWith([first]);
    expect(calls).toEqual(['remove:f1', 'add:new.pdf']);
  });

  it('multiple (default): several files are added at once and nothing is removed', () => {
    const onAdd = vi.fn();
    const onRemove = vi.fn();
    const { container } = render(<FileUpload label="Example files" items={[item]} onAdd={onAdd} onRemove={onRemove} />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input).toHaveAttribute('multiple');
    const a = new File(['x'], 'a.pdf', { type: 'application/pdf' });
    const b = new File(['y'], 'b.pdf', { type: 'application/pdf' });
    fireEvent.change(input, { target: { files: [a, b] } });
    expect(onAdd).toHaveBeenCalledWith([a, b]);
    expect(onRemove).not.toHaveBeenCalled();
  });

  it('live status (role=status): progress while uploading, then the result, failures with their error', () => {
    const { rerender } = render(<FileUpload label="Example files" items={[{ ...item, progress: 40 }]} onAdd={() => {}} onRemove={() => {}} />);
    expect(screen.getByRole('status')).toHaveTextContent('Uploading example.pdf, 40%');
    rerender(<FileUpload label="Example files" items={[{ ...item, progress: 100 }]} onAdd={() => {}} onRemove={() => {}} />);
    expect(screen.getByRole('status')).toHaveTextContent('example.pdf uploaded');
    rerender(<FileUpload label="Example files" items={[{ ...item, progress: 100, error: 'Example upload failed' }]} onAdd={() => {}} onRemove={() => {}} />);
    expect(screen.getByRole('status')).toHaveTextContent('example.pdf: Example upload failed');
    expect(screen.getByRole('status')).toHaveAttribute('data-state', 'error');
  });

  it('statusFor: empty when nothing has started', () => {
    expect(statusFor([item])).toEqual({ text: '', state: '' });
  });
});

describe('FileUpload keyboard tab stop', () => {
  it('the browse button is the only focusable control; the picker input is out of the tab order and hidden from AT', () => {
    const { container } = render(<FileUpload label="Example files" items={[]} onAdd={() => {}} onRemove={() => {}} />);
    const focusable = Array.from(container.querySelectorAll<HTMLElement>('button, input, a, [tabindex]')).filter(
      (el) => !(el as HTMLButtonElement | HTMLInputElement).disabled && el.tabIndex >= 0 && el.getAttribute('aria-hidden') !== 'true',
    );
    expect(focusable).toHaveLength(1);
    expect(focusable[0].tagName).toBe('BUTTON');
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input.tabIndex).toBe(-1);
    expect(input.getAttribute('aria-hidden')).toBe('true');
  });
});
