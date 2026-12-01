import type { ComponentType, MouseEvent, ReactNode } from 'react';

// Props every link-rendering part passes to a linkAs component. No router import: the consumer supplies
// its own link (for example a router Link that accepts href) through linkAs.
export interface ShellLinkProps {
  href: string;
  className?: string;
  children?: ReactNode;
  'aria-current'?: 'page';
  'aria-label'?: string;
  title?: string;
  target?: string;
  rel?: string;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
}

export type LinkComponent = ComponentType<ShellLinkProps>;

// Default link: a plain anchor.
export function DefaultLink({ children, ...rest }: ShellLinkProps) {
  return <a {...rest}>{children}</a>;
}
