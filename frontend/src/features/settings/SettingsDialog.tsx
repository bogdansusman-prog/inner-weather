import { useEffect, useRef, useState } from 'react';
import type { Profile, ProfilePatch } from '../../api/auth';
import { downloadAllData, downloadReport } from '../../api/export';
import { useLanguage, type Lang } from '../../i18n/LanguageContext';
import type { TextKey } from '../../i18n/en';
import type { Avatar } from '../profile/avatars';
import AvatarPicker from '../profile/AvatarPicker';
import { useTheme, type Theme } from '../../theme/ThemeContext';
import DeleteAccount from './DeleteAccount';
import { NameField, ReminderToggle } from './ProfileFields';
import PushSetting from './PushSetting';
import './settings.css';

// limbile se scriu in limba lor, ca sa le gaseasca oricine
const LANGS: { id: Lang; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'ro', label: 'Română' },
];

const THEMES: { id: Theme; label: TextKey }[] = [
  { id: 'light', label: 'settings.themeLight' },
  { id: 'midnight', label: 'settings.themeMidnight' },
];

// cele doua descarcari: raportul PDF si toate datele (JSON)
type Download = 'pdf' | 'json';

type Props = {
  open: boolean;
  onClose: () => void;
  profile: Profile | null;
  avatar: Avatar | null;
  onAvatarChange: (avatar: Avatar | null) => void;
  onUpdate: (patch: ProfilePatch) => Promise<void>; // salveaza numele / reamintirea pe server
  onAccountDeleted: () => void; // dupa stergerea contului iesim din aplicatie
};

// Fereastra de setari: limba, tema, profilul si contul.
// Limba si tema se schimba pe loc, fara buton de salvare.
export default function SettingsDialog({ open, onClose, profile, avatar, onAvatarChange, onUpdate, onAccountDeleted }: Props) {
  const { t, lang, setLang } = useLanguage();
  const { theme, setTheme } = useTheme();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  // ce se descarca acum si ce a esuat ultima data
  const [busy, setBusy] = useState<Download | null>(null);
  const [failed, setFailed] = useState<Download | null>(null);

  async function handleDownload(kind: Download) {
    setBusy(kind);
    setFailed(null);
    try {
      await (kind === 'pdf' ? downloadReport() : downloadAllData());
    } catch {
      setFailed(kind);
    }
    setBusy(null);
  }

  // deschidem / inchidem fereastra adevarata cand se schimba `open`
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      titleRef.current?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="settings"
      aria-labelledby="settings-title"
      onClose={onClose}
      // click pe fundal (in afara cardului) inchide fereastra
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      // cat e deschisa, rotita si degetul nu schimba pagina din spate
      onWheel={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
    >
      <div className="settings__card">
        <h2 className="settings__title" id="settings-title" ref={titleRef} tabIndex={-1}>
          {t('settings.title')}
        </h2>

        {/* limba */}
        <section className="settings__section" aria-labelledby="settings-lang">
          <h3 className="settings__label" id="settings-lang">{t('settings.language')}</h3>
          <div className="settings__options">
            {LANGS.map((l) => (
              <button
                key={l.id}
                type="button"
                className="settings__option"
                aria-pressed={lang === l.id}
                onClick={() => setLang(l.id)}
              >
                {l.label}
              </button>
            ))}
          </div>
        </section>

        {/* tema: fiecare optiune are o mica previzualizare a cerului */}
        <section className="settings__section" aria-labelledby="settings-theme">
          <h3 className="settings__label" id="settings-theme">{t('settings.theme')}</h3>
          <div className="settings__options">
            {THEMES.map((th) => (
              <button
                key={th.id}
                type="button"
                className="settings__option settings__theme"
                data-preview={th.id}
                aria-pressed={theme === th.id}
                onClick={() => setTheme(th.id)}
              >
                <span className="settings__preview" aria-hidden="true">
                  <span />
                  <span />
                </span>
                {t(th.label)}
              </button>
            ))}
          </div>
        </section>

        {/* profilul: avatarul, numele si reamintirea se salveaza pe server */}
        <section className="settings__section" aria-labelledby="settings-profile">
          <h3 className="settings__label" id="settings-profile">{t('settings.profile')}</h3>
          <AvatarPicker
            avatar={avatar}
            initial={profile ? profile.name.trim().charAt(0).toUpperCase() : ''}
            onChange={onAvatarChange}
          />
          {profile && <NameField key={profile.name} name={profile.name} onSave={onUpdate} />}
          <dl className="settings__profile">
            <div>
              <dt>{t('settings.email')}</dt>
              <dd>{profile?.email ?? '–'}</dd>
            </div>
          </dl>
        </section>

        {/* notificarile */}
        {profile && (
          <section className="settings__section" aria-labelledby="settings-notifications">
            <h3 className="settings__label" id="settings-notifications">{t('settings.notifications')}</h3>
            <PushSetting />
            <ReminderToggle on={profile.dailyReminder} onSave={onUpdate} />
          </section>
        )}

        {/* contul: datele tale (PDF si JSON) si stergerea */}
        <section className="settings__section" aria-labelledby="settings-account">
          <h3 className="settings__label" id="settings-account">{t('settings.account')}</h3>

          <button type="button" className="settings__download" disabled={busy !== null} onClick={() => handleDownload('pdf')}>
            {busy === 'pdf' ? t('settings.downloading') : t('settings.download')}
          </button>
          <p className="settings__hint">{t('settings.downloadHint')}</p>

          <button type="button" className="settings__download" disabled={busy !== null} onClick={() => handleDownload('json')}>
            {busy === 'json' ? t('settings.downloading') : t('settings.downloadJson')}
          </button>
          <p className="settings__hint">{t('settings.downloadJsonHint')}</p>

          {failed && <p className="settings__error" role="alert">{t('settings.downloadError')}</p>}

          <DeleteAccount onDeleted={onAccountDeleted} />
        </section>

        <button type="button" className="settings__done" onClick={onClose}>
          {t('settings.done')}
        </button>
      </div>
    </dialog>
  );
}