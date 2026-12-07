import { useId } from 'react';

export interface LanguageOption {
  value: string;
  label: string;
  /** BCP 47 tag on the option, so CJK names get the CJK font fallback. */
  lang: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { value: 'vi', label: 'Tiếng Việt', lang: 'vi' },
  { value: 'en', label: 'English', lang: 'en' },
  { value: 'zh-Hans', label: '简体中文', lang: 'zh-Hans' },
  { value: 'ja', label: '日本語', lang: 'ja' },
  { value: 'ko', label: '한국어', lang: 'ko' },
];

export interface LanguageSelectProps {
  value: string;
  onChange: (value: string) => void;
  /** Visible label. Default: Language. */
  label?: string;
  options?: LanguageOption[];
  name?: string;
}

// Language choice: a native select (keyboard and screen readers work as usual) with the five site languages.
export function LanguageSelect({ value, onChange, label = 'Language', options = LANGUAGE_OPTIONS, name = 'lang' }: LanguageSelectProps) {
  const id = useId();
  return (
    <div className="rds-lang">
      <label htmlFor={id} className="rds-lang__label">
        {label}
      </label>
      <select id={id} name={name} className="rds-lang__select" value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={option.value} value={option.value} lang={option.lang}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
