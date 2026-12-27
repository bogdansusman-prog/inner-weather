import { useState, type FormEvent } from 'react';
import { register, type AccountType } from '../../api/auth';
import { ApiError } from '../../api/client';
import { useLanguage } from '../../i18n/LanguageContext';
import type { TextKey } from '../../i18n/en';
import type { Role } from './types';
import './login-card.css';

type Step = 'role' | 'details' | 'done';

const ROLES: { id: Role; title: TextKey; text: TextKey }[] = [
  { id: 'user', title: 'auth.roleUser', text: 'auth.roleUserHint' },
  { id: 'client', title: 'auth.roleClient', text: 'auth.roleClientHint' },
  { id: 'therapist', title: 'auth.roleTherapist', text: 'auth.roleTherapistHint' },
];

// rolul ales in interfata -> ce asteapta backend-ul
const ACCOUNT_TYPE: Record<Role, AccountType> = {
  user: 'USER',
  client: 'CLIENT',
  therapist: 'THERAPIST',
};

type Props = {
  onBack: () => void;       // inapoi la login
  onRegistered: () => void; // cont creat, intram in aplicatie
};

export default function RegisterCard({ onBack, onRegistered }: Props) {
  const { t } = useLanguage();
  // toate state-urile stau sus, inainte de orice "if ... return"
  const [step, setStep] = useState<Step>('role');
  const [role, setRole] = useState<Role | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [therapistCode, setTherapistCode] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [error, setError] = useState<TextKey | null>(null); // cheia, nu textul: se traduce si daca schimbi limba
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!role) return;

    // verificam in browser, inainte sa trimitem ceva la server
    if (password !== confirmPassword) {
      setError('auth.passwordsDiffer');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      await register({
        name,
        email,
        password,
        accountType: ACCOUNT_TYPE[role],
        therapistCode: role === 'client' ? therapistCode : undefined,
        licenseNumber: role === 'therapist' ? licenseNumber : undefined,
      });
      // terapeutul vede intai ecranul "in asteptare"; ceilalti intra direct
      if (role === 'therapist') setStep('done');
      else onRegistered();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError('auth.emailTaken');
      } else if (err instanceof ApiError && err.status === 400) {
        setError(role === 'client' ? 'auth.badCode' : 'auth.checkDetails');
      } else if (err instanceof ApiError && (err.status === 0 || err.status >= 500)) {
        setError('auth.offline');
      } else {
        setError('auth.genericError');
      }
    } finally {
      setLoading(false);
    }
  }

  if (step === 'role') {
    return (
      <div className="login-card">
        <h2 className="login-card__title">{t('auth.createTitle')}</h2>
        <p className="login-card__subtitle">{t('auth.createHint')}</p>

        {ROLES.map((r) => (
          <button
            key={r.id}
            type="button"
            className="role-option"
            data-selected={role === r.id}
            onClick={() => setRole(r.id)}
          >
            <strong>{t(r.title)}</strong>
            <span>{t(r.text)}</span>
          </button>
        ))}

        <button type="button" className="login-card__submit" disabled={!role} onClick={() => setStep('details')}>
          {t('auth.continue')}
        </button>

        <p className="login-card__footer">
          {t('auth.haveAccount')}{' '}
          <button type="button" className="login-card__link" onClick={onBack}>{t('auth.login')}</button>
        </p>
      </div>
    );
  }

  if (step === 'done') {
    return (
      <div className="login-card">
        <h2 className="login-card__title">{t('auth.thanks').replace('{name}', name)}</h2>
        <p className="login-card__subtitle">{t('auth.checkingLicense')}</p>
        <p className="login-card__info">
          {t('auth.checkingLicenseInfo')}
        </p>
        <button type="button" className="login-card__submit" onClick={onRegistered}>
          {t('auth.continue')}
        </button>
      </div>
    );
  }

  // pasul 'details'
  return (
    <form className="login-card" onSubmit={handleSubmit}>
      <h2 className="login-card__title">{t('auth.detailsTitle')}</h2>
      <p className="login-card__subtitle">{t('auth.detailsHint')}</p>

      <label className="login-card__field">
        <span>{t('auth.name')}</span>
        <input
          name="name"
          autoComplete="name"
          required
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>

      <label className="login-card__field">
        <span>{t('auth.email')}</span>
        <input
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>

      <label className="login-card__field">
        <span>{t('auth.password')}</span>
        <input
          type="password"
          name="password"
          autoComplete="new-password"
          placeholder={t('auth.passwordHint')}
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>

      <label className="login-card__field">
        <span>{t('auth.confirmPassword')}</span>
        <input
          type="password"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder={t('auth.confirmHint')}
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />
      </label>

      {role === 'client' && (
        <label className="login-card__field">
          <span>{t('auth.therapistCode')}</span>
          <input
            name="therapistCode"
            placeholder={t('auth.therapistCodeHint')}
            required
            maxLength={6}
            autoCapitalize="characters"
            value={therapistCode}
            onChange={(e) => setTherapistCode(e.target.value)}
          />
        </label>
      )}

      {role === 'therapist' && (
        <label className="login-card__field">
          <span>{t('auth.license')}</span>
          <input
            name="licenseNumber"
            required
            maxLength={50}
            value={licenseNumber}
            onChange={(e) => setLicenseNumber(e.target.value)}
          />
        </label>
      )}

      {error && <p className="login-card__error" role="alert">{t(error)}</p>}

      <button type="submit" className="login-card__submit" disabled={loading}>
        {loading ? t('auth.creating') : t('auth.create')}
      </button>

      <p className="login-card__footer">
        <button type="button" className="login-card__link" onClick={() => { setError(null); setStep('role'); }}>
          ← {t('auth.back')}
        </button>
      </p>
    </form>
  );
}