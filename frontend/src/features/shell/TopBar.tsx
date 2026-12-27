import { useEffect, useRef, useState } from 'react';
import { toProfile, updateMe, type Profile, type ProfilePatch } from '../../api/auth';
import { useLanguage } from '../../i18n/LanguageContext';
import Avatar from '../profile/Avatar';
import { avatarFromText, avatarToText, type Avatar as AvatarValue } from '../profile/avatars';
import AboutDialog from '../about/AboutDialog';
import SettingsDialog from '../settings/SettingsDialog';
import TalkDialog from '../talk/TalkDialog';
import './topbar.css';

type Props = {
  profile: Profile | null; // null cat timp nu stim inca cine e logat
  onProfileChange: (profile: Profile) => void;
  onLogout: () => void;
};

export default function TopBar({ profile, onProfileChange, onLogout }: Props) {
  const { t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [talkOpen, setTalkOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const name = profile?.name ?? null;
  // avatarul vine din profil, de pe server: acelasi pe orice dispozitiv
  const avatar = avatarFromText(profile?.avatar);

  // salveaza pe server; aruncam eroarea mai departe, ca setarile sa poata spune ce n-a mers
  async function updateProfile(patch: ProfilePatch) {
    onProfileChange(toProfile(await updateMe(patch)));
  }

  // avatarul se schimba pe loc; daca serverul nu-l salveaza, revine cel vechi
  async function changeAvatar(next: AvatarValue | null) {
    if (!profile) return;
    const text = next ? avatarToText(next) : null;
    onProfileChange({ ...profile, avatar: text });
    try {
      await updateProfile({ avatar: text ?? '' });
    } catch {
      onProfileChange(profile);
    }
  }
  const profileRef = useRef<HTMLDivElement>(null);

  // meniul se inchide la Escape sau la click oriunde in afara lui
  useEffect(() => {
    if (!menuOpen) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    function onPointerDown(e: PointerEvent) {
      if (!profileRef.current?.contains(e.target as Node)) setMenuOpen(false);
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [menuOpen]);

  // prima litera din nume, pentru avatar
  const initial = name ? name.trim().charAt(0).toUpperCase() : '';

  return (
    <header className="topbar">
      <button type="button" className="topbar__talk" aria-haspopup="dialog" onClick={() => setTalkOpen(true)}>
        {t('bar.talk')}
      </button>

      <div className="topbar__profile" ref={profileRef}>
        <button
          type="button"
          className="topbar__avatar"
          aria-label={t('menu.open')}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <Avatar avatar={avatar} initial={initial} />
        </button>

        {menuOpen && (
          <div className="topbar__menu" role="menu">
            {name && (
              <div className="topbar__name">
                {t('menu.signedIn')}
                <strong>{name}</strong>
              </div>
            )}
            <button
              type="button"
              className="topbar__item"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                setSettingsOpen(true);
              }}
            >
              {t('menu.settings')}
            </button>
            <button
              type="button"
              className="topbar__item"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                setAboutOpen(true);
              }}
            >
              {t('menu.about')}
            </button>
            <button
              type="button"
              className="topbar__item topbar__item--danger"
              role="menuitem"
              onClick={onLogout}
            >
              {t('menu.logout')}
            </button>
          </div>
        )}
      </div>

      <TalkDialog open={talkOpen} onClose={() => setTalkOpen(false)} />
      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        profile={profile}
        avatar={avatar}
        onAvatarChange={changeAvatar}
        onUpdate={updateProfile}
        onAccountDeleted={onLogout}
      />
    </header>
  );
}