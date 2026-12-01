import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { FileUpload, matchesAccept } from './FileUpload.js';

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
    expect(screen.getByRole('alert')).toHaveTextContent('Example upload failed');
    fireEvent.click(screen.getByRole('button', { name: 'Remove example.pdf' }));
    expect(onRemove).toHaveBeenCalledWith('f1');
  });
});
