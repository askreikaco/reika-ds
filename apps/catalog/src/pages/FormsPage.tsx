import { useState } from 'react';
import {
  Search,
  Checkbox,
  Combobox,
  CopyField,
  DateInput,
  Field,
  FieldGrid,
  FileUpload,
  FormActions,
  FormSection,
  NumberInput,
  OtpInput,
  PasswordInput,
  Radio,
  RadioGroup,
  SegmentedControl,
  Toggle,
  type ComboboxOption,
  type UploadItem,
} from '@reika-ds/react';
import { Cell, Section } from './shared';

const CITY_OPTIONS: ComboboxOption[] = [
  { id: 'hn', label: 'Example Hanoi' },
  { id: 'hcm', label: 'Example Ho Chi Minh City' },
  { id: 'dn', label: 'Example Da Nang' },
  { id: 'hp', label: 'Example Hai Phong', disabled: true },
];

const THEME_OPTIONS = [
  { id: 'light', label: 'Light' },
  { id: 'system', label: 'System' },
  { id: 'dark', label: 'Dark' },
];

const UPLOADS: UploadItem[] = [
  { id: 'u1', name: 'example-contract.pdf', size: 245760, type: 'application/pdf', progress: 100 },
  { id: 'u2', name: 'example-photo.png', size: 1843200, type: 'image/png', progress: 40 },
  { id: 'u3', name: 'example-scan.pdf', size: 524288, type: 'application/pdf', progress: 100, error: 'Example upload failed. Try again.' },
];

export function FormsPage() {
  const [text, setText] = useState('');
  const [amount, setAmount] = useState<number | null>(1234567);
  const [note, setNote] = useState('');
  const [kind, setKind] = useState('');
  const [agree, setAgree] = useState(false);
  const [day, setDay] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [search, setSearch] = useState('');
  const [vnd, setVnd] = useState<number | null>(null);
  const [dob, setDob] = useState('');
  const [chosen, setChosen] = useState<ComboboxOption | null>(null);
  const [city, setCity] = useState<ComboboxOption | null>(null);
  const [plan, setPlan] = useState('monthly');
  const [theme, setTheme] = useState('system');
  const [notify, setNotify] = useState(true);
  const [sectionOpen, setSectionOpen] = useState(false);
  const [files, setFiles] = useState<UploadItem[]>(UPLOADS);

  return (
    <>
      <Section title="Field: stack, required, helper, error, disabled">
        <Cell label="text, required, helper">
          <Field kind="text" label="Example name" value={text} onChange={setText} required helper="Example helper text" />
        </Cell>
        <Cell label="error">
          <Field kind="text" label="Example email" value="example" onChange={() => {}} error="Example error: enter a valid email" />
        </Cell>
        <Cell label="disabled">
          <Field kind="text" label="Example locked" value="Example locked value" onChange={() => {}} disabled />
        </Cell>
        <Cell label="inline layout">
          <Field kind="text" label="Example inline" value="" onChange={() => {}} layout="inline" helper="Example inline helper" />
        </Cell>
      </Section>

      <Section title="Field grid (3 columns from md)">
        <div className="catalog__wide">
          <FieldGrid columns={3}>
            <Field kind="text" label="Example first" value="" onChange={() => {}} />
            <Field kind="text" label="Example second" value="" onChange={() => {}} />
            <Field kind="text" label="Example third" value="" onChange={() => {}} error="Example error" />
          </FieldGrid>
        </div>
      </Section>

      <Section title="Text, textarea, select, search">
        <Cell label="textarea">
          <Field kind="textarea" label="Example note" value={note} onChange={setNote} rows={3} />
        </Cell>
        <Cell label="select">
          <Field
            kind="select"
            label="Example kind"
            value={kind}
            onChange={setKind}
            placeholder="Example choose"
            options={[
              { id: 'a', label: 'Example A' },
              { id: 'b', label: 'Example B' },
            ]}
          />
        </Cell>
        <Cell label="search, clear button">
          <Search labelText="Example search" placeholder="Example search" value={search} onChange={(e) => setSearch(e.target.value)} onClear={() => setSearch('')} />
        </Cell>
      </Section>

      <Section title="Password and one-time code">
        <Cell label="password, helper">
          <PasswordInput label="Example password" value={password} onChange={setPassword} helper="Example helper" />
        </Cell>
        <Cell label="password, error">
          <PasswordInput label="Example password" value="short" onChange={() => {}} error="Example error: at least 8 characters" />
        </Cell>
        <Cell label="one-time code, boxes">
          <OtpInput label="Example code" value={code} onChange={setCode} helper="Example helper: paste works" />
        </Cell>
        <Cell label="one-time code, error">
          <OtpInput label="Example code" value="12" onChange={() => {}} error="Example error: code is wrong" />
        </Cell>
        <Cell label="one-time code, single field">
          <OtpInput label="Example code" value="" onChange={() => {}} variant="single" />
        </Cell>
      </Section>

      <Section title="Numbers and dates">
        <Cell label="VND, locale vi-VN">
          <NumberInput label="Example amount" value={amount} onChange={setAmount} format="vnd" helper="Example helper" />
        </Cell>
        <Cell label="VND, error">
          <NumberInput label="Example amount" value={vnd} onChange={setVnd} format="vnd" error="Example error: amount is too low" />
        </Cell>
        <Cell label="decimal, disabled">
          <NumberInput label="Example rate" value={1.5} onChange={() => {}} format="decimal" disabled />
        </Cell>
        <Cell label="date, dd/mm/yyyy">
          <DateInput label="Example day" value={day} onChange={setDay} helper="Example helper: dd/mm/yyyy" />
        </Cell>
        <Cell label="date, auto with override and extras">
          <DateInput
            label="Example birth date"
            value={dob}
            onChange={setDob}
            auto={{ value: '2000-05-06', note: 'Example derived from the birth time' }}
            extras={
              <Toggle id="example-lunar" labelText="Example lunar calendar" labelA="Off" labelB="On" defaultToggled={false} />
            }
          />
        </Cell>
        <Cell label="date, error">
          <DateInput label="Example day" value="" onChange={() => {}} error="Example error: date is required" required />
        </Cell>
      </Section>

      <Section title="Choices">
        <Cell label="checkbox">
          <Checkbox label="Example agree" helper="Example helper" checked={agree} onChange={setAgree} />
        </Cell>
        <Cell label="checkbox, error">
          <Checkbox label="Example terms" checked={false} onChange={() => {}} error="Example error: you must agree" />
        </Cell>
        <Cell label="checkbox, disabled">
          <Checkbox label="Example locked" checked disabled onChange={() => {}} />
        </Cell>
        <Cell label="selectable rows">
          <div className="catalog__stack">
            <Checkbox variant="selectable" label="Example option A" helper="Example helper" checked onChange={() => {}} />
            <Checkbox variant="selectable" label="Example option B" checked={false} onChange={() => {}} />
          </div>
        </Cell>
        <Cell label="radio group">
          <RadioGroup legend="Example plan" value={plan} onChange={setPlan}>
            <Radio value="monthly" label="Example monthly" helper="Example helper" />
            <Radio value="yearly" label="Example yearly" />
          </RadioGroup>
        </Cell>
        <Cell label="radio group, error, disabled">
          <RadioGroup legend="Example plan" value={null} onChange={() => {}} error="Example error: choose a plan">
            <Radio value="a" label="Example A" variant="selectable" />
            <Radio value="b" label="Example B" disabled />
          </RadioGroup>
        </Cell>
        <Cell label="toggle">
          <Toggle id="example-notify" labelText="Example notify" labelA="Off" labelB="On" toggled={notify} onToggle={(value) => setNotify(value)} />
        </Cell>
        <Cell label="segmented, theme">
          <SegmentedControl label="Example theme" options={THEME_OPTIONS} value={theme} onChange={setTheme} />
        </Cell>
        <Cell label="segmented, disabled">
          <SegmentedControl label="Example theme" options={THEME_OPTIONS} value="light" onChange={() => {}} disabled />
        </Cell>
      </Section>

      <Section title="Combobox and files">
        <Cell label="combobox, fixed list">
          <Combobox label="Example city" value={chosen} onChange={setChosen} options={CITY_OPTIONS} helper="Example helper" />
        </Cell>
        <Cell label="combobox, async with add new">
          <Combobox
            label="Example city search"
            value={city}
            onChange={setCity}
            loadOptions={async (query) =>
              CITY_OPTIONS.filter((option) => option.label.toLowerCase().includes(query.toLowerCase()))
            }
            onAddNew={(query) => setCity({ id: `new-${query}`, label: query })}
            placeholder="Example type a city"
          />
        </Cell>
        <Cell label="combobox, error">
          <Combobox label="Example city" value={null} onChange={() => {}} options={CITY_OPTIONS} error="Example error: choose a city" />
        </Cell>
        <Cell label="file upload">
          <FileUpload
            label="Example files"
            items={files}
            onAdd={(added) =>
              setFiles((current) => [
                ...current,
                ...added.map((file, index) => ({ id: `new-${index}-${file.name}`, name: file.name, size: file.size, type: file.type, progress: 100 })),
              ])
            }
            onRemove={(id) => setFiles((current) => current.filter((item) => item.id !== id))}
            accept=".pdf,image/*"
            maxSize={5 * 1024 * 1024}
            helper="Example helper: PDF or image, up to 5 MB"
          />
        </Cell>
        <Cell label="copy field">
          <CopyField label="Example key" value="example-key-7f3a-91c2" helper="Example helper" />
        </Cell>
        <Cell label="copy field, disabled text">
          <CopyField label="Example link" value="https://example.invalid/invite/abc" />
        </Cell>
      </Section>

      <Section title="Sections and actions">
        <Cell label="form section, closed">
          <div className="catalog__wide">
            <FormSection title="Example section" summary="Example summary: two items set" open={sectionOpen} onOpenChange={setSectionOpen}>
              <p>Example body text</p>
            </FormSection>
          </div>
        </Cell>
        <Cell label="form section, open">
          <div className="catalog__wide">
            <FormSection title="Example section" summary="Example summary" defaultOpen>
              <Field kind="text" label="Example inside" value="" onChange={() => {}} />
            </FormSection>
          </div>
        </Cell>
        <Cell label="form actions">
          <div className="catalog__wide">
            <FormActions
              label="Example actions"
              secondary={<button type="button">Example cancel</button>}
              primary={<button type="button">Example save</button>}
            />
          </div>
        </Cell>
      </Section>
    </>
  );
}
