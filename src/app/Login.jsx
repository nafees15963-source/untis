import { useState } from 'react';
import { rpc } from '../lib/api.js';
import { IconEye, IconEyeOff, IconSchool, IconChevronLeft } from './icons.jsx';

export default function Login({ settings, onLogin, onCancel }) {
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  const [show, setShow] = useState(false);
  const [focus, setFocus] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!u || !p) return;
    setBusy(true);
    setErr('');
    try {
      const res = await rpc('student_login', { p_username: u, p_password: p });
      onLogin(res);
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login">
      {onCancel && (
        <div style={{ position: 'absolute', top: 'calc(var(--safe-top) + 12px)', left: 16 }}>
          <button className="round-btn" onClick={onCancel} aria-label="Zurück">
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
      <h1>{settings.school_name || 'Schule'}</h1>
      <div className="sub">{settings.app_name || 'Stundenplan'}</div>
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
      </form>
    </div>
  );
}
