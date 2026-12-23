import { useEffect, useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { disablePush, enablePush, pushStatus, type PushStatus } from '../../push/notifications';

// Notificarile pe acest browser: pornite / oprite, sau de ce nu se pot porni.
export default function PushSetting() {
  const { t } = useLanguage();
  // null = inca verificam
  const [status, setStatus] = useState<PushStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    pushStatus().then((s) => {
      if (!cancelled) setStatus(s);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function turnOn() {
    setBusy(true);
    setError(false);
    try {
      setStatus(await enablePush());
    } catch {
      setError(true);
    }
    setBusy(false);
  }

  async function turnOff() {
    setBusy(true);
    await disablePush();
    setStatus('off');
    setBusy(false);
  }

  if (status === null) return null;

  return (
    <div className="settings__push">
      {status === 'on' && (
        <>
          <p className="settings__push-state" data-on="true">{t('settings.pushOn')}</p>
          <button type="button" className="settings__cancel" disabled={busy} onClick={turnOff}>
            {t('settings.pushTurnOff')}
          </button>
        </>
      )}
      {status === 'off' && (
        <>
          <button type="button" className="settings__download" disabled={busy} onClick={turnOn}>
            {busy ? t('settings.pushTurningOn') : t('settings.pushTurnOn')}
          </button>
          <p className="settings__hint">{t('settings.pushHint')}</p>
        </>
      )}
      {status === 'denied' && <p className="settings__hint">{t('settings.pushDenied')}</p>}
      {status === 'unsupported' && <p className="settings__hint">{t('settings.pushUnsupported')}</p>}
      {error && <p className="settings__error" role="alert">{t('settings.pushError')}</p>}
    </div>
  );
}