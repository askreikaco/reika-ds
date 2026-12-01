import { afterEach, vi } from 'vitest';

// Fakes window.matchMedia for one viewport: phone (below md), tablet (md to below lg), or desktop (lg and up).
// The components use PHONE_QUERY and DESKTOP_QUERY only, so the answer is keyed on those two strings.
export function setViewport(kind: 'phone' | 'tablet' | 'desktop'): void {
  window.matchMedia = vi.fn((query: string) => ({
    matches: query === '(max-width: 41.98rem)' ? kind === 'phone' : query === '(min-width: 66rem)' ? kind === 'desktop' : false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

afterEach(() => {
  // Remove the fake so the next test file or case starts without matchMedia.
  delete (window as Partial<Window>).matchMedia;
});
