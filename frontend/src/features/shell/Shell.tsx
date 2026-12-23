import { useEffect, useState } from 'react';
import { getMe, toProfile, updateMe, type Me, type Profile } from '../../api/auth';
import { getCheckIns, startOfToday, type CheckIn, type Weather } from '../../api/checkins';
import { ApiError } from '../../api/client';
import { useLanguage } from '../../i18n/LanguageContext';
import type { TextKey } from '../../i18n/en';
import Stars from '../../sky/Stars';
import BreathePage from '../breathe/BreathePage';
import CheckInPage from '../checkin/CheckInPage';
import ThankYou from '../checkin/ThankYou';
import HistoryPage from '../history/HistoryPage';
import HomePage from '../home/HomePage';
import JournalPage from '../journal/JournalPage';
import { readSavedAvatars } from '../profile/avatars';
import ClientsPage from '../therapist/ClientsPage';
import Comet from './Comet';
import SkyScene from './SkyScene';
import TopBar from './TopBar';
import { PAGE_MS, usePageNav } from './usePageNav';
import './shell.css';

type Page = { id: string; label: TextKey };

// paginile aplicatiei, in ordinea in care apar la scroll
const PAGES: Page[] = [
  { id: 'checkin', label: 'nav.checkin' },
  { id: 'home', label: 'nav.home' },
  { id: 'history', label: 'nav.history' },
  { id: 'journal', label: 'nav.journal' },
  { id: 'games', label: 'nav.games' },
];
// terapeutii au in plus pagina cu clientii, la final (ca o dimineata noua)
const THERAPIST_PAGES: Page[] = [...PAGES, { id: 'clients', label: 'nav.clients' }];
const CHECKIN = 0;
const HOME = 1;
const HISTORY = 2;
const JOURNAL = 3;
const GAMES = 4;
const CLIENTS = 5;

// dupa check-in-ul zilnic, cat asteptam inainte sa mergem pe Home
const AFTER_SAVE_MS = 1400;
// cat sta multumirea pe ecran; ramane si cat trecem pe Home
const THANKS_MS = 3000;

// ce stim despre contul de terapeut (null = nu e terapeut)
type Therapist = { status: Me['therapistStatus']; inviteCode: string | null };

// cate milisecunde mai sunt pana la miezul noptii
function msUntilMidnight() {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return midnight.getTime() - now.getTime();
}

// Avatarul se tinea inainte doar in browser. Daca serverul nu are inca unul,
// il urcam pe cel vechi, ca sa nu-l piarda nimeni.
async function withSavedAvatar(me: Me): Promise<Me> {
  const local = me.avatar ? null : readSavedAvatars()[me.email];
  if (!local) return me;
  try {
    return await updateMe({ avatar: local });
  } catch {
    return me;
  }
}

type Props = {
  onLogout: () => void;
};

export default function Shell({ onLogout }: Props) {
  // numele, emailul, avatarul si reamintirea; null cat timp intrebam serverul
  const [profile, setProfile] = useState<Profile | null>(null);
  // undefined = inca intrebam serverul, null = nu e terapeut
  const [therapist, setTherapist] = useState<Therapist | null | undefined>(undefined);
  // check-in-ul zilnic: undefined = inca intrebam serverul, null = nu s-a facut azi
  const [today, setToday] = useState<CheckIn | null | undefined>(undefined);
  // creste la fiecare miez de noapte, ca sa intrebam din nou serverul
  const [day, setDay] = useState(0);

  // profilul pentru avatar si meniu, si daca e terapeut; daca token-ul a expirat, iesim din cont
  useEffect(() => {
    getMe()
      .then(withSavedAvatar)
      .then((me) => {
        setProfile(toProfile(me));
        setTherapist(me.role === 'THERAPIST' ? { status: me.therapistStatus, inviteCode: me.inviteCode } : null);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) onLogout();
        else setTherapist(null); // serverul nu raspunde: aratam paginile obisnuite
      });
  }, [onLogout]);

  // s-a facut azi check-in? Intrebam serverul, deci ramane valabil si dupa logout
  // sau de pe alt dispozitiv. Primul check-in de azi e cel zilnic.
  useEffect(() => {
    let cancelled = false;
    getCheckIns(startOfToday())
      .then((list) => {
        if (!cancelled) setToday(list[0] ?? null);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) onLogout();
        else setToday(null); // serverul nu raspunde: lasam check-in-ul deschis
      });
    return () => {
      cancelled = true;
    };
  }, [day, onLogout]);

  // la miezul noptii incepe o zi noua
  useEffect(() => {
    const timer = setTimeout(() => setDay((d) => d + 1), msUntilMidnight() + 1000);
    return () => clearTimeout(timer);
  }, [day]);

  // pana aflam raspunsurile, aratam doar cerul si bara de sus
  if (today === undefined || therapist === undefined) {
    return (
      <div className="shell" data-page="home">
        <div className="shell__sky" aria-hidden="true" />
        <TopBar profile={profile} onProfileChange={setProfile} onLogout={onLogout} />
      </div>
    );
  }

  return (
    <ShellPages
      profile={profile}
      onProfileChange={setProfile}
      therapist={therapist}
      today={today}
      onCheckedIn={setToday}
      onLogout={onLogout}
    />
  );
}

type PagesProps = {
  profile: Profile | null;
  onProfileChange: (profile: Profile) => void;
  therapist: Therapist | null;
  today: CheckIn | null;
  onCheckedIn: (checkIn: CheckIn) => void;
  onLogout: () => void;
};

// Paginile propriu-zise. Pornim pe Check-in doar daca nu s-a facut azi.
function ShellPages({ profile, onProfileChange, therapist, today, onCheckedIn, onLogout }: PagesProps) {
  const { t } = useLanguage();
  const pages = therapist ? THERAPIST_PAGES : PAGES;
  const { index, goTo, handlers } = usePageNav(pages.length, today ? HOME : CHECKIN);
  // vremea check-in-ului zilnic abia salvat: cat timp e setata, aratam multumirea
  const [thanks, setThanks] = useState<Weather | null>(null);

  // dupa check-in-ul zilnic: multumirea apare, iar dupa cateva clipe mergem singuri pe Home
  function handleSaved(checkIn: CheckIn) {
    setThanks(checkIn.weather);
    window.setTimeout(() => setThanks(null), THANKS_MS);
    window.setTimeout(() => {
      onCheckedIn(checkIn);
      goTo(HOME);
    }, AFTER_SAVE_MS);
  }

  // un check-in adaugat din Home: daca e primul de azi, el e cel zilnic
  function handleAdded(checkIn: CheckIn) {
    if (!today) onCheckedIn(checkIn);
  }

  return (
    <div className="shell" data-page={pages[index].id} {...handlers}>
      {/* cerul se schimba de la o pagina la alta, ca o zi intreaga */}
      <div className="shell__sky" aria-hidden="true">
        <div className="shell__stars">
          <Stars />
        </div>
        {/* soarele / luna, norii si vremea de azi */}
        <SkyScene weather={today?.weather ?? null} />
      </div>
      <Comet page={index} />

      <TopBar profile={profile} onProfileChange={onProfileChange} onLogout={onLogout} />

      <ul className="shell__chapters">
        {pages.map((page, i) => (
          <li key={page.id}>
            <button
              type="button"
              className="shell__chapter"
              aria-current={i === index}
              onClick={() => goTo(i)}
            >
              {t(page.label)}
            </button>
          </li>
        ))}
      </ul>

      {/* banda cu toate paginile; o mutam in sus cu cate un ecran */}
      <div
        className="shell__track"
        style={{ translate: `0 ${-index * 100}dvh`, transitionDuration: `${PAGE_MS}ms` }}
      >
        {pages.map((page, i) => (
          // inert: paginile care nu se vad nu pot primi focus sau click
          <section key={page.id} id={page.id} className="shell__page" inert={i !== index}>
            {page.id === 'checkin' ? (
              // key: o zi noua (sau un check-in nou) porneste pagina de la zero
              <CheckInPage key={today?.id ?? 'open'} today={today} onSaved={handleSaved} />
            ) : page.id === 'home' ? (
              // key: dupa check-in-ul zilnic, Home se reincarca cu el
              <HomePage key={today?.id ?? 'open'} name={profile?.name ?? null} onAdded={handleAdded} />
            ) : page.id === 'history' ? (
              // active: cand ajungi pe pagina, reincarcam datele (poate ai adaugat check-in-uri)
              <HistoryPage active={i === HISTORY && index === HISTORY} />
            ) : page.id === 'journal' ? (
              // active: cand ajungi pe pagina, reincarcam intrarile
              <JournalPage active={index === JOURNAL} />
            ) : page.id === 'games' ? (
              // key: cand pleci de pe pagina, sesiunea se opreste si data viitoare pornesti de la alegere
              <BreathePage key={index === GAMES ? 'active' : 'idle'} />
            ) : page.id === 'clients' && therapist ? (
              // active: cand ajungi pe pagina, reincarcam clientii si cererile
              <ClientsPage active={index === CLIENTS} status={therapist.status} inviteCode={therapist.inviteCode} />
            ) : (
              <h2 className="shell__placeholder">{t(page.label)}</h2>
            )}
          </section>
        ))}
      </div>

      {thanks && <ThankYou weather={thanks} durationMs={THANKS_MS} />}
    </div>
  );
}