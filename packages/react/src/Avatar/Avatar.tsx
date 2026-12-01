import { useState } from 'react';
import { initialsOf } from '../MoreList/MoreList.js';

export type AvatarSize = 'sm' | 'md' | 'lg';
/** circle: a person (photo or initials). crest: a square tile (family or group crest), initials only. */
export type AvatarShape = 'circle' | 'crest';

export interface AvatarProps {
  /** Full name. Used for the initials and as the accessible name (role img). */
  name: string;
  /** Photo. Without it, or when it fails to load, the initials show. */
  src?: string;
  size?: AvatarSize;
  shape?: AvatarShape;
  /** Overrides the initials taken from name (for example 2 letters for a crest). */
  initials?: string;
}

// Person or crest. Photo when src loads, otherwise initials on a token background. Same box size in every case.
export function Avatar({ name, src, size = 'md', shape = 'circle', initials }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const classes = `rds-avatar rds-avatar--${size} rds-avatar--${shape}`;
  if (src && !failed) {
    return <img className={classes} src={src} alt={name} onError={() => setFailed(true)} />;
  }
  return (
    <span className={classes} role="img" aria-label={name}>
      <span aria-hidden="true">{initials ?? initialsOf(name)}</span>
    </span>
  );
}
