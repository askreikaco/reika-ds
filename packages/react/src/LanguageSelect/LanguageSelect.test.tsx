import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { LanguageSelect } from './LanguageSelect.js';

describe('LanguageSelect', () => {
  it('offers vi, en, Simplified Chinese, Japanese and Korean, each with its lang', () => {
    render(<LanguageSelect value="vi" onChange={() => {}} />);
    const options = screen.getAllByRole('option') as HTMLOptionElement[];
    expect(options.map((o) => o.value)).toEqual(['vi', 'en', 'zh-Hans', 'ja', 'ko']);
    expect(options.map((o) => o.lang)).toEqual(['vi', 'en', 'zh-Hans', 'ja', 'ko']);
    expect(screen.getByRole('combobox', { name: 'Language' })).toHaveValue('vi');
  });

  it('reports the chosen language', () => {
    const onChange = vi.fn();
    render(<LanguageSelect value="vi" onChange={onChange} />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'ko' } });
    expect(onChange).toHaveBeenCalledWith('ko');
  });
});
