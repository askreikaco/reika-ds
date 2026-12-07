import { useState } from 'react';
import { Calendar, Chat, Document, Settings, Task } from '@carbon/icons-react';
import { AccountCard, MoreRow, MoreSection, OfflineBanner, SignOutRow, ThemeChoice, UpdateToast, type ThemeMode } from '@reika-ds/react';
import { Cell, Section } from './shared';

const signOutConfirm = {
  title: 'Sign out?',
  body: 'You will need to sign in again on this device.',
  confirmLabel: 'Sign out',
  cancelLabel: 'Cancel',
};

// More pages: account card, grouped rows (with a badge, a meta line and a coming-soon row), theme choice,
// sign out with confirmation, and the two presentational banners.
export function MoreListPage() {
  const [theme, setTheme] = useState<ThemeMode>('system');
  const [offline, setOffline] = useState(false);
  const [updateOpen, setUpdateOpen] = useState(true);
  return (
    <>
      <Section title="More page: account, rows and sign out">
        <Cell label="account and rows">
          <div className="catalog__stack">
            <AccountCard name="Example Person" email="person@example.test" roleLabel="Owner" href="#/more-list" />
            <MoreSection label="Work">
              <MoreRow icon={Task} label="Tasks" meta="Example meta" href="#/more-list" badge={3} />
              <MoreRow icon={Calendar} label="Calendar" href="#/more-list" />
              <MoreRow icon={Document} label="Coming soon row" disabled />
            </MoreSection>
            <MoreSection label="Account">
              <MoreRow icon={Settings} label="Settings" href="#/more-list" />
              <MoreRow icon={Chat} label="Action row" onClick={() => undefined} />
            </MoreSection>
            <SignOutRow label="Sign out" onSignOut={() => undefined} confirm={signOutConfirm} />
          </div>
        </Cell>
      </Section>
      <Section title="Theme choice">
        <Cell label="ThemeChoice">
          <ThemeChoice
            value={theme}
            onChange={setTheme}
            labels={{ legend: 'Theme', system: 'System', light: 'Light', dark: 'Dark' }}
          />
        </Cell>
      </Section>
      <Section title="Offline banner and update toast">
        <Cell label="OfflineBanner">
          <button type="button" className="catalog__button" onClick={() => setOffline((value) => !value)}>
            Toggle offline
          </button>
          <OfflineBanner offline={offline} title="You are offline. Changes wait until you reconnect." />
        </Cell>
        <Cell label="UpdateToast">
          <button type="button" className="catalog__button" onClick={() => setUpdateOpen(true)}>
            Show toast
          </button>
          <div className="rds-toast-region">
            <UpdateToast
              open={updateOpen}
              title="A new version is ready."
              actionLabel="Reload"
              onReload={() => setUpdateOpen(false)}
              onDismiss={() => setUpdateOpen(false)}
            />
          </div>
        </Cell>
      </Section>
    </>
  );
}
