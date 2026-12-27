import { useEffect, useRef } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { HELPLINES } from '../talk/helplines';
import '../talk/talk.css';
import './about.css';

type Props = {
  open: boolean;
  onClose: () => void;
};

// "About us": ce este aplicatia, cine a facut-o si ce NU este (nu pune diagnostice)
export default function AboutDialog({ open, onClose }: Props) {
  const { t } = useLanguage();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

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
      className="talk about"
      aria-labelledby="about-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onWheel={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
    >
      <div className="talk__card">
        <span className="talk__glow" aria-hidden="true" />
        <img className="about__icon" src="/favicon.svg?v=2" alt="" width={56} height={56} />
        <h2 className="talk__title" id="about-title" ref={titleRef} tabIndex={-1}>
          Inner Weather
        </h2>
        <p className="talk__hint">{t('about.tagline')}</p>
        <p className="about__text">{t('about.what')}</p>

        <section className="about__section" aria-labelledby="about-team">
          <h3 className="about__label" id="about-team">{t('about.team')}</h3>
          <ul className="about__team">
            <li>
              <strong>Bogdan Susman</strong>
              <span>{t('about.roleBogdan')}</span>
            </li>
            <li>
              <strong>Alin-Grigore Pop</strong>
              <span>{t('about.roleAlin')}</span>
            </li>
          </ul>
          <p className="about__small">{t('about.course')}</p>
        </section>

        <section className="about__section about__section--care" aria-labelledby="about-care">
          <h3 className="about__label" id="about-care">{t('about.careTitle')}</h3>
          <p className="about__text">{t('about.care')}</p>
          <a className="talk__emergency" href="tel:112">
            {t('talk.emergency')}
          </a>
          <p className="about__small">
            {HELPLINES.map((line, i) => (
              <span key={line.tel}>
                {i > 0 && ' · '}
                {line.name} <a href={`tel:${line.tel}`}>{line.number}</a>
              </span>
            ))}
          </p>
        </section>

        <p className="about__small">{t('about.credits')}</p>

        <div className="talk__footer">
          <button type="button" className="talk__link" onClick={onClose}>
            {t('talk.close')}
          </button>
        </div>
      </div>
    </dialog>
  );
}
