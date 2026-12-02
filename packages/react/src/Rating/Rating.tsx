import { useId, type ReactNode } from 'react';

export type RatingValue = 1 | 2 | 3 | 4 | 5;

export interface RatingCriterion {
  id: string;
  label: ReactNode;
  /** 1 to 5. Missing or 0 shows an empty bar. */
  value?: number;
}

export interface RatingBarsProps {
  criteria: RatingCriterion[];
  /** Text after the value, for example "5" in "3 / 5". Default 5. */
  max?: number;
  className?: string;
  /** Accessible name of the list. */
  label?: string;
}

const clamp = (n: number | undefined) => (n === undefined || Number.isNaN(n) ? 0 : Math.min(5, Math.max(0, Math.round(n))));
// Shown value: one decimal, not the rounded bar step (4.5 shows "4.5", 4 shows "4.0").
const oneDecimal = (n: number | undefined) => (n === undefined || Number.isNaN(n) ? 0 : Math.min(5, Math.max(0, n))).toFixed(1);

// One row per criterion: label, a 1-5 bar and the value. The bar is decorative; the value is text.
export function RatingBars({ criteria, max = 5, className, label }: RatingBarsProps) {
  return (
    <ul className={['rds-rating-bars', className ?? ''].filter(Boolean).join(' ')} aria-label={label}>
      {criteria.map((c) => {
        const v = clamp(c.value);
        return (
          <li className="rds-rating-bars__row" key={c.id}>
            <span className="rds-rating-bars__label">{c.label}</span>
            <span className="rds-rating-bars__track" aria-hidden="true">
              <span className={`rds-rating-bars__fill rds-rating-bars__fill--${v}`} />
            </span>
            <span className="rds-rating-bars__value">
              {oneDecimal(c.value)} / {max}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export interface ScoreBadgeProps {
  score: number;
  /** Top of the scale. Default 5. */
  max?: number;
  /** Text under the score, for example "Overall". */
  label?: ReactNode;
  className?: string;
}

// Overall score in one block: "4.2 / 5". The score shows one decimal place; the name is the whole sentence.
export function ScoreBadge({ score, max = 5, label, className }: ScoreBadgeProps) {
  const shown = Number.isFinite(score) ? score.toFixed(1) : '–';
  return (
    <span className={['rds-score', className ?? ''].filter(Boolean).join(' ')} role="img" aria-label={`${shown} of ${max}${label ? `, ${String(label)}` : ''}`}>
      <span className="rds-score__value" aria-hidden="true">
        {shown}
      </span>
      <span className="rds-score__max" aria-hidden="true">
        / {max}
      </span>
      {label ? (
        <span className="rds-score__label" aria-hidden="true">
          {label}
        </span>
      ) : null}
    </span>
  );
}

export interface RatingInputProps {
  name?: string;
  criteria: RatingCriterion[];
  /** Selected value per criterion id. */
  value?: Record<string, number | undefined>;
  onChange?: (id: string, value: RatingValue) => void;
  /** Accessible name of the whole group. */
  label?: string;
  className?: string;
  /** Text of each segment. Default: the number. */
  segmentLabel?: (criterionLabel: ReactNode, value: RatingValue) => string;
}

const SCALE: RatingValue[] = [1, 2, 3, 4, 5];

// Per criterion: a segmented 1-5 radiogroup. Each segment is a 44px native radio, so arrow keys and Space work.
export function RatingInput({ name, criteria, value = {}, onChange, label, className, segmentLabel }: RatingInputProps) {
  const base = useId();
  return (
    <div className={['rds-rating-input', className ?? ''].filter(Boolean).join(' ')} role="group" aria-label={label}>
      {criteria.map((c) => {
        const groupName = `${name ?? base}-${c.id}`;
        const selected = value[c.id];
        const nameId = `${base}-${c.id}-name`;
        return (
          <div className="rds-rating-input__row" key={c.id}>
            <span className="rds-rating-input__label" id={nameId}>
              {c.label}
            </span>
            <div className="rds-rating-input__segments" role="radiogroup" aria-labelledby={nameId}>
              {SCALE.map((v) => {
                const text = segmentLabel ? segmentLabel(c.label, v) : String(v);
                return (
                  <label className="rds-rating-input__segment" key={v}>
                    <input
                      className="rds-rating-input__input"
                      type="radio"
                      name={groupName}
                      value={v}
                      checked={selected === v}
                      onChange={() => onChange?.(c.id, v)}
                    />
                    <span className="rds-rating-input__text">{text}</span>
                  </label>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
