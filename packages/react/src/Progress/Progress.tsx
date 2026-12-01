import type { CSSProperties } from 'react';
import { ProgressBar, ProgressIndicator, ProgressStep } from '@carbon/react';

export type ProgressKind = 'bar' | 'steps' | 'meter' | 'segments';
/** segments: yes, pending or no (colour + legend text, never colour alone). */
export type ProgressSegmentTone = 'yes' | 'pending' | 'no';

export interface ProgressSegment {
  label: string;
  value: number;
  tone: ProgressSegmentTone;
}
export type ProgressStepState = 'done' | 'current' | 'pending';

export interface ProgressStepItem {
  label: string;
  description?: string;
  state: ProgressStepState;
}

export interface ProgressLabels {
  /** Screen-reader state text for a done step. */
  done?: string;
  /** Screen-reader state text for the current step. */
  current?: string;
  /** Screen-reader state text for a pending step. */
  pending?: string;
}

const DEFAULT_LABELS: Required<ProgressLabels> = {
  done: 'Done',
  current: 'Current',
  pending: 'Pending',
};

export interface ProgressProps {
  /** bar: one horizontal bar. steps: a list of steps with their state. */
  kind: ProgressKind;
  /** bar only: current value. Without it the bar is indeterminate. */
  value?: number;
  /** bar only: maximum value (Carbon default 100). */
  max?: number;
  /** bar: visible label. steps: accessible name of the step list. */
  label?: string;
  /** Text under the bar, or under the steps. */
  helper?: string;
  /** steps only. */
  steps?: ProgressStepItem[];
  /** meter: show "value of max (percent)" under the bar. */
  showCount?: boolean;
  /** segments only: the parts of one whole. Widths are value / sum of values. */
  segments?: ProgressSegment[];
  /** segments only: legend under the bar (label, count and percent of each part). Default true. */
  legend?: boolean;
  /** steps only: stacked top to bottom. */
  vertical?: boolean;
  /** Built-in strings, English by default. */
  labels?: ProgressLabels;
}

// Carbon ProgressIndicator keys for the state text that Carbon reads to screen readers.
const CARBON_KEY = {
  complete: 'carbon.progress-step.complete',
  current: 'carbon.progress-step.current',
  incomplete: 'carbon.progress-step.incomplete',
} as const;

// The index Carbon treats as current: the current step, else the first pending one, else past the end (all done).
function currentIndexOf(steps: ProgressStepItem[]): number {
  const current = steps.findIndex((step) => step.state === 'current');
  if (current >= 0) return current;
  const pending = steps.findIndex((step) => step.state === 'pending');
  return pending >= 0 ? pending : steps.length;
}

// One progress bar (Carbon ProgressBar) or one list of steps (Carbon ProgressIndicator with ProgressStep).
/** Percent of value in max, 0 to 100, rounded. Used for the meter width and the count line. */
export function meterPercent(value: number, max = 100): number {
  if (!Number.isFinite(value) || !(max > 0)) return 0;
  return Math.min(100, Math.max(0, Math.round((value / max) * 100)));
}

/** Segment widths as percentages of the total (sum of values). Zero total gives all zeros. */
export function segmentPercents(segments: ProgressSegment[]): number[] {
  const total = segments.reduce((sum, seg) => sum + Math.max(0, seg.value), 0);
  return segments.map((seg) => (total > 0 ? (Math.max(0, seg.value) / total) * 100 : 0));
}


export function Progress({ kind, value, max, label, helper, showCount = false, segments = [], legend = true, steps = [], vertical = false, labels }: ProgressProps) {
  const strings = { ...DEFAULT_LABELS, ...labels };

  if (kind === 'meter') {
    const pct = meterPercent(value ?? 0, max ?? 100);
    return (
      <div className="rds-progress rds-progress--meter">
        {label ? <p className="rds-progress__label">{label}</p> : null}
        <div className="rds-meter" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max ?? 100} aria-valuenow={value ?? 0} style={{ '--rds-meter-value': String(pct) } as CSSProperties}>
          <span className="rds-meter__fill" aria-hidden="true" />
        </div>
        {showCount ? <p className="rds-progress__count">{`${value ?? 0} / ${max ?? 100} (${pct}%)`}</p> : null}
        {helper ? <p className="rds-progress__helper">{helper}</p> : null}
      </div>
    );
  }

  if (kind === 'segments') {
    const widths = segmentPercents(segments);
    return (
      <div className="rds-progress rds-progress--segments" role="group" aria-label={label}>
        <div className="rds-segbar" aria-hidden="true">
          {segments.map((seg, index) => (
            <span
              key={`${index}-${seg.label}`}
              className={`rds-segbar__seg rds-segbar__tone--${seg.tone}`}
              style={{ '--rds-seg': String(widths[index]) } as CSSProperties}
            />
          ))}
        </div>
        {legend ? (
          <ul className="rds-segbar__legend">
            {segments.map((seg, index) => (
              <li key={`${index}-${seg.label}`} className="rds-segbar__item">
                <span className={`rds-segbar__swatch rds-segbar__tone--${seg.tone}`} aria-hidden="true" />
                <span>{`${seg.label}: ${seg.value} (${Math.round(widths[index])}%)`}</span>
              </li>
            ))}
          </ul>
        ) : null}
        {helper ? <p className="rds-progress__helper">{helper}</p> : null}
      </div>
    );
  }

  if (kind === 'bar') {
    return (
      <div className="rds-progress rds-progress--bar">
        <ProgressBar label={label ?? ''} hideLabel={!label} helperText={helper} value={value} max={max} />
      </div>
    );
  }

  const translateWithId = (id: string): string => {
    switch (id) {
      case CARBON_KEY.complete:
        return strings.done;
      case CARBON_KEY.current:
        return strings.current;
      case CARBON_KEY.incomplete:
        return strings.pending;
      default:
        return id;
    }
  };

  return (
    <div
      className={`rds-progress rds-progress--steps${vertical ? ' rds-progress--vertical' : ''}`}
      role="group"
      aria-label={label}
    >
      <ProgressIndicator currentIndex={currentIndexOf(steps)} vertical={vertical}>
        {steps.map((step, index) => (
          <ProgressStep
            key={`${index}-${step.label}`}
            label={step.label}
            description={step.description}
            complete={step.state === 'done'}
            current={step.state === 'current'}
            translateWithId={translateWithId}
          />
        ))}
      </ProgressIndicator>
      {helper ? <p className="rds-progress__helper">{helper}</p> : null}
    </div>
  );
}
