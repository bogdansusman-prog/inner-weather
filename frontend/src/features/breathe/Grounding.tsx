import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import type { TextKey } from '../../i18n/en';

// exercitiul 5-4-3-2-1: aduce mintea inapoi in prezent prin simturi, cate unul pe rand
const STEPS: { count: number; title: TextKey; hint: TextKey }[] = [
  { count: 5, title: 'ground.see', hint: 'ground.seeHint' },
  { count: 4, title: 'ground.touch', hint: 'ground.touchHint' },
  { count: 3, title: 'ground.hear', hint: 'ground.hearHint' },
  { count: 2, title: 'ground.smell', hint: 'ground.smellHint' },
  { count: 1, title: 'ground.taste', hint: 'ground.tasteHint' },
];

// cat asteptam dupa ultimul lucru gasit, inainte de pasul urmator (sa se vada bulina aprinsa)
const NEXT_DELAY_MS = 700;

type Props = {
  onBack: () => void;
  onNotHelping: () => void;
};

export default function Grounding({ onBack, onNotHelping }: Props) {
  const { t } = useLanguage();
  const [index, setIndex] = useState(0); // STEPS.length = gata
  const [found, setFound] = useState(0);
  const titleRef = useRef<HTMLHeadingElement>(null);

  const step = STEPS[index];
  const finished = index >= STEPS.length;

  // la fiecare pas nou, focusul merge pe titlu (cititoarele de ecran il anunta)
  useEffect(() => {
    titleRef.current?.focus();
  }, [index]);

  // cand a gasit tot, trecem singuri la simtul urmator
  useEffect(() => {
    if (!step || found < step.count) return;
    const id = window.setTimeout(() => {
      setIndex((i) => i + 1);
      setFound(0);
    }, NEXT_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [found, step]);

  function restart() {
    setIndex(0);
    setFound(0);
  }

  if (finished) {
    return (
      <div className="breathe__done">
        <span className="breathe__done-glow" aria-hidden="true" />
        <h2 className="breathe__title" ref={titleRef} tabIndex={-1}>{t('ground.done')}</h2>
        <p className="breathe__intro">{t('ground.doneHint')}</p>
        <div className="breath__actions">
          <button type="button" className="breath__button" onClick={restart}>
            {t('breathe.again')}
          </button>
          <button type="button" className="breath__link" onClick={onBack}>
            {t('breathe.back')}
          </button>
        </div>
      </div>
    );
  }

  const done = found >= step.count;

  return (
    <div className="ground" key={index}>
      <p className="ground__progress">{t('ground.step').replace('{n}', String(index + 1)).replace('{total}', String(STEPS.length))}</p>
      <span className="ground__number" aria-hidden="true">{step.count}</span>
      <h2 className="ground__title" ref={titleRef} tabIndex={-1}>{t(step.title).replace('{n}', String(step.count))}</h2>
      <p className="ground__hint">{t(step.hint)}</p>

      {/* cate o bulina pentru fiecare lucru gasit */}
      <div className="ground__dots" aria-hidden="true">
        {Array.from({ length: step.count }, (_, i) => (
          <span key={i} className={i < found ? 'ground__dot ground__dot--on' : 'ground__dot'} />
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {t('ground.found').replace('{n}', String(found)).replace('{total}', String(step.count))}
      </p>

      <div className="breath__actions">
        <button type="button" className="breath__button" disabled={done} onClick={() => setFound((f) => f + 1)}>
          {t('ground.foundOne')}
        </button>
        <button type="button" className="breath__link" onClick={onBack}>
          {t('breathe.stop')}
        </button>
        <button type="button" className="breath__link" onClick={onNotHelping}>
          {t('breathe.notHelping')}
        </button>
      </div>
    </div>
  );
}
