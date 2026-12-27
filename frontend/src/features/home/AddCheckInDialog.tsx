import { useState } from 'react';
import { saveCheckIn, weatherOf, type CheckIn } from '../../api/checkins';
import { ApiError } from '../../api/client';
import { closeOnBackdrop, keepScrollInside, useDialog } from '../../design/useDialog';
import { useLanguage } from '../../i18n/LanguageContext';
import MoodMap, { type MoodPoint } from '../checkin/MoodMap';
import { WEATHER_TEXT } from '../checkin/weatherText';
import './dialog.css';

type Props = {
  open: boolean;
  onClose: () => void;
  onSaved: (checkIn: CheckIn) => void;
};

// Fereastra peste ecran pentru un check-in in plus. Ora e "acum".
// Folosim <dialog>: browserul tine singur focusul inauntru si o inchide la Escape.
export default function AddCheckInDialog({ open, onClose, onSaved }: Props) {
  const { t } = useLanguage();
  const { dialogRef, titleRef } = useDialog(open);
  const [point, setPoint] = useState<MoodPoint | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // la fiecare deschidere pornim de la zero
  function handleClose() {
    setPoint(null);
    setError(null);
    onClose();
  }

  async function handleSave() {
    if (!point) return;
    setSaving(true);
    setError(null);
    try {
      const checkIn = await saveCheckIn(point.energy, point.pleasantness);
      onSaved(checkIn);
      handleClose();
    } catch (err) {
      if (err instanceof ApiError && (err.status === 0 || err.status >= 500)) {
        setError(t('checkin.offline'));
      } else {
        setError(t('checkin.error'));
      }
    } finally {
      setSaving(false);
    }
  }

  const weather = point ? weatherOf(point.energy, point.pleasantness) : null;

  return (
    <dialog
      ref={dialogRef}
      className="add-dialog"
      aria-labelledby="add-dialog-title"
      onClose={handleClose}
      onClick={closeOnBackdrop(handleClose)}
      {...keepScrollInside}
    >
      <div className="add-dialog__card">
        <h2 className="add-dialog__title" id="add-dialog-title" ref={titleRef} tabIndex={-1}>
          {t('dialog.title')}
        </h2>

        <MoodMap value={point} onChange={setPoint} label={t('checkin.mapLabel')} />

        <p className="add-dialog__weather" aria-live="polite">{weather ? t(WEATHER_TEXT[weather]) : ''}</p>
        {error && <p className="add-dialog__error" role="alert">{error}</p>}

        <div className="add-dialog__actions">
          <button type="button" className="add-dialog__cancel" onClick={handleClose}>
            {t('dialog.cancel')}
          </button>
          <button type="button" className="add-dialog__save" disabled={!point || saving} onClick={handleSave}>
            {saving ? t('checkin.saving') : t('checkin.save')}
          </button>
        </div>
      </div>
    </dialog>
  );
}
