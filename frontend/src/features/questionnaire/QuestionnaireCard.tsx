import { useEffect, useState } from 'react';
import { getQuestionnaires, type QuestionnaireResult, type QuestionnaireType } from '../../api/questionnaires';
import { useLanguage } from '../../i18n/LanguageContext';
import QuestionnaireDialog from './QuestionnaireDialog';
import { MAX_SCORE } from './questions';
import './questionnaire.css';

// Cardul din Home: cele doua chestionare, optionale, cu data ultimei completari.
export default function QuestionnaireCard() {
  const { t, lang } = useLanguage();
  const locale = lang === 'ro' ? 'ro-RO' : 'en-GB';
  const [history, setHistory] = useState<QuestionnaireResult[]>([]);
  const [open, setOpen] = useState<QuestionnaireType | null>(null);

  useEffect(() => {
    let cancelled = false;
    getQuestionnaires()
      .then((list) => {
        if (!cancelled) setHistory(list);
      })
      .catch(() => {
        // fara istoric: cardul merge si asa
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // ultimul rezultat pentru un tip (lista vine cu cele mai noi primele)
  function lastText(type: QuestionnaireType) {
    const last = history.find((r) => r.type === type);
    if (!last) return null;
    return t('quiz.last')
      .replace('{date}', new Date(last.takenAt).toLocaleDateString(locale, { day: 'numeric', month: 'long' }))
      .replace('{score}', String(last.score))
      .replace('{max}', String(MAX_SCORE[type]));
  }

  return (
    <section className="quiz-card" aria-labelledby="quiz-card-title">
      <h3 className="quiz-card__label" id="quiz-card-title">{t('quiz.cardTitle')}</h3>
      <p className="quiz-card__hint">{t('quiz.cardHint')}</p>
      <div className="quiz-card__options">
        {(['PHQ9', 'GAD7'] as const).map((type) => (
          <button key={type} type="button" className="quiz-card__option" onClick={() => setOpen(type)}>
            <span className="quiz-card__name">{t(type === 'PHQ9' ? 'quiz.phqButton' : 'quiz.gadButton')}</span>
            {lastText(type) && <span className="quiz-card__last">{lastText(type)}</span>}
          </button>
        ))}
      </div>

      <QuestionnaireDialog
        type={open}
        onClose={() => setOpen(null)}
        onDone={(result) => setHistory((list) => [result, ...list])}
      />
    </section>
  );
}