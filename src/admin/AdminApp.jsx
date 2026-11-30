import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import './admin.css';
import { rpc } from '../lib/api.js';
import { applyBranding } from '../lib/branding.js';
import StudentsSection from './StudentsSection.jsx';
import TimetableEditor from './TimetableEditor.jsx';
import SubstitutionsSection from './SubstitutionsSection.jsx';
import SettingsSection from './SettingsSection.jsx';
import Dashboard from './Dashboard.jsx';
import { CrudSection } from './Crud.jsx';
import { CRUD_CONFIGS } from './configs.jsx';

const Ctx = createContext(null);
export const useAdmin = () => useContext(Ctx);

const NAV = [
  { sec: 'Allgemein' },
  { id: 'dash', label: 'Übersicht', icon: '◎' },
  { id: 'students', label: 'Schüler & Zugänge', icon: '👤', count: 'students' },
  { sec: 'Unterricht' },
  { id: 'timetable', label: 'Stundenpläne', icon: '▦', count: 'lessons' },
  { id: 'subs', label: 'Vertretung & Entfall', icon: '⇄', count: 'lesson_changes' },
  { id: 'periods', label: 'Zeitraster', icon: '◷', count: 'periods' },
  { id: 'subjects', label: 'Fächer', icon: '◆', count: 'subjects' },
  { id: 'teachers', label: 'Lehrer', icon: '☺', count: 'teachers' },
  { id: 'rooms', label: 'Räume', icon: '⌂', count: 'rooms' },
  { sec: 'Kommunikation' },
  { id: 'announcements', label: 'Tagesnachrichten', icon: '📣', count: 'announcements' },
  { id: 'messages', label: 'Mitteilungen', icon: '✉', count: 'messages' },
  { sec: 'Schüler-Daten' },
  { id: 'exams', label: 'Termine & Klausuren', icon: '✎', count: 'exams' },
  { id: 'absences', label: 'Abwesenheiten / Fehlstunden', icon: '✚', count: 'absences' },
  { id: 'office_hours', label: 'Sprechstunden', icon: '☏', count: 'office_hours' },
  { id: 'calendar_events', label: 'Schuljahreskalender', icon: '▤', count: 'calendar_events' },
  { sec: 'App' },
  { id: 'news', label: 'Was gibt es Neues', icon: '★', count: 'news' },
  { id: 'settings', label: 'Einstellungen & Logo', icon: '⚙' },
];

function AdminLogin({ onLogin }) {
  const [u, setU] = useState('admin');
  const [p, setP] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const r = await rpc('admin_login', { p_username: u, p_password: p });
      onLogin(r.token);
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={submit}>
        <h1>Admin-Panel</h1>
        <p className="muted" style={{ marginTop: 0 }}>Bitte anmelden</p>
        {err && <div className="alert err">{err}</div>}
        <label className="fl">Benutzername</label>
        <input className="inp" value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" />
        <div style={{ height: 12 }} />
        <label className="fl">Passwort</label>
        <input className="inp" type="password" value={p} onChange={(e) => setP(e.target.value)} autoComplete="current-password" autoFocus />
        <div style={{ height: 18 }} />
        <button className="btn primary" style={{ width: '100%', justifyContent: 'center' }} disabled={busy}>
          {busy ? 'Anmelden …' : 'Anmelden'}
        </button>
      </form>
    </div>
  );
}

export default function AdminApp() {
  const [token, setToken] = useState(() => {
    try {
      return localStorage.getItem('sp_admin_token');
    } catch {
      return null;
    }
  });
  const [db, setDb] = useState(null);
  const [section, setSection] = useState(() => (window.location.hash || '#dash').slice(1));
  const [navOpen, setNavOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const logout = useCallback(() => {
    try {
      localStorage.removeItem('sp_admin_token');
    } catch {
      /* ignorieren */
    }
    setToken(null);
    setDb(null);
  }, []);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const d = await rpc('admin_all', { p_token: token });
      setDb(d);
      applyBranding(d.settings);
      document.title = 'Admin – ' + (d.settings?.app_name || 'Stundenplan');
    } catch (e) {
      if (e.code === 'NOT_AUTHENTICATED') logout();
      else setToast({ err: e.message });
    }
  }, [token, logout]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (window.location.hash.slice(1) !== section) window.location.hash = section;
  }, [section]);

  useEffect(() => {
    const onHash = () => setSection((window.location.hash || '#dash').slice(1));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const save = useCallback(
    async (table, row) => {
      const saved = await rpc('admin_upsert', { p_token: token, p_table: table, p_row: row });
      setDb((d) => {
        const list = d[table] || [];
        const exists = list.some((x) => x.id === saved.id);
        return { ...d, [table]: exists ? list.map((x) => (x.id === saved.id ? saved : x)) : [...list, saved] };
      });
      return saved;
    },
    [token]
  );

  const remove = useCallback(
    async (table, id) => {
      await rpc('admin_delete', { p_token: token, p_table: table, p_id: id });
      setDb((d) => {
        const next = { ...d, [table]: d[table].filter((x) => x.id !== id) };
        if (table === 'lessons') next.lesson_changes = d.lesson_changes.filter((c) => c.lesson_id !== id);
        return next;
      });
    },
    [token]
  );

  const saveSettings = useCallback(
    async (data) => {
      const s = await rpc('admin_save_settings', { p_token: token, p_data: data });
      setDb((d) => ({ ...d, settings: s }));
      applyBranding(s);
      return s;
    },
    [token]
  );

  if (!token) {
    return (
      <AdminLogin
        onLogin={(t) => {
          try {
            localStorage.setItem('sp_admin_token', t);
          } catch {
            /* ignorieren */
          }
          setToken(t);
        }}
      />
    );
  }
  if (!db) return <div className="login-wrap muted">Lade Daten …</div>;

  const ctx = {
    db, token, save, remove, saveSettings, reload: load,
    notify: (msg) => setToast({ ok: msg }),
    fail: (msg) => setToast({ err: msg }),
    go: setSection,
  };

  let content;
  if (section === 'dash') content = <Dashboard />;
  else if (section === 'students') content = <StudentsSection />;
  else if (section === 'timetable') content = <TimetableEditor />;
  else if (section === 'subs') content = <SubstitutionsSection />;
  else if (section === 'settings') content = <SettingsSection />;
  else if (CRUD_CONFIGS[section]) content = <CrudSection key={section} config={CRUD_CONFIGS[section]} />;
  else content = <Dashboard />;

  const s = db.settings || {};
  return (
    <Ctx.Provider value={ctx}>
      <div className="adm">
        <div className="adm-mobile-top">
          <button onClick={() => setNavOpen(true)} aria-label="Menü">☰</button>
          <b>Admin – {s.app_name}</b>
        </div>
        {navOpen && <div className="modal-bg" style={{ zIndex: 85 }} onClick={() => setNavOpen(false)} />}
        <aside className={'adm-side' + (navOpen ? ' open' : '')}>
          <div className="adm-brand">
            {s.logo ? <img src={s.logo} alt="" /> : <div className="ph">▦</div>}
            <div>
              {s.app_name || 'Stundenplan'}
              <small>{s.school_name}</small>
            </div>
          </div>
          <nav className="adm-nav">
            {NAV.map((n, i) =>
              n.sec ? (
                <div key={i} className="sec">{n.sec}</div>
              ) : (
                <button
                  key={n.id}
                  className={section === n.id ? 'on' : ''}
                  onClick={() => {
                    setSection(n.id);
                    setNavOpen(false);
                  }}
                >
                  <span style={{ width: 18, textAlign: 'center' }}>{n.icon}</span>
                  {n.label}
                  {n.count && <span className="cnt">{(db[n.count] || []).length}</span>}
                </button>
              )
            )}
          </nav>
          <div className="foot">
            <a href="/" target="_blank" rel="noreferrer">App öffnen</a>
            <button onClick={load}>Neu laden</button>
            <button onClick={logout}>Abmelden</button>
          </div>
        </aside>
        <main className="adm-main">{content}</main>
      </div>
      {toast && (
        <div
          className={'alert ' + (toast.err ? 'err' : 'ok')}
          style={{ position: 'fixed', bottom: 20, right: 20, zIndex: 200, boxShadow: '0 8px 24px rgba(0,0,0,.15)', maxWidth: 400 }}
        >
          {toast.err || toast.ok}
        </div>
      )}
    </Ctx.Provider>
  );
}
