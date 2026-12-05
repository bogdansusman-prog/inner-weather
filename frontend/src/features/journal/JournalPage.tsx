import { useEffect, useState } from 'react';
import { createEntry, deleteEntry, getJournal, updateEntry, type JournalEntry } from '../../api/journal';
import { ApiError } from '../../api/client';
import { useLanguage } from '../../i18n/LanguageContext';
import './journal.css';

// cat din text aratam in lista
const PREVIEW_CHARS = 160;
// titlul are maxim 255 de caractere in backend
const TITLE_MAX = 255;

type Props = {
  active: boolean; // pagina se vede acum; atunci reincarcam lista
};

// ce se vede: lista sau o intrare deschisa (null = intrare noua)
type View = { kind: 'list' } | { kind: 'edit'; entry: JournalEntry | null };

// Jurnalul: un loc privat pentru ganduri. Criptat pe server; terapeutul nu il vede.
export default function JournalPage({ active }: Props) {
  const { t } = useLanguage();
  const [entries, setEntries] = useState<JournalEntry[] | null>(null); // null = se incarca
  const [loadError, setLoadError] = useState(false);
  const [view, setView] = useState<View>({ kind: 'list' });

  // cand ajungi pe pagina, reincarcam lista (poate ai scris de pe alt dispozitiv)
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    getJournal()
      .then((list) => {
        if (cancelled) return;
        setEntries(list);
        setLoadError(false);
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [active]);

  // dupa salvare: intrarea noua sau modificata ajunge in lista, cele mai noi primele
  function handleSaved(saved: JournalEntry) {
    setEntries((list) =>
      [saved, ...(list ?? []).filter((e) => e.id !== saved.id)].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    );
    setView({ kind: 'list' });
  }

  function handleDeleted(id: string) {
    setEntries((list) => (list ?? []).filter((e) => e.id !== id));
    setView({ kind: 'list' });
  }

  if (view.kind === 'edit') {
    return (
      <div className="journal">
        <JournalEditor
          // key: alta intrare = editor nou, de la zero
          key={view.entry?.id ?? 'new'}
          entry={view.entry}
          onBack={() => setView({ kind: 'list' })}
          onSaved={handleSaved}
          onDeleted={handleDeleted}
        />
      </div>
    );
  }

  return (
    <div className="journal">
      <h2 className="journal__title">{t('journal.title')}</h2>

      <section className="journal__card">
        <p className="journal__intro">{t('journal.intro')}</p>
        <button type="button" className="journal__new" onClick={() => setView({ kind: 'edit', entry: null })}>
          {t('journal.new')}
        </button>
      </section>

      {loadError ? (
        <p className="journal__muted">{t('journal.loadError')}</p>
      ) : entries === null ? null : entries.length === 0 ? (
        <p className="journal__muted">{t('journal.empty')}</p>
      ) : (
        <ul className="journal__list">
          {entries.map((entry) => (
            <li key={entry.id}>
              <button type="button" className="journal__entry" onClick={() => setView({ kind: 'edit', entry })}>
                <span className="journal__entry-title">{entry.title}</span>
                <EntryDate entry={entry} />
                <span className="journal__entry-preview">
                  {entry.body.length > PREVIEW_CHARS ? `${entry.body.slice(0, PREVIEW_CHARS).trimEnd()}…` : entry.body}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// data intrarii, si "modificat" daca a fost schimbata dupa
function EntryDate({ entry }: { entry: JournalEntry }) {
  const { t, lang } = useLanguage();
  const locale = lang === 'ro' ? 'ro-RO' : 'en-GB';
  const date = new Date(entry.createdAt);
  const edited = entry.updatedAt.slice(0, 16) !== entry.createdAt.slice(0, 16);
  return (
    <span className="journal__entry-date">
      {date.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}
      {' · '}
      {date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
      {edited && ` · ${t('journal.edited')}`}
    </span>
  );
}

type EditorProps = {
  entry: JournalEntry | null; // null = intrare noua
  onBack: () => void;
  onSaved: (entry: JournalEntry) => void;
  onDeleted: (id: string) => void;
};

// Scrierea sau modificarea unei intrari, plus stergerea (cu confirmare).
function JournalEditor({ entry, onBack, onSaved, onDeleted }: EditorProps) {
  const { t } = useLanguage();
  const [title, setTitle] = useState(entry?.title ?? '');
  const [body, setBody] = useState(entry?.body ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const canSave = title.trim() !== '' && body.trim() !== '' && !busy;

  // mesajul de eroare: serverul nu raspunde, sau altceva
  function errorText(err: unknown) {
    return err instanceof ApiError && (err.status === 0 || err.status >= 500) ? t('checkin.offline') : t('journal.saveError');
  }

  async function handleSave() {
    if (!canSave) return;
    setBusy(true);
    setError(null);
    try {
      const saved = entry
        ? await updateEntry(entry.id, title.trim(), body)
        : await createEntry(title.trim(), body);
      onSaved(saved);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!entry) return;
    setBusy(true);
    setError(null);
    try {
      await deleteEntry(entry.id);
      onDeleted(entry.id);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
      setConfirmDelete(false);
    }
  }

  return (
    <section className="journal__card journal__editor" aria-labelledby="journal-editor-title">
      <h2 className="journal__editor-heading" id="journal-editor-title">
        {entry ? entry.title : t('journal.new')}
      </h2>

      <label className="journal__label" htmlFor="journal-entry-title">{t('journal.titleLabel')}</label>
      <input
        id="journal-entry-title"
        className="journal__input"
        value={title}
        maxLength={TITLE_MAX}
        onChange={(e) => setTitle(e.target.value)}
      />

      <label className="journal__label" htmlFor="journal-entry-body">{t('journal.bodyLabel')}</label>
      <textarea
        id="journal-entry-body"
        className="journal__input journal__body"
        rows={10}
        value={body}
        onChange={(e) => setBody(e.target.value)}
      />

      {error && <p className="journal__error" role="alert">{error}</p>}

      {confirmDelete ? (
        <div className="journal__confirm" role="group" aria-label={t('journal.confirmDelete')}>
          <p>{t('journal.confirmDelete')}</p>
          <div className="journal__actions">
            <button type="button" className="journal__button journal__button--danger" disabled={busy} onClick={handleDelete}>
              {t('journal.confirmYes')}
            </button>
            <button type="button" className="journal__button" onClick={() => setConfirmDelete(false)}>
              {t('journal.confirmNo')}
            </button>
          </div>
        </div>
      ) : (
        <div className="journal__actions">
          <button type="button" className="journal__new" disabled={!canSave} onClick={handleSave}>
            {busy ? t('journal.saving') : t('journal.save')}
          </button>
          <button type="button" className="journal__button" onClick={onBack}>
            {t('journal.back')}
          </button>
          {entry && (
            <button type="button" className="journal__link" onClick={() => setConfirmDelete(true)}>
              {t('journal.delete')}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
