// Plain-HTML forms demo: every form helper (src/forms.js) with error and disabled states, in one page that loads
// the same CSS as the shell demo. Built to dist/web-forms.html. The page enhances itself with forms-controller.js.
// Theme: <html data-theme="light|dark"> (the reika-ds CSS follows it); the page has no JS theme switch.
import { resetFormIds, checkbox, combobox, copyField, dateInput, field, fieldGrid, fileUpload, formActions, formSection, input, numberInput, otpInput, passwordInput, radioGroup, raw, searchInput, segmented, select, textarea, toggle } from '../src/index.js';

const section = (title, body) => `<section class="forms-demo__section"><h2 class="forms-demo__title">${title}</h2><div class="forms-demo__grid">${body}</div></section>`;
const cell = (label, html) => `<div class="forms-demo__cell"><span class="forms-demo__cell-label">${label}</span>${html}</div>`;

export function renderFormsDemo() {
  resetFormIds();
  const body = [
    section('Field, input, textarea, select, search', [
      cell('text, required, helper', field({ label: 'Example name', required: true, helper: 'Example helper text' })),
      cell('error', field({ label: 'Example email', value: 'example', error: 'Example error: enter a valid email' })),
      cell('disabled', field({ label: 'Example locked', value: 'Example locked value', disabled: true })),
      cell('textarea', field({ kind: 'textarea', label: 'Example note', rows: 3 })),
      cell('select', field({ kind: 'select', label: 'Example kind', placeholder: 'Example choose', options: [{ id: 'a', label: 'Example A' }, { id: 'b', label: 'Example B' }] })),
      cell('inline layout', field({ label: 'Example inline', inline: true, helper: 'Example inline helper' })),
      cell('search, clear button', searchInput({ label: 'Example search', placeholder: 'Example search', value: 'example' })),
    ].join('')),
    section('Grid: 3 columns from md', fieldGrid([
      raw(field({ label: 'Example first' })),
      raw(field({ label: 'Example second' })),
      raw(field({ label: 'Example third', error: 'Example error' })),
    ], { columns: 3 })),
    section('Password and one-time code', [
      cell('password, helper', passwordInput({ label: 'Example password', helper: 'Example helper' })),
      cell('password, error', passwordInput({ label: 'Example password', value: 'short', error: 'Example error: at least 8 characters' })),
      cell('code, boxes', otpInput({ label: 'Example code', name: 'code', helper: 'Example helper: paste works' })),
      cell('code, error', otpInput({ label: 'Example code', name: 'code2', error: 'Example error: code is wrong' })),
      cell('code, single field', otpInput({ label: 'Example code', name: 'code3', variant: 'single' })),
    ].join('')),
    section('Numbers and dates', [
      cell('VND, vi-VN', numberInput({ label: 'Example amount', name: 'amount', value: '1.234.567', format: 'vnd', helper: 'Example helper' })),
      cell('VND, error', numberInput({ label: 'Example amount', name: 'amount2', error: 'Example error: amount is too low', format: 'vnd' })),
      cell('decimal, disabled', numberInput({ label: 'Example rate', name: 'rate', value: '1.5', format: 'decimal', disabled: true })),
      cell('date, dd/mm/yyyy', dateInput({ label: 'Example day', name: 'day', helper: 'Example helper: dd/mm/yyyy' })),
      cell('date, error', dateInput({ label: 'Example day', name: 'day2', error: 'Example error: date is required', required: true })),
      cell('date, auto with extras', dateInput({ label: 'Example birth date', name: 'dob', value: '2000-05-06', extras: raw(toggle({ label: 'Example lunar calendar', name: 'lunar' })) })),
    ].join('')),
    section('Choices', [
      cell('checkbox', checkbox({ label: 'Example agree', name: 'agree', helper: 'Example helper' })),
      cell('checkbox, error', checkbox({ label: 'Example terms', name: 'terms', error: 'Example error: you must agree' })),
      cell('checkbox, disabled', checkbox({ label: 'Example locked', name: 'locked', checked: true, disabled: true })),
      cell('selectable rows', checkbox({ label: 'Example option A', name: 'opt-a', helper: 'Example helper', checked: true, variant: 'selectable' }) + checkbox({ label: 'Example option B', name: 'opt-b', variant: 'selectable' })),
      cell('radio group', radioGroup({ legend: 'Example plan', name: 'plan', value: 'monthly', items: [{ value: 'monthly', label: 'Example monthly', helper: 'Example helper' }, { value: 'yearly', label: 'Example yearly' }] })),
      cell('radio group, error', radioGroup({ legend: 'Example plan', name: 'plan2', error: 'Example error: choose a plan', items: [{ value: 'a', label: 'Example A' }, { value: 'b', label: 'Example B', disabled: true }] })),
      cell('toggle', toggle({ label: 'Example notify', name: 'notify', checked: true })),
      cell('segmented, theme', segmented({ label: 'Example theme', name: 'theme', value: 'system', options: [{ id: 'light', label: 'Light' }, { id: 'system', label: 'System' }, { id: 'dark', label: 'Dark' }] })),
    ].join('')),
    section('Combobox, files, copy, sections', [
      cell('combobox', combobox({ label: 'Example city', name: 'city', placeholder: 'Example type a city', options: [{ id: 'hn', label: 'Example Hanoi' }, { id: 'dn', label: 'Example Da Nang' }, { id: 'hp', label: 'Example Hai Phong', disabled: true }] })),
      cell('combobox, error', combobox({ label: 'Example city', name: 'city2', options: [], error: 'Example error: choose a city' })),
      cell('file upload', fileUpload({ label: 'Example files', name: 'files', accept: '.pdf,image/*', helper: 'Example helper: PDF or image' })),
      cell('copy field', copyField({ label: 'Example key', value: 'example-key-7f3a-91c2', helper: 'Example helper' })),
      cell('form section, closed', `<div class="forms-demo__wide">${formSection({ title: 'Example section', summary: 'Example summary: two items set', children: raw('<p>Example body</p>') })}</div>`),
      cell('form section, open', `<div class="forms-demo__wide">${formSection({ title: 'Example section', summary: 'Example summary', open: true, children: raw(input({ name: 'inside' })) })}</div>`),
      cell('form actions', `<div class="forms-demo__wide">${formActions({ label: 'Example actions', secondary: raw('<button type="button">Example cancel</button>'), primary: raw('<button type="submit">Example save</button>') })}</div>`),
    ].join('')),
  ].join('');

  return `<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" type="image/png" href="brand/reika-logo-light.png">
<title>Forms (plain HTML)</title>
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="fonts/fonts.css">
<link rel="stylesheet" href="reika-ds.min.css">
<link rel="stylesheet" href="web.css">
<style>
  body { margin: 0; padding: 1rem; background: var(--cds-background); color: var(--cds-text-primary); font-family: var(--rk-font-sans); }
  .forms-demo__title { margin: 2rem 0 1rem; font-size: 1.125rem; font-weight: 600; }
  .forms-demo__grid { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 1rem; }
  .forms-demo__cell { display: flex; flex-direction: column; gap: 0.5rem; min-inline-size: 0; max-inline-size: 100%; inline-size: 18rem; }
  .forms-demo__cell-label { color: var(--cds-text-secondary); font-size: 0.75rem; }
  .forms-demo__wide { inline-size: 100%; }
  .forms-demo__cell:has(> .forms-demo__wide) { inline-size: 100%; }
  .forms-demo__cell > * + * { margin-block-start: 0.5rem; }
</style>
</head>
<body>
<main class="forms-demo">
<h1>Forms, plain HTML</h1>
${body}
</main>
<script type="module">
  import { enhanceForms } from './forms-controller.js';
  enhanceForms(document);
</script>
</body>
</html>
`;
}
