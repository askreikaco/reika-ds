import { useEffect, useRef } from 'react';

// Tells the form when the text of a field starts and stops being unreadable. A field that goes away is not in the way any more.
export function useInvalidSignal(invalid: boolean, onInvalid?: (invalid: boolean) => void): void {
  const latest = useRef(onInvalid);
  latest.current = onInvalid;
  useEffect(() => {
    if (!invalid) return undefined;
    latest.current?.(true);
    return () => latest.current?.(false);
  }, [invalid]);
}
