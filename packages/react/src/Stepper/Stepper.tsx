import type { ReactNode } from 'react';

// Stepper: the steps of a flow. State is in words as well as in the marker: "Done", "Current step", "Not started",
// "Needs attention". The current step has aria-current="step". Horizontal on tablet and up, vertical on phone.
export type StepState = 'complete' | 'current' | 'upcoming' | 'error';

export interface StepperStep {
  label: ReactNode;
  state: StepState;
  /** Optional one-line detail under the label (a date, a count). */
  detail?: ReactNode;
}

export interface StepperLabels {
  complete?: string;
  current?: string;
  upcoming?: string;
  error?: string;
}

const DEFAULT_LABELS: Required<StepperLabels> = {
  complete: 'Done',
  current: 'Current step',
  upcoming: 'Not started',
  error: 'Needs attention',
};

export interface StepperProps {
  /** Accessible name of the list of steps. */
  label: string;
  steps: StepperStep[];
  labels?: StepperLabels;
}

export function Stepper({ label, steps, labels }: StepperProps) {
  const L = { ...DEFAULT_LABELS, ...labels };
  return (
    <ol className="rds-stepper" aria-label={label}>
      {steps.map((step, index) => (
        <li
          key={index}
          className={`rds-stepper__step rds-stepper__step--${step.state}`}
          aria-current={step.state === 'current' ? 'step' : undefined}
        >
          <span className="rds-stepper__marker" aria-hidden="true">
            {step.state === 'complete' ? '✓' : step.state === 'error' ? '!' : index + 1}
          </span>
          <span className="rds-stepper__text">
            <span className="rds-stepper__label">{step.label}</span>
            <span className="rds-stepper__state">{L[step.state]}</span>
            {step.detail ? <span className="rds-stepper__detail">{step.detail}</span> : null}
          </span>
        </li>
      ))}
    </ol>
  );
}
