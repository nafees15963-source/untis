import { useEffect, useState } from 'react';
import { rpc } from '../lib/api.js';
import { IconEye, IconEyeOff, IconSchool, IconChevronLeft, IconSearch, IconChevronRight } from './icons.jsx';

function lsGet(k) {
  try {
    return JSON.parse(localStorage.getItem(k) || 'null');
  } catch {
    return null;
  }
}
function lsSet(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* ignorieren */
  }
}

export default function Login({ settings, onLogin, onCancel }) {
  const [schools, setSchools] = useState(() => lsGet('sp_schools') || []);
  const [school, setSchool] = useState(() => lsGet('sp_last_school'));
  const [picking, setPicking] = useState(false);
  const [q, setQ] = useState('');
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  const [show, setShow] = useState(false);
  const [focus, setFocus] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    rpc('public_schools')
      .then((list) => {
        list = list || [];
        setSchools(list);
        lsSet('sp_schools', list);
        setSchool((cur) => {
          const still = cur && list.find((x) => x.id === cur.id);
          if (still) return still;
          if (list.length === 1) return list[0];
          return null;
        });
      })
      .catch(() => {});
  }, []);

  const showPicker = picking || (!school && schools.length !== 1);

  function choose(s) {
    setSchool(s);
    lsSet('sp_last_school', s);
    setPicking(false);
    setQ('');
    setErr('');
  }

  async function submit(e) {
    e.preventDefault();
    if (!u || !p) return;
    setBusy(true);
    setErr('');
    try {
      const res = await rpc('student_login', { p_username: u, p_password: p, p_school_id: school?.id || null });
      if (school) lsSet('sp_last_school', school);
      onLogin(res);
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  }

  const filtered = schools.filter((s) => !q || s.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="login">
      {(onCancel || (showPicker && school)) && (
        <div style={{ position: 'absolute', top: 'calc(var(--safe-top) + 12px)', left: 16 }}>
          <button
            className="round-btn"
            onClick={() => (showPicker && school ? setPicking(false) : onCancel())}
            aria-label="Zurück"
          >
            <IconChevronLeft size={26} />
          </button>
        </div>
      )}
      {settings.logo ? (
        <img className="logo" src={settings.logo} alt="" />
      ) : (
        <div className="logo-ph">
          <IconSchool size={46} />
        </div>
      )}

      {showPicker ? (
        <>
          <h1>{settings.app_name || 'Stundenplan'}</h1>
          <div className="sub">Wähle deine Schule</div>
          <div className="login-search">
            <IconSearch size={22} />
            <input
              placeholder="Schule suchen"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              autoCorrect="off"
            />
          </div>
          <div className="group" style={{ marginTop: 16 }}>
            {filtered.map((s) => (
              <button key={s.id} className="row" onClick={() => choose(s)}>
                <span className="ic"><IconSchool size={28} /></span>
                <span className="label">{s.name}</span>
                <span className="chev"><IconChevronRight size={22} /></span>
              </button>
            ))}
            {filtered.length === 0 && <div className="empty" style={{ padding: 30 }}>Keine Schule gefunden</div>}
          </div>
        </>
      ) : (
        <>
          <h1>{school?.name || settings.school_name || 'Schule'}</h1>
          <div className="sub">
            {settings.app_name || 'Stundenplan'}
            {schools.length > 1 && (
              <>
                {' · '}
                <button className="link-btn" onClick={() => setPicking(true)}>Schule ändern</button>
              </>
            )}
          </div>
          <form className="box" onSubmit={submit}>
            <div className="field">
              <div className="flabel">Benutzername</div>
              <div className={'input-wrap' + (focus === 'u' ? ' focus' : '')}>
                <input
                  value={u}
                  onChange={(e) => setU(e.target.value)}
                  onFocus={() => setFocus('u')}
                  onBlur={() => setFocus(null)}
                  autoCapitalize="none"
                  autoCorrect="off"
                  autoComplete="username"
                  placeholder="Vorname.Nachname"
                />
              </div>
            </div>
            <div className="field">
              <div className="flabel">Passwort</div>
              <div className={'input-wrap' + (focus === 'p' ? ' focus' : '')}>
                <input
                  type={show ? 'text' : 'password'}
                  value={p}
                  onChange={(e) => setP(e.target.value)}
                  onFocus={() => setFocus('p')}
                  onBlur={() => setFocus(null)}
                  autoComplete="current-password"
                />
                <button type="button" className="iact" onClick={() => setShow(!show)} aria-label="Passwort anzeigen">
                  {show ? <IconEye size={26} /> : <IconEyeOff size={26} />}
                </button>
              </div>
            </div>
            {err && <div className="err">{err}</div>}
            <button className="btn-orange" disabled={busy || !u || !p}>
              {busy ? 'Anmelden …' : 'Anmelden'}
            </button>
            <div className="sub" style={{ marginTop: 18, marginBottom: 0, fontSize: 14 }}>
              Du bleibst angemeldet, bis du dich abmeldest.
            </div>
          </form>
        </>
      )}
    </div>
  );
}
