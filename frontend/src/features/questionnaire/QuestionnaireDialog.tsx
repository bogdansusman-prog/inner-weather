import { useEffect, useRef, useState } from 'react';
import { submitQuestionnaire, type QuestionnaireResult, type QuestionnaireType } from '../../api/questionnaires';
import { useLanguage } from '../../i18n/LanguageContext';
import TalkDialog from '../talk/TalkDialog';
import { ANSWERS, MAX_SCORE, QUESTIONS, needsSupportNow, severityOf } from './questions';
import './questionnaire.css';

// pasii: introducerea, intrebarea cu numarul n (0, 1, 2...), trimiterea, rezultatul
type Step = 'intro' | number | 'sending' | 'result';

type Props = {
  type: QuestionnaireType | null; // null = fereastra inchisa
  onClose: () => void;
  onDone: (result: QuestionnaireResult) => void; // anuntam cardul din Home
};

// Un chestionar (PHQ-9 sau GAD-7): o intrebare pe ecran, apoi rezultatul, spus bland.
export default function QuestionnaireDialog({ type, onClose, onDone }: Props) {
  const { t, lang } = useLanguage();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState<Step>('intro');
  const [answers, setAnswers] = useState<number[]>([]);
  const [result, setResult] = useState<QuestionnaireResult | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [talkOpen, setTalkOpen] = useState(false);

  // deschidem / inchidem fereastra adevarata
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (type && !dialog.open) dialog.showModal();
    if (!type && dialog.open) dialog.close();
  }, [type]);

  // la fiecare pas nou, focusul merge pe titlu (cititoarele de ecran il anunta)
  useEffect(() => {
    if (type) titleRef.current?.focus();
  }, [type, step]);

  if (!type) return <dialog ref={dialogRef} className="quiz" />;
  const questions = QUESTIONS[type];

  // la inchidere, data viitoare pornim de la zero
  function handleClose() {
    setStep('intro');
    setAnswers([]);
    setResult(null);
    setSaveFailed(false);
    onClose();
  }

  async function finish(all: number[]) {
    if (!type) return;
    setStep('sending');
    try {
      const saved = await submitQuestionnaire(type, all);
      setResult(saved);
      onDone(saved);
    } catch {
      // serverul nu raspunde: aratam totusi rezultatul, calculat aici
      const score = all.reduce((sum, a) => sum + a, 0);
      setResult({
        id: 'local',
        type,
        answers: all,
        score,
        severity: severityOf(type, score),
        takenAt: new Date().toISOString(),
        needsSupport: needsSupportNow(type, all),
      });
      setSaveFailed(true);
    }
    setStep('result');
  }

  function choose(index: number, value: number) {
    const next = [...answers.slice(0, index), value];
    setAnswers(next);
    if (index + 1 < questions.length) setStep(index + 1);
    else void finish(next);
  }

  const title = t(type === 'PHQ9' ? 'quiz.introPhq' : 'quiz.introGad');
  const stem = t(type === 'PHQ9' ? 'quiz.stemPhq' : 'quiz.stemGad');
  const support = result ? result.needsSupport || needsSupportNow(type, result.answers) : false;
  const high = result ? ['MODERATE', 'MODERATELY_SEVERE', 'SEVERE'].includes(result.severity) : false;

  return (
    <dialog
      ref={dialogRef}
      className="quiz"
      aria-labelledby="quiz-title"
      onClose={handleClose}
      onWheel={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
    >
      <div className="quiz__card" key={String(step)}>
        {step === 'intro' && (
          <>
            <h2 className="quiz__title" id="quiz-title" ref={titleRef} tabIndex={-1}>{title}</h2>
            <p className="quiz__text">{stem}</p>
            <p className="quiz__text">{t('quiz.introText')}</p>
            <div className="quiz__actions">
              <button type="button" className="quiz__main" onClick={() => setStep(0)}>{t('quiz.start')}</button>
              <button type="button" className="quiz__link" onClick={handleClose}>{t('quiz.close')}</button>
            </div>
            <p className="quiz__credit">{t('quiz.credit')}</p>
          </>
        )}

        {typeof step === 'number' && (
          <>
            <p className="quiz__progress">
              {t('quiz.progress').replace('{n}', String(step + 1)).replace('{total}', String(questions.length))}
            </p>
            <div className="quiz__bar" aria-hidden="true">
              <span style={{ width: `${(step / questions.length) * 100}%` }} />
            </div>
            <p className="quiz__stem">{stem}</p>
            <h2 className="quiz__question" id="quiz-title" ref={titleRef} tabIndex={-1}>{t(questions[step])}</h2>
            <div className="quiz__answers" role="group" aria-labelledby="quiz-title">
              {ANSWERS.map((label, value) => (
                <button
                  key={label}
                  type="button"
                  className="quiz__answer"
                  aria-pressed={answers[step] === value}
                  onClick={() => choose(step, value)}
                >
                  {t(label)}
                </button>
              ))}
            </div>
            <div className="quiz__actions">
              <button type="button" className="quiz__link" onClick={() => setStep(step === 0 ? 'intro' : step - 1)}>
                {t('quiz.back')}
              </button>
            </div>
          </>
        )}

        {step === 'sending' && (
          <h2 className="quiz__title" id="quiz-title" ref={titleRef} tabIndex={-1}>{t('quiz.sending')}</h2>
        )}

        {step === 'result' && result && (
          <>
            {/* sprijinul vine primul, inaintea oricarui scor */}
            {support && (
              <div className="quiz__support" role="alert">
                <h2 className="quiz__title" id="quiz-title" ref={titleRef} tabIndex={-1}>{t('support.title')}</h2>
                <p className="quiz__text">{t('support.text')}</p>
                <div className="quiz__actions">
                  <button type="button" className="quiz__main" onClick={() => setTalkOpen(true)}>{t('support.talk')}</button>
                  <a className="quiz__link" href="tel:112">{t('talk.emergency')}</a>
                </div>
              </div>
            )}

            {!support && <h2 className="quiz__title" id="quiz-title" ref={titleRef} tabIndex={-1}>{title}</h2>}
            <p className="quiz__score">
              {t('quiz.score').replace('{score}', String(result.score)).replace('{max}', String(MAX_SCORE[type]))}
              {' · '}
              {t(`quiz.sev.${result.severity}`)}
            </p>
            <p className="quiz__text">{t(high ? 'quiz.adviceHigh' : 'quiz.adviceLow')}</p>
            <p className="quiz__text quiz__muted">{t('quiz.notDiagnosis')}</p>
            {saveFailed && <p className="quiz__error">{t('quiz.error')}</p>}
            <p className="quiz__date">
              {new Date(result.takenAt).toLocaleDateString(lang === 'ro' ? 'ro-RO' : 'en-GB', { day: 'numeric', month: 'long' })}
            </p>
            <div className="quiz__actions">
              <button type="button" className="quiz__main" onClick={handleClose}>{t('quiz.close')}</button>
            </div>
          </>
        )}
      </div>

      <TalkDialog open={talkOpen} onClose={() => setTalkOpen(false)} />
    </dialog>
  );
}