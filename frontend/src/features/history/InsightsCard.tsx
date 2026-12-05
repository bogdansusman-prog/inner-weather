import { useEffect, useState } from 'react';
import type { Weather } from '../../api/checkins';
import { getInsights, type Insights, type LatestQuestionnaire } from '../../api/insights';
import type { QuestionnaireType } from '../../api/questionnaires';
import { useLanguage } from '../../i18n/LanguageContext';
import { WEATHER_TEXT } from '../checkin/weatherText';
import { MAX_SCORE } from '../questionnaire/questions';

// aceeasi regula ca in backend (Weather.of): energia alege sus / jos, placerea alege senin / innorat
function weatherOf(energy: number, pleasantness: number): Weather {
  if (energy >= 0) return pleasantness >= 0 ? 'SUNNY' : 'STORMY';
  return pleasantness >= 0 ? 'CALM' : 'FOGGY';
}

type Props = {
  active: boolean; // pagina se vede acum; atunci reincarcam datele
};

// Cardul "Pe scurt": vremea medie pe 7 si 30 de zile si ultimele chestionare.
export default function InsightsCard({ active }: Props) {
  const { t, lang } = useLanguage();
  const locale = lang === 'ro' ? 'ro-RO' : 'en-GB';
  const [data, setData] = useState<Insights | null>(null);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    getInsights()
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch(() => {
        // fara rezumat: cardul pur si simplu nu apare
      });
    return () => {
      cancelled = true;
    };
  }, [active]);

  if (!data) return null;
  const c = data.checkIn;

  // o perioada: bulina in culoarea vremii medii + cate check-in-uri
  function period(label: string, energy: number | null, pleasantness: number | null, count: number) {
    const weather = energy === null || pleasantness === null || count === 0 ? null : weatherOf(energy, pleasantness);
    return (
      <div className="history-glance__tile" data-weather={weather ?? undefined}>
        <span className="history__orb history-glance__orb" aria-hidden="true" data-empty={weather ? undefined : 'true'} />
        <div>
          <p className="history__label">{label}</p>
          {weather ? (
            <>
              <p className="history-glance__main">{t('history.average').replace('{w}', t(WEATHER_TEXT[weather]))}</p>
              <p className="history__muted">
                {count === 1 ? t('insights.countOne') : t('insights.count').replace('{n}', String(count))}
              </p>
            </>
          ) : (
            <p className="history__muted">{t('insights.none')}</p>
          )}
        </div>
      </div>
    );
  }

  // un chestionar: scorul, cat de mult, data; sau "necompletat"
  function quiz(type: QuestionnaireType, last: LatestQuestionnaire | null) {
    return (
      <li className="history-glance__quiz">
        <span className="history-glance__quiz-name">{t(type === 'PHQ9' ? 'quiz.phqButton' : 'quiz.gadButton')}</span>
        <span className="history__muted">
          {last
            ? t('insights.quiz')
                .replace('{score}', String(last.score))
                .replace('{max}', String(MAX_SCORE[type]))
                .replace('{sev}', t(`quiz.sev.${last.severity}`))
                .replace('{date}', new Date(last.takenAt).toLocaleDateString(locale, { day: 'numeric', month: 'long' }))
            : t('insights.notTaken')}
        </span>
      </li>
    );
  }

  return (
    <section className="history__card history-glance" aria-labelledby="history-glance">
      <h3 className="history__label" id="history-glance">{t('insights.title')}</h3>
      <div className="history-glance__tiles">
        {period(t('insights.week'), c.avgEnergy7d, c.avgPleasantness7d, c.totalCheckIns7d)}
        {period(t('insights.month'), c.avgEnergy30d, c.avgPleasantness30d, c.totalCheckIns30d)}
      </div>
      <ul className="history-glance__quizzes">
        {quiz('PHQ9', data.latestPhq9)}
        {quiz('GAD7', data.latestGad7)}
      </ul>
    </section>
  );
}