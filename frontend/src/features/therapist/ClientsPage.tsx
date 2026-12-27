import { useEffect, useState } from 'react';
import type { Me } from '../../api/auth';
import {
  answerLinkRequest,
  getAlerts,
  getClients,
  getLinkRequests,
  markAlertSeen,
  type Alert,
  type ClientSummary,
  type LinkRequest,
} from '../../api/therapist';
import { useLanguage } from '../../i18n/LanguageContext';
import ClientDetail from './ClientDetail';
import './therapist.css';

type Props = {
  active: boolean; // pagina se vede acum; atunci reincarcam datele
  status: Me['therapistStatus'];
  inviteCode: string | null;
};

// ce a raspuns serverul: clientii, cererile care asteapta raspuns si alertele nevazute
type Data = { clients: ClientSummary[]; requests: LinkRequest[]; alerts: Alert[] };

// Pagina terapeutului: alertele, codul de invitatie, cererile noi si lista clientilor.
export default function ClientsPage({ active, status, inviteCode }: Props) {
  const { t, lang } = useLanguage();
  const locale = lang === 'ro' ? 'ro-RO' : 'en-GB';
  const [data, setData] = useState<Data | null>(null);
  const [loadError, setLoadError] = useState(false);
  // creste dupa ce raspundem la o cerere, ca sa reincarcam lista
  const [reload, setReload] = useState(0);
  const [selected, setSelected] = useState<ClientSummary | null>(null);
  const [answering, setAnswering] = useState<string | null>(null);
  const [answerError, setAnswerError] = useState(false);
  const [copied, setCopied] = useState(false);

  const approved = status === 'APPROVED';

  useEffect(() => {
    if (!active || !approved) return;
    let cancelled = false;
    Promise.all([getClients(), getLinkRequests(), getAlerts(true)])
      .then(([clients, links, alerts]) => {
        if (cancelled) return;
        setData({ clients, requests: links.filter((l) => l.status === 'PENDING'), alerts });
        setLoadError(false);
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [active, approved, reload]);

  async function answer(id: string, next: 'ACCEPTED' | 'REJECTED') {
    setAnswering(id);
    setAnswerError(false);
    try {
      await answerLinkRequest(id, next);
      setReload((r) => r + 1);
    } catch {
      setAnswerError(true);
    }
    setAnswering(null);
  }

  // alerta a fost vazuta: dispare din lista
  async function seen(id: string) {
    setAnswering(id);
    setAnswerError(false);
    try {
      await markAlertSeen(id);
      setReload((r) => r + 1);
    } catch {
      setAnswerError(true);
    }
    setAnswering(null);
  }

  // din alerta direct in fisa clientului
  function openClient(alert: Alert) {
    const known = data?.clients.find((c) => c.id === alert.clientId);
    setSelected(known ?? { id: alert.clientId, name: alert.clientName ?? '', email: '' });
  }

  async function copyCode() {
    if (!inviteCode) return;
    try {
      await navigator.clipboard.writeText(inviteCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // fara acces la clipboard: codul ramane oricum pe ecran
    }
  }

  // un client ales: aratam doar fisa lui
  if (selected) {
    return (
      <div className="clients">
        <ClientDetail client={selected} onBack={() => setSelected(null)} />
      </div>
    );
  }

  return (
    <div className="clients">
      <h2 className="clients__title">{t('clients.title')}</h2>

      {/* contul inca nu e aprobat de admin */}
      {!approved && (
        <section className="clients__card">
          <p className="clients__label">{t(status === 'REJECTED' ? 'clients.rejectedTitle' : 'clients.pendingTitle')}</p>
          <p className="clients__text">{t(status === 'REJECTED' ? 'clients.rejected' : 'clients.pending')}</p>
        </section>
      )}

      {approved && (
        <>
          {/* alertele nevazute: primul lucru de pe pagina */}
          {data && data.alerts.length > 0 && (
            <section className="clients__card clients__alerts" aria-labelledby="clients-alerts">
              <p className="clients__label" id="clients-alerts">
                {t('clients.alerts')}
                <span className="clients__badge">{data.alerts.length}</span>
              </p>
              <ul className="clients__requests">
                {data.alerts.map((a) => (
                  <li key={a.id} className="clients__request clients__alert-row" data-type={a.type}>
                    <span>
                      <span className="clients__strong">
                        {t(a.type === 'SELF_HARM' ? 'clients.alertSelfHarm' : 'clients.alertTalk').replace(
                          '{name}',
                          a.clientName ?? t('clients.aClient'),
                        )}
                      </span>
                      <span className="clients__muted clients__when">
                        {new Date(a.createdAt).toLocaleString(locale, {
                          day: 'numeric',
                          month: 'long',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </span>
                    <span className="clients__request-actions">
                      <button type="button" className="clients__button clients__button--main" onClick={() => openClient(a)}>
                        {t('clients.openClient')}
                      </button>
                      <button
                        type="button"
                        className="clients__link"
                        disabled={answering !== null}
                        onClick={() => seen(a.id)}
                      >
                        {t('clients.seen')}
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* codul pe care il dai clientilor */}
          {inviteCode && (
            <section className="clients__card clients__invite" aria-labelledby="clients-code">
              <div>
                <p className="clients__label" id="clients-code">{t('clients.code')}</p>
                <p className="clients__code">{inviteCode}</p>
                <p className="clients__muted">{t('clients.codeHint')}</p>
              </div>
              <button type="button" className="clients__button" onClick={copyCode}>
                {copied ? t('clients.copied') : t('clients.copy')}
              </button>
            </section>
          )}

          {loadError && <p className="clients__error" role="alert">{t('clients.loadError')}</p>}
          {answerError && data?.requests.length === 0 && (
            <p className="clients__error" role="alert">{t('clients.answerError')}</p>
          )}

          {/* cererile noi */}
          {data && data.requests.length > 0 && (
            <section className="clients__card" aria-labelledby="clients-requests">
              <p className="clients__label" id="clients-requests">{t('clients.requests')}</p>
              <ul className="clients__requests">
                {data.requests.map((r) => (
                  <li key={r.id} className="clients__request">
                    <span>
                      {r.clientName ? (
                        <>
                          <strong>{r.clientName}</strong> {t('clients.requestFrom')}
                          {r.clientEmail && <span className="clients__muted"> ({r.clientEmail})</span>}
                        </>
                      ) : (
                        t('clients.requestText')
                      )}
                      <span className="clients__muted">
                        {' · '}
                        {new Date(r.createdAt).toLocaleDateString(locale, { day: 'numeric', month: 'long' })}
                      </span>
                    </span>
                    <span className="clients__request-actions">
                      <button
                        type="button"
                        className="clients__button clients__button--main"
                        disabled={answering !== null}
                        onClick={() => answer(r.id, 'ACCEPTED')}
                      >
                        {t('clients.accept')}
                      </button>
                      <button
                        type="button"
                        className="clients__link"
                        disabled={answering !== null}
                        onClick={() => answer(r.id, 'REJECTED')}
                      >
                        {t('clients.decline')}
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
              {answerError && <p className="clients__error" role="alert">{t('clients.answerError')}</p>}
            </section>
          )}

          {/* lista clientilor */}
          {data && (
            <section className="clients__card" aria-labelledby="clients-list">
              <p className="clients__label" id="clients-list">{t('clients.list')}</p>
              {data.clients.length === 0 ? (
                <p className="clients__muted">{t('clients.empty')}</p>
              ) : (
                <ul className="clients__list">
                  {data.clients.map((c) => (
                    <li key={c.id}>
                      <button type="button" className="clients__client" onClick={() => setSelected(c)}>
                        <span className="clients__initial" aria-hidden="true">
                          {c.name.trim().charAt(0).toUpperCase()}
                        </span>
                        <span className="clients__who">
                          <span className="clients__name">{c.name}</span>
                          <span className="clients__muted">{c.email}</span>
                        </span>
                        <svg className="clients__chevron" viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}