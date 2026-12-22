import { useEffect, useRef, useState } from 'react';
import { deleteAccount } from '../../api/account';
import { ApiError } from '../../api/client';
import { useLanguage } from '../../i18n/LanguageContext';

type Props = {
  onDeleted: () => void; // contul nu mai exista: iesim din aplicatie
};

// Stergerea contului, in doi pasi: intai butonul, apoi avertismentul cu parola.
// Nu se poate anula, asa ca spunem clar ce se pierde si cerem parola.
export default function DeleteAccount({ onDeleted }: Props) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<'wrong' | 'other' | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // cand se deschide avertismentul, cursorul merge direct in campul de parola
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function cancel() {
    setOpen(false);
    setPassword('');
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!password || busy) return;
    setBusy(true);
    setError(null);
    try {
      await deleteAccount(password);
      onDeleted();
    } catch (err) {
      setError(err instanceof ApiError && err.status === 401 ? 'wrong' : 'other');
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button type="button" className="settings__delete" onClick={() => setOpen(true)}>
        {t('settings.delete')}
      </button>
    );
  }

  return (
    <form className="settings__danger" onSubmit={handleSubmit} aria-labelledby="settings-delete-title">
      <p className="settings__danger-title" id="settings-delete-title">{t('settings.delete')}</p>
      <p className="settings__danger-text">{t('settings.deleteWarning')}</p>
      <label className="settings__field">
        <span>{t('settings.deletePassword')}</span>
        <input
          ref={inputRef}
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={error === 'wrong'}
        />
      </label>
      {error && (
        <p className="settings__error" role="alert">
          {t(error === 'wrong' ? 'settings.deleteWrong' : 'settings.deleteError')}
        </p>
      )}
      <div className="settings__danger-actions">
        <button type="submit" className="settings__delete settings__delete--confirm" disabled={!password || busy}>
          {busy ? t('settings.deleting') : t('settings.deleteConfirm')}
        </button>
        <button type="button" className="settings__cancel" onClick={cancel} disabled={busy}>
          {t('settings.deleteCancel')}
        </button>
      </div>
    </form>
  );
}