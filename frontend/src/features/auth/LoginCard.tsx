import { useState, type FormEvent } from 'react';
import { login } from '../../api/auth';
import { ApiError } from '../../api/client';
import { useLanguage } from '../../i18n/LanguageContext';
import type { TextKey } from '../../i18n/en';
import './login-card.css';

type Props = {
  onCreateAccount: () => void; // click pe "Create an account"
  onLoggedIn: () => void;      // login reusit
};

export default function LoginCard({ onCreateAccount, onLoggedIn }: Props) {
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<TextKey | null>(null); // cheia, nu textul: se traduce si daca schimbi limba
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [resetInfo, setResetInfo] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); // fara asta, browserul ar reincarca pagina
    setError(null);
    setLoading(true);

    try {
      await login(email, password);
      onLoggedIn();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError('auth.wrongLogin');
      } else if (err instanceof ApiError && (err.status === 0 || err.status >= 500)) {
        setError('auth.offline');
      } else {
        setError('auth.genericError');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="login-card" onSubmit={handleSubmit}>
      <h2 className="login-card__title">{t('auth.welcome')}</h2>
      <p className="login-card__subtitle">{t('auth.welcomeHint')}</p>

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

      <div className="login-card__field">
        <label htmlFor="password">{t('auth.password')}</label>
        <div className="login-card__password">
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            name="password"
            autoComplete="current-password"
            placeholder="••••••••"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            type="button"
            className="login-card__reveal"
            onClick={() => setShowPassword(!showPassword)}
            aria-pressed={showPassword}
            aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
          >
            {showPassword ? t('auth.hide') : t('auth.show')}
          </button>
        </div>
      </div>

      <div className="login-card__forgot">
        <button type="button" className="login-card__link" onClick={() => setResetInfo(true)}>
          {t('auth.forgot')}
        </button>
      </div>

      {resetInfo && (
        <p className="login-card__info">
          {t('auth.forgotInfo')}
        </p>
      )}

      {error && <p className="login-card__error" role="alert">{t(error)}</p>}

      <button type="submit" className="login-card__submit" disabled={loading}>
        {loading ? t('auth.loggingIn') : t('auth.login')}
      </button>

      <p className="login-card__footer">
        {t('auth.newHere')}{' '}
        <button type="button" className="login-card__link" onClick={onCreateAccount}>
          {t('auth.createAccount')}
        </button>
      </p>
    </form>
  );
}