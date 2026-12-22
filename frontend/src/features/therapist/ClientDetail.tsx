import { useEffect, useState } from 'react';
import { startOfDayAgo, type CheckIn, type Weather } from '../../api/checkins';
import type { Insights } from '../../api/insights';
import type { QuestionnaireResult } from '../../api/questionnaires';
import {
  getClientCheckIns,
  getClientInsights,
  getClientQuestionnaires,
  type ClientSummary,
} from '../../api/therapist';
import { useLanguage } from '../../i18n/LanguageContext';
import { WEATHER_TEXT } from '../checkin/weatherText';
import { addDays, dayKey, groupByDay } from '../history/dates';
import { countWeathers, mainWeather, WEATHERS } from '../history/tips';
import { MAX_SCORE } from '../questionnaire/questions';

// cate zile arata banda vremii
const DAYS = 30;

// aceeasi regula ca in backend (Weather.of)
function weatherOf(energy: number, pleasantness: number): Weather {
  if (energy >= 0) return pleasantness >= 0 ? 'SUNNY' : 'STORMY';
  return pleasantness >= 0 ? 'CALM' : 'FOGGY';
}

type Detail = {
  from: Date; // prima zi din banda
  checkIns: CheckIn[];
  questionnaires: QuestionnaireResult[];
  insights: Insights;
};

type Props = {
  client: ClientSummary;
  onBack: () => void;
};

// Fisa unui client: vremea pe 30 de zile, mediile si chestionarele. Jurnalul ramane privat.
export default function ClientDetail({ client, onBack }: Props) {
  const { t, lang } = useLanguage();
  const locale = lang === 'ro' ? 'ro-RO' : 'en-GB';
  const [detail, setDetail] = useState<Detail | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const from = startOfDayAgo(DAYS - 1);
    Promise.all([getClientCheckIns(client.id, from), getClientQuestionnaires(client.id), getClientInsights(client.id)])
      .then(([checkIns, questionnaires, insights]) => {
        if (!cancelled) setDetail({ from, checkIns, questionnaires, insights });
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [client.id]);

  const shortDate = (iso: string | Date) =>
    new Date(iso).toLocaleDateString(locale, { day: 'numeric', month: 'long' });

  // vremea fiecarei zile din banda (null = fara check-in)
  const byDay = detail ? groupByDay(detail.checkIns) : null;
  const days = detail
    ? Array.from({ length: DAYS }, (_, i) => {
        const date = addDays(detail.from, i);
        const list = byDay?.get(dayKey(date)) ?? [];
        return { date, weather: mainWeather(countWeathers(list)), count: list.length };
      })
    : [];

  // ultimul PHQ-9 la care a raspuns peste 0 la intrebarea 9
  const flagged = detail?.questionnaires.find((q) => q.needsSupport) ?? null;

  function period(label: string, energy: number | null, pleasantness: number | null, count: number) {
    const weather = energy === null || pleasantness === null || count === 0 ? null : weatherOf(energy, pleasantness);
    return (
      <div className="clients__tile" data-weather={weather ?? undefined}>
        <span className="clients__orb" aria-hidden="true" data-empty={weather ? undefined : 'true'} />
        <div>
          <p className="clients__label">{label}</p>
          {weather ? (
            <>
              <p className="clients__strong">{t('history.average').replace('{w}', t(WEATHER_TEXT[weather]))}</p>
              <p className="clients__muted">
                {count === 1 ? t('insights.countOne') : t('insights.count').replace('{n}', String(count))}
              </p>
            </>
          ) : (
            <p className="clients__muted">{t('insights.none')}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="clients__head">
        <button type="button" className="clients__back" onClick={onBack}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          {t('clients.back')}
        </button>
        <h2 className="clients__title clients__title--client">{client.name}</h2>
        <p className="clients__muted">{client.email}</p>
      </div>

      {loadError && <p className="clients__error" role="alert">{t('clients.loadError')}</p>}

      {detail && (
        <>
          {/* PHQ-9 intrebarea 9: primul lucru pe care il vede terapeutul */}
          {flagged && (
            <section className="clients__card clients__alert" role="note">
              <p className="clients__label">{t('clients.alertTitle')}</p>
              <p className="clients__text">
                {t('clients.alert').replace('{name}', client.name).replace('{date}', shortDate(flagged.takenAt))}
              </p>
            </section>
          )}

          {/* banda vremii: o bulina pe zi */}
          <section className="clients__card" aria-labelledby="client-weather">
            <p className="clients__label" id="client-weather">{t('clients.weather')}</p>
            <ol className="clients__strip">
              {days.map((d) => (
                <li
                  key={d.date.getTime()}
                  className="clients__day"
                  data-weather={d.weather ?? 'NONE'}
                  title={`${shortDate(d.date)}: ${d.weather ? t(WEATHER_TEXT[d.weather]) : t('clients.noCheckIn')}`}
                  aria-label={`${shortDate(d.date)}: ${d.weather ? t(WEATHER_TEXT[d.weather]) : t('clients.noCheckIn')}`}
                />
              ))}
            </ol>
            <div className="clients__strip-dates" aria-hidden="true">
              <span>{shortDate(detail.from)}</span>
              <span>{t('clients.today')}</span>
            </div>
            <ul className="clients__legend" aria-hidden="true">
              {WEATHERS.map((w) => (
                <li key={w} data-weather={w}>
                  <span className="clients__dot" />
                  {t(WEATHER_TEXT[w])}
                </li>
              ))}
            </ul>
          </section>

          {/* mediile pe 7 si 30 de zile */}
          <section className="clients__card">
            <div className="clients__tiles">
              {period(t('insights.week'), detail.insights.checkIn.avgEnergy7d, detail.insights.checkIn.avgPleasantness7d, detail.insights.checkIn.totalCheckIns7d)}
              {period(t('insights.month'), detail.insights.checkIn.avgEnergy30d, detail.insights.checkIn.avgPleasantness30d, detail.insights.checkIn.totalCheckIns30d)}
            </div>
          </section>

          {/* istoricul chestionarelor */}
          <section className="clients__card" aria-labelledby="client-quiz">
            <p className="clients__label" id="client-quiz">{t('clients.questionnaires')}</p>
            {detail.questionnaires.length === 0 ? (
              <p className="clients__muted">{t('clients.noQuestionnaires')}</p>
            ) : (
              <ul className="clients__quizzes">
                {detail.questionnaires.map((q) => (
                  <li key={q.id} className="clients__quiz" data-flagged={q.needsSupport ? 'true' : undefined}>
                    <span className="clients__strong">{t(q.type === 'PHQ9' ? 'quiz.phqButton' : 'quiz.gadButton')}</span>
                    <span className="clients__muted">
                      {t('insights.quiz')
                        .replace('{score}', String(q.score))
                        .replace('{max}', String(MAX_SCORE[q.type]))
                        .replace('{sev}', t(`quiz.sev.${q.severity}`))
                        .replace('{date}', shortDate(q.takenAt))}
                    </span>
                    {q.needsSupport && <span className="clients__flag">{t('clients.flag')}</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <p className="clients__privacy">{t('clients.privacy')}</p>
        </>
      )}
    </>
  );
}