import type { ComponentType } from 'react';

/** A colour of the tile tokens: 1 purple, 2 green, 3 blue, 4 orange, 5 teal, 6 magenta, 7 cyan, 8 red. */
export type IconSquareTone = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type IconSquareSize = 'sm' | 'md';

export interface IconSquareProps {
  /** A Carbon icon, for example `Flag`. */
  icon: ComponentType<{ size?: number | string }>;
  /** One subject keeps one tone, in every app. */
  tone: IconSquareTone;
  /** md = 2.5rem (default), sm = 2rem. */
  size?: IconSquareSize;
}

const ICON_SIZE: Record<IconSquareSize, number> = { sm: 16, md: 20 };

// A white icon on a coloured square, in front of a row or a card. It only decorates: the text beside it names the subject.
export function IconSquare({ icon: Icon, tone, size = 'md' }: IconSquareProps) {
  return (
    <span className={`rds-icon-square rds-icon-square--${size} rds-icon-square--${tone}`} aria-hidden="true">
      <Icon size={ICON_SIZE[size]} />
    </span>
  );
}
