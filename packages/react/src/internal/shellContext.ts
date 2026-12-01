import { createContext, useContext } from 'react';

// Set by AppShell: true when the header shows the page title on phone. PageHeader reads it to hide its own
// title on phone (the title is still in the DOM for screen readers).
export interface ShellContextValue {
  phoneTitleInBar: boolean;
}

export const ShellContext = createContext<ShellContextValue>({ phoneTitleInBar: false });

export function useShellContext(): ShellContextValue {
  return useContext(ShellContext);
}
