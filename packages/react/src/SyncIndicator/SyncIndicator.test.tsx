import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SyncIndicator, syncText, type SyncState } from './SyncIndicator.js';

const fmt = () => '09:05';
const at = new Date('2026-12-01T09:05:00');
const base: SyncState = { status: 'idle', lastSyncAt: null, queued: 0, error: null };

describe('SyncIndicator', () => {
  it.each<[string, Partial<SyncState>, string, string]>([
    ['synced', { status: 'synced', lastSyncAt: at }, 'Synced at 09:05', 'synced'],
    ['queued', { status: 'idle', queued: 3 }, '3 waiting to sync', 'queued'],
    ['offline', { status: 'offline', lastSyncAt: at }, 'Offline', 'offline'],
    ['error', { status: 'error', lastSyncAt: at, error: 'HTTP 500' }, 'Sync failed', 'error'],
    ['syncing', { status: 'syncing', lastSyncAt: at }, 'Syncing', 'syncing'],
    ['idle', {}, 'Not synced yet', 'idle'],
  ])('%s shows "%s"', (_name, patch, text, kind) => {
    render(<SyncIndicator state={{ ...base, ...patch }} formatTime={fmt} />);
    const el = screen.getByRole('status');
    expect(el).toHaveTextContent(text);
    expect(el).toHaveAttribute('data-kind', kind);
  });

  it('offline keeps the queued count visible', () => {
    expect(syncText({ status: 'offline', queued: 2 }).text).toBe('Offline · 2 waiting to sync');
  });

  it('takes Vietnamese labels', () => {
    const labels = { synced: 'Đã đồng bộ lúc {time}', queued: '{count} thay đổi đang chờ' };
    expect(syncText({ status: 'synced', lastSyncAt: at }, labels, fmt).text).toBe('Đã đồng bộ lúc 09:05');
    expect(syncText({ queued: 4 }, labels).text).toBe('4 thay đổi đang chờ');
  });
});
