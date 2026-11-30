import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import './app.css';
import { rpc } from '../lib/api.js';
import { applyBranding } from '../lib/branding.js';
import { IconSchool, IconCalendarDay, IconMail, IconPerson } from './icons.jsx';
import Login from './Login.jsx';
import StartPage from './StartPage.jsx';
import TimetablePage from './TimetablePage.jsx';
import MessagesPage from './MessagesPage.jsx';
import ProfilePage from './ProfilePage.jsx';
import { SUBPAGES } from './SubPages.jsx';
import { SHEETS } from './Sheets.jsx';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const LS = {
  get(k, def) {
    try {
      const v = localStorage.getItem(k);
      return v ? JSON.parse(v) : def;
    } catch {
      return def;
    }
  },
  set(k, v) {
    try {
      if (v === undefined || v === null) localStorage.removeItem(k);
      else localStorage.setItem(k, JSON.stringify(v));
    } catch {
      /* Speicher evtl. nicht verfügbar */
    }
  },
};

const TABS = [
  { id: 'start', label: 'Start' },
  { id: 'plan', label: 'Stundenplan' },
  { id: 'msgs', label: 'Mitteilungen' },
  { id: 'profile', label: 'Profil' },
];

export default function StudentApp() {
  const [accounts, setAccounts] = useState(() => LS.get('sp_accounts', []));
  const [activeIdx, setActiveIdx] = useState(() => LS.get('sp_active', 0));
  const acc = accounts[activeIdx] || accounts[0] || null;
  const [settings, setSettings] = useState(() => LS.get('sp_settings', {}));
  const [data, setData] = useState(() => (acc ? LS.get('sp_cache_' + acc.username, null) : null));
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState('start');
  const [stack, setStack] = useState([]);
  const [sheet, setSheet] = useState(null);
  const [adding, setAdding] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const keyRef = useRef(0);

  useEffect(() => LS.set('sp_accounts', accounts), [accounts]);
  // Speicher dauerhaft anfordern, damit die Anmeldung nicht vom Browser gelöscht wird
  useEffect(() => {
    try {
      navigator.storage?.persist?.();
    } catch {
      /* ignorieren */
    }
  }, []);
  useEffect(() => LS.set('sp_active', activeIdx), [activeIdx]);
  useEffect(() => applyBranding(settings), [settings]);

  // Öffentliche Einstellungen (Schulname, Logo …) – auch für den Login-Bildschirm
  useEffect(() => {
    rpc('public_settings')
      .then((s) => {
        setSettings(s || {});
        LS.set('sp_settings', s || {});
      })
      .catch(() => {});
  }, []);

  const refresh = useCallback(async () => {
    if (!acc) return;
    setLoading(true);
    try {
      const d = await rpc('student_data', { p_token: acc.token });
      setData(d);
      if (d?.settings) {
        setSettings(d.settings);
        LS.set('sp_settings', d.settings);
      }
      LS.set('sp_cache_' + acc.username, d);
    } catch (e) {
      if (e.code === 'NOT_AUTHENTICATED') removeAccount(acc.token);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acc?.token]);

  useEffect(() => {
    setData(acc ? LS.get('sp_cache_' + acc.username, null) : null);
    refresh();
  }, [acc?.token, refresh]);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        setNow(new Date());
        refresh();
      }
    };
    document.addEventListener('visibilitychange', onVis);
    const r = setInterval(refresh, 5 * 60000);
    return () => {
      clearInterval(t);
      clearInterval(r);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [refresh]);

  // Navigation mit Browser-Zurück (Wischgeste) unterstützen
  useEffect(() => {
    const onPop = () => {
      setSheet(null);
      setStack((s) => s.slice(0, -1));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const push = useCallback((page, props = {}) => {
    keyRef.current += 1;
    setStack((s) => [...s, { page, props, key: keyRef.current }]);
    window.history.pushState({ p: keyRef.current }, '');
  }, []);
  const pop = useCallback(() => window.history.back(), []);

  const openLink = useCallback(
    (url) => {
      if (!url) return;
      if (url.startsWith('internal:')) return push(url.slice(9));
      window.open(url, '_blank', 'noopener');
    },
    [push]
  );

  function addAccount(res) {
    setAccounts((list) => {
      const others = list.filter(
        (a) => !(a.username.toLowerCase() === res.username.toLowerCase() && (a.school_id || null) === (res.school_id || null))
      );
      const next = [...others, res];
      setActiveIdx(next.length - 1);
      return next;
    });
    setAdding(false);
    setTab('start');
    setStack([]);
  }

  function removeAccount(token) {
    setAccounts((list) => {
      const gone = list.find((a) => a.token === token);
      if (gone) LS.set('sp_cache_' + gone.username, null);
      const next = list.filter((a) => a.token !== token);
      setActiveIdx(0);
      return next;
    });
  }

  async function logout() {
    if (!acc) return;
    try {
      await rpc('student_logout', { p_token: acc.token });
    } catch {
      /* egal */
    }
    removeAccount(acc.token);
    setSheet(null);
    setStack([]);
    setTab('start');
  }

  function switchAccount(i) {
    setActiveIdx(i);
    setSheet(null);
    setStack([]);
    setTab('start');
  }

  const ctx = useMemo(
    () => ({
      acc, accounts, data, settings, loading, now, refresh, push, pop, openLink,
      openSheet: (type, props = {}) => setSheet({ type, props }),
      closeSheet: () => setSheet(null),
      logout, switchAccount, setTab,
      addAccountStart: () => { setSheet(null); setAdding(true); },
      setData,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [acc, accounts, data, settings, loading, now, refresh, push, pop, openLink]
  );

  if (!acc || adding) {
    return (
      <Ctx.Provider value={ctx}>
        <div className="app">
          <Login settings={settings} onLogin={addAccount} onCancel={acc ? () => setAdding(false) : null} />
        </div>
      </Ctx.Provider>
    );
  }

  const tabIdx = TABS.findIndex((t) => t.id === tab);
  const Sheet = sheet ? SHEETS[sheet.type] : null;

  return (
    <Ctx.Provider value={ctx}>
      <div className="app">
        {tab === 'start' && <StartPage />}
        {tab === 'plan' && <TimetablePage />}
        {tab === 'msgs' && <MessagesPage />}
        {tab === 'profile' && <ProfilePage />}

        {stack.map((s) => {
          const P = SUBPAGES[s.page];
          return P ? <P key={s.key} {...s.props} /> : null;
        })}

        <nav className="tabbar">
          <div className="indicator" style={{ transform: `translateX(${tabIdx * 100}%)` }} />
          {TABS.map((t) => (
            <button
              key={t.id}
              className={'tab' + (tab === t.id ? ' active' : '')}
              onClick={() => {
                if (stack.length) {
                  window.history.go(-stack.length);
                  setStack([]);
                }
                setTab(t.id);
              }}
            >
              {t.id === 'start' && <IconSchool size={31} />}
              {t.id === 'plan' && <IconCalendarDay day={now.getDate()} size={31} />}
              {t.id === 'msgs' && <IconMail size={31} />}
              {t.id === 'profile' && <IconPerson size={31} />}
              <span>{t.label}</span>
            </button>
          ))}
        </nav>

        {Sheet && (
          <>
            <div className="sheet-backdrop" onClick={() => setSheet(null)} />
            <Sheet {...sheet.props} />
          </>
        )}
      </div>
    </Ctx.Provider>
  );
}
