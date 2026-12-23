import { useState } from 'react';
import type { ProfilePatch } from '../../api/auth';
import { useLanguage } from '../../i18n/LanguageContext';

type Save = (patch: ProfilePatch) => Promise<void>;

// cat ramane "Saved" pe ecran
const SAVED_MS = 2000;

// Numele: se editeaza aici si se salveaza cu butonul (sau cu Enter).
// Primeste key={name} de la parinte, ca sa porneasca din nou de la numele salvat.
export function NameField({ name, onSave }: { name: string; onSave: Save }) {
  const { t } = useLanguage();
  const [draft, setDraft] = useState(name);
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  const trimmed = draft.trim();
  const changed = trimmed !== name && trimmed.length > 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!changed || state === 'saving') return;
    setState('saving');
    try {
      await onSave({ displayName: trimmed });
      setState('saved');
      window.setTimeout(() => setState('idle'), SAVED_MS);
    } catch {
      setState('error');
    }
  }

  return (
    <form className="settings__name" onSubmit={handleSubmit}>
      <label className="settings__field">
        <span>{t('settings.name')}</span>
        <span className="settings__name-row">
          <input
            type="text"
            value={draft}
            maxLength={100}
            autoComplete="name"
            onChange={(e) => {
              setDraft(e.target.value);
              if (state !== 'saving') setState('idle');
            }}
          />
          <button type="submit" className="settings__save" disabled={!changed || state === 'saving'}>
            {state === 'saving' ? t('settings.saving') : state === 'saved' ? t('settings.saved') : t('settings.save')}
          </button>
        </span>
      </label>
      {state === 'error' && <p className="settings__error" role="alert">{t('settings.saveError')}</p>}
    </form>
  );
}

// Reamintirea zilnica: un comutator; se salveaza imediat.
export function ReminderToggle({ on, onSave }: { on: boolean; onSave: Save }) {
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function toggle() {
    setBusy(true);
    setError(false);
    try {
      await onSave({ dailyReminder: !on });
    } catch {
      setError(true);
    }
    setBusy(false);
  }

  return (
    <div className="settings__reminder">
      <label className="settings__switch">
        <input type="checkbox" role="switch" checked={on} disabled={busy} onChange={toggle} />
        <span className="settings__switch-track" aria-hidden="true" />
        <span>{t('settings.reminder')}</span>
      </label>
      <p className="settings__hint">{t('settings.reminderHint')}</p>
      {error && <p className="settings__error" role="alert">{t('settings.saveError')}</p>}
    </div>
  );
}