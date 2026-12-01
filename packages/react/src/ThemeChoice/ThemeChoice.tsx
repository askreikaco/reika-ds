import { ChoiceControl } from '../ChoiceControl/ChoiceControl.js';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface ThemeChoiceLabels {
  /** Group label above the three choices. */
  legend: string;
  system: string;
  light: string;
  dark: string;
}

export interface ThemeChoiceProps {
  value: ThemeMode;
  onChange: (value: ThemeMode) => void;
  labels: ThemeChoiceLabels;
}

// Light, dark or follow-the-system choice, as a segmented control. Persistence is the caller's.
export function ThemeChoice({ value, onChange, labels }: ThemeChoiceProps) {
  return (
    <ChoiceControl
      variant="segmented"
      label={labels.legend}
      options={[
        { id: 'system', label: labels.system },
        { id: 'light', label: labels.light },
        { id: 'dark', label: labels.dark },
      ]}
      value={value}
      onChange={(id) => onChange(id as ThemeMode)}
    />
  );
}
