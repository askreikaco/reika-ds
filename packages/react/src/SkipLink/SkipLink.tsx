export interface SkipLinkProps {
  /** Target id, for example "main". */
  href?: string;
  /** Link text. Default: "Skip to content". */
  children?: string;
}

// First focusable element of a page. Hidden until it has keyboard focus.
export function SkipLink({ href = '#main', children = 'Skip to content' }: SkipLinkProps) {
  return (
    <a className="rds-skip-link" href={href}>
      {children}
    </a>
  );
}
