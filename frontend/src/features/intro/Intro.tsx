import { useEffect, useRef, useState } from 'react';
import { useLanguage, type Lang } from '../../i18n/LanguageContext';
import RegisterCard from '../auth/RegisterCard';
import Stars from '../../sky/Stars';
import Clouds from '../../sky/Clouds';
import Rain from '../../sky/Rain';
import CometTail from '../../sky/CometTail';
import LoginCard from '../auth/LoginCard';
import { journeyKeyframes } from './journeyPath';
import './intro.css';

// Actele intro-ului, in ordine
// 'enter' = trecerea de dupa login spre aplicatie (nu face parte din secventa automata)
type Phase = 'drop' | 'waiting' | 'storm' | 'journey' | 'login' | 'enter';
const ORDER: Phase[] = ['drop', 'waiting', 'storm', 'journey', 'login'];

// Cat sta fiecare act inainte sa treaca singur la urmatorul (ms).
// null = asteapta o actiune (click pe Begin / login)
// Durata Actului 3; trebuie sa fie aceeasi cu cea din intro.css (4s)
const JOURNEY_MS = 4000;

const DURATION: Record<Phase, number | null> = {
  drop: 2500,
  waiting: null,
  storm: 2800,
  journey: JOURNEY_MS,
  login: null,
  enter: null,
};

// Cat dureaza trecerea de dupa login; trebuie sa fie aceeasi cu cea din intro.css (1.4s)
const ENTER_MS = 1400;

// Culorile curcubeului, de la exterior spre interior
const RAINBOW = ['#f78fb3', '#ffb38a', '#ffc857', '#7ddcc0', '#7fd1f5', '#a29bfe'];

// Un arc de curcubeu: semicerc cu centrul jos, la mijloc
function rainbowArc(i: number) {
  const r = 420 - i * 24;
  return `M ${500 - r} 500 A ${r} ${r} 0 0 1 ${500 + r} 500`;
}

const SEEN_KEY = 'inner-weather:intro-seen';

// De unde incepe intro-ul: complet la prima vizita, direct la login dupa.
// In dezvoltare (npm run dev) il aratam mereu complet, ca sa-l putem testa.
function startPhase(): Phase {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'login';
    if (!import.meta.env.DEV && localStorage.getItem(SEEN_KEY)) return 'login';
  } catch {
    // fara localStorage (ex. fereastra privata): aratam intro-ul complet
  }
  return 'drop';
}

type Props = {
  onLoggedIn: () => void; // ce se intampla dupa un login reusit
};

export default function Intro({ onLoggedIn }: Props) {
  const { t, lang, setLang } = useLanguage();
  const [phase, setPhase] = useState<Phase>(startPhase);

  // true in cele 0.6s dintre click pe Begin si inceputul furtunii
  const [leaving, setLeaving] = useState(false);

  // ce card arata ecranul de login: autentificare sau cont nou
  const [authView, setAuthView] = useState<'login' | 'register'>('login');

  // Punctul: il miscam din cod in Actul 3, pe o curba lina
  const dotRef = useRef<HTMLSpanElement>(null);

  // Dupa click: punctul se incarca, camera porneste, apoi intram in furtuna
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => {
      setLeaving(false);
      setPhase('storm');
    }, 600);
    return () => clearTimeout(timer);
  }, [leaving]);

  // Cand se schimba actul, pornim un cronometru spre actul urmator
  useEffect(() => {
    const ms = DURATION[phase];
    if (ms === null) return;

    const timer = setTimeout(() => {
      const next = ORDER[ORDER.indexOf(phase) + 1];
      if (next) setPhase(next);
    }, ms);

    return () => clearTimeout(timer);
  }, [phase]);

  // Actul 3: punctul aluneca pe harta fara opriri (Web Animations API).
  // CSS nu poate calcula o curba, asa ca generam cadrele in journeyPath.ts.
  useEffect(() => {
    if (phase !== 'journey') return;
    const dot = dotRef.current;
    if (!dot || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const animation = dot.animate(journeyKeyframes(window.innerWidth, window.innerHeight), {
      duration: JOURNEY_MS,
      fill: 'forwards',
    });

    // la schimbarea actului oprim animatia, ca CSS-ul sa preia punctul de unde a ramas
    return () => animation.cancel();
  }, [phase]);

  // Dupa login: lasam trecerea sa se termine, apoi intram in aplicatie
  useEffect(() => {
    if (phase !== 'enter') return;
    const timer = setTimeout(onLoggedIn, ENTER_MS);
    return () => clearTimeout(timer);
  }, [phase, onLoggedIn]);

  // Login reusit: in loc sa sarim direct in aplicatie, camera mai urca o data
  function handleLoggedIn() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onLoggedIn();
    } else {
      setPhase('enter');
    }
  }

  // Am ajuns la login: data viitoare sarim direct aici
  useEffect(() => {
    if (phase !== 'login') return;
    try {
      localStorage.setItem(SEEN_KEY, '1');
    } catch {
      // nu e grav: intro-ul va rula din nou data viitoare
    }
  }, [phase]);

  // Noaptea -> norii -> furtuna
  const inWorld = phase === 'drop' || phase === 'waiting' || phase === 'storm';
  // Cerul care se insenineaza in trecere si ramane senin la login
  const inDay = phase === 'journey' || phase === 'login' || phase === 'enter';
  // Cardul de login ramane pe ecran si in trecerea de dupa login, ca sa se poata strange
  const showAuth = phase === 'login' || phase === 'enter';

  return (
    <div className="intro" data-phase={phase} data-leaving={leaving} data-auth={authView}>
      {/* Fundalul negru de la inceput */}
      <div className="intro__sky intro__sky--drop" data-active={phase === 'drop'} />

      {/* Lumea prin care urcam: furtuna sus, norii la mijloc, noaptea jos */}
      <div className="intro__world">
        <section className="intro__world-storm">
          <Clouds tone="storm" />
        </section>

        <section className="intro__world-bank">
          <Clouds tone="fog" />
        </section>

        <section className="intro__world-night">
          <Stars />

          {inWorld && (
            <div className="intro__brand">
              <h1>Inner Weather</h1>
              <p>{t('intro.tagline')}</p>
            </div>
          )}

          {phase === 'waiting' && (
            <button className="intro__begin" onClick={() => setLeaving(true)} disabled={leaving} autoFocus>
              {t('intro.begin')}
            </button>
          )}
        </section>
      </div>

      {/* Ziua: straturi de cer care apar unul peste altul pe masura ce punctul trece */}
      <div className="intro__day" data-active={inDay} aria-hidden="true">
        {/* un singur cer ale carui culori se transforma continuu */}
        <div className="intro__day-sky" />
        <div className="intro__haze" />
        <div className="intro__day-clouds">
          <Clouds tone="calm" />
        </div>
        <div className="intro__sun" />
        <svg className="intro__rainbow" viewBox="0 0 1000 500" preserveAspectRatio="xMidYMax meet">
          {RAINBOW.map((color, i) => (
            <path key={color} d={rainbowArc(i)} stroke={color} pathLength={1} style={{ animationDelay: `${i * 0.04}s` }} />
          ))}
        </svg>
      </div>

      {/* Fulgerul: lumina pe tot cerul + trasnetul */}
      {phase === 'storm' && (
        <>
          <span className="intro__lightning" />
          <svg className="intro__bolt" viewBox="0 0 200 350" aria-hidden="true">
            <polyline points="120,0 95,90 130,95 85,210 120,215 70,350" />
          </svg>
        </>
      )}

      {/* Ploaia incepe in furtuna si se opreste in trecere */}
      {(phase === 'storm' || phase === 'journey') && <Rain className="intro__rain" />}

      {/* Harta starilor: doua axe si patru vremi, punctul trece prin toate */}
      {inDay && (
        <div className="intro__map" aria-hidden="true">
          <span className="intro__axis intro__axis--x" />
          <span className="intro__axis intro__axis--y" />
          <span className="intro__axis-label intro__axis-label--energy">{t('intro.energy')}</span>
          <span className="intro__axis-label intro__axis-label--pleasant">{t('intro.pleasant')}</span>
          <span className="intro__word intro__word--stormy">{t('weather.stormy')}</span>
          <span className="intro__word intro__word--foggy">{t('weather.foggy')}</span>
          <span className="intro__word intro__word--calm">{t('weather.calm')}</span>
          <span className="intro__word intro__word--sunny">{t('weather.sunny')}</span>
        </div>
      )}

      {/* Undele apar doar in momentul impactului */}
      {phase === 'drop' && (
        <>
          <span className="intro__ripple intro__ripple--1" />
          <span className="intro__ripple intro__ripple--2" />
          <span className="intro__ripple intro__ripple--3" />
        </>
      )}

      {/* Punctul (tu): cade, respira, urca, traverseaza harta si devine cardul de login */}
      {/* coada de cometa care urmareste punctul */}
      <CometTail target={dotRef} className="intro__tail" />
      <span className="intro__drop" ref={dotRef} />

      {/* Actul 4: cardul de login creste din punct */}
      {showAuth && (
        <div className="intro__login">
          <p className="intro__slogan">{t('intro.slogan')}</p>
          {authView === 'login'
            ? <LoginCard onCreateAccount={() => setAuthView('register')} onLoggedIn={handleLoggedIn} />
            : <RegisterCard onBack={() => setAuthView('login')} onRegistered={handleLoggedIn} />}
        </div>
      )}

      {!showAuth && (
        <button className="intro__skip" onClick={() => setPhase('login')}>
          {t('intro.skip')}
        </button>
      )}

      {/* limba se poate alege inca de la inceput, inainte de cont */}
      <div className="intro__lang" role="group" aria-label={t('settings.language')}>
        {(['en', 'ro'] as Lang[]).map((l) => (
          <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}>
            {l.toUpperCase()}
          </button>
        ))}
      </div>
    </div>
  );
}
