import { useState } from 'react';
import { useAdmin } from './AdminApp.jsx';
import { rpc } from '../lib/api.js';

function resizeImage(file, size = 512) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      const s = Math.min(img.width, img.height);
      ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
      resolve(c.toDataURL('image/png'));
      URL.revokeObjectURL(img.src);
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

const LINKS = [
  ['help', 'Hilfe (Menü im Stundenplan & Über)'],
  ['website', 'Webseite (Über → App-Name)'],
  ['jobs', 'Jobs'],
  ['agb', 'AGB'],
  ['privacy', 'Datenschutz'],
  ['licenses', 'Open-Source-Lizenzen'],
  ['rate', 'App bewerten'],
];

const ICONS = [
  ['book', 'Buch (Schuljahreskalender)'],
  ['layers', 'Ebenen (itslearning)'],
  ['link', 'Link'],
  ['doc', 'Dokument'],
  ['calendar', 'Kalender'],
];

export default function SettingsSection() {
  const { db, saveSettings, notify, fail, token } = useAdmin();
  const [s, setS] = useState(() => ({
    whats_new: {},
    links: {},
    start_links: [],
    ...db.settings,
  }));
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState({ old: '', n1: '', n2: '' });
  const set = (k, v) => setS({ ...s, [k]: v });
  const setWn = (k, v) => setS({ ...s, whats_new: { ...s.whats_new, [k]: v } });
  const setLink = (k, v) => setS({ ...s, links: { ...s.links, [k]: v } });
  const setSL = (i, k, v) => setS({ ...s, start_links: s.start_links.map((l, j) => (j === i ? { ...l, [k]: v } : l)) });

  async function submit() {
    setBusy(true);
    try {
      await saveSettings(s);
      notify('Einstellungen gespeichert');
    } catch (e) {
      fail(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function onLogo(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      set('logo', await resizeImage(f));
    } catch {
      fail('Bild konnte nicht gelesen werden.');
    }
  }

  async function changePw() {
    if (pw.n1.length < 8) return fail('Neues Passwort: mindestens 8 Zeichen.');
    if (pw.n1 !== pw.n2) return fail('Passwörter stimmen nicht überein.');
    try {
      await rpc('admin_change_password', { p_token: token, p_old: pw.old, p_new: pw.n1 });
      setPw({ old: '', n1: '', n2: '' });
      notify('Admin-Passwort geändert');
    } catch (e) {
      fail(e.message);
    }
  }

  return (
    <div>
      <h1>Einstellungen & Logo</h1>
      <p className="lead">Alles, was oben in der App steht, das App-Icon und die Links.</p>

      <div className="panel">
        <h2>App (gilt für alle Schulen)</h2>
        <p className="muted" style={{ marginTop: -4 }}>Den Schulnamen oben in der App änderst du unter „Schulen“.</p>
        <div className="form-grid">
          <div>
            <label className="fl">Überschrift auf der Login-Seite</label>
            <input className="inp" value={s.school_name || ''} onChange={(e) => set('school_name', e.target.value)} />
          </div>
          <div>
            <label className="fl">App-Name (Home-Bildschirm & Über)</label>
            <input className="inp" value={s.app_name || ''} onChange={(e) => set('app_name', e.target.value)} />
          </div>
          <div className="full" style={{ display: 'flex', gap: 18, alignItems: 'center' }}>
            {s.logo ? <img className="logo-prev" src={s.logo} alt="" /> : <div className="logo-prev">kein Logo</div>}
            <div>
              <label className="fl">Logo / App-Icon (quadratisch, wird auf 512×512 zugeschnitten)</label>
              <input type="file" accept="image/*" onChange={onLogo} />
              {s.logo && (
                <div style={{ marginTop: 8 }}>
                  <button className="btn sm danger" onClick={() => set('logo', null)}>Logo entfernen</button>
                </div>
              )}
              <div className="help">Nach dem Speichern: In Safari „Teilen → Zum Home-Bildschirm“ übernimmt Name und Logo.</div>
            </div>
          </div>
          <div>
            <label className="fl">Version (Über)</label>
            <input className="inp" value={s.version || ''} onChange={(e) => set('version', e.target.value)} />
          </div>
          <div>
            <label className="fl">Server-Version (Über)</label>
            <input className="inp" value={s.server_version || ''} onChange={(e) => set('server_version', e.target.value)} />
          </div>
          <div>
            <label className="fl">Schuljahr Beginn (Abwesenheiten)</label>
            <input className="inp" type="date" value={s.school_year_start || ''} onChange={(e) => set('school_year_start', e.target.value || null)} />
          </div>
          <div>
            <label className="fl">Schuljahr Ende</label>
            <input className="inp" type="date" value={s.school_year_end || ''} onChange={(e) => set('school_year_end', e.target.value || null)} />
          </div>
        </div>
      </div>

      <div className="panel">
        <h2>Karte „Was gibt es Neues“ (Startseite)</h2>
        <div className="form-grid">
          <div className="full">
            <label className="chk">
              <input type="checkbox" checked={s.whats_new?.show !== false} onChange={(e) => setWn('show', e.target.checked)} /> Karte anzeigen
            </label>
          </div>
          <div className="full">
            <label className="fl">Überschrift</label>
            <input className="inp" value={s.whats_new?.title || ''} onChange={(e) => setWn('title', e.target.value)} />
          </div>
          <div className="full">
            <label className="fl">Text</label>
            <textarea className="ta" value={s.whats_new?.text || ''} onChange={(e) => setWn('text', e.target.value)} />
            <div className="help">Wenn du den Text änderst, erscheint die Karte auch bei Schülern wieder, die sie geschlossen hatten.</div>
          </div>
          <div className="full">
            <label className="chk">
              <input type="checkbox" checked={!!s.whats_new?.show_logo} onChange={(e) => setWn('show_logo', e.target.checked)} /> Logo in der Karte zeigen
            </label>
          </div>
        </div>
      </div>

      <div className="panel">
        <h2>Links auf der Startseite</h2>
        <div className="linklist">
          {(s.start_links || []).map((l, i) => (
            <div key={i} className="lr">
              <input className="inp" placeholder="Titel" value={l.title || ''} onChange={(e) => setSL(i, 'title', e.target.value)} />
              <input className="inp" placeholder="https://… oder internal:calendar" value={l.url || ''} onChange={(e) => setSL(i, 'url', e.target.value)} />
              <select className="sel" value={l.icon || 'link'} onChange={(e) => setSL(i, 'icon', e.target.value)}>
                {ICONS.map(([v, lbl]) => <option key={v} value={v}>{lbl}</option>)}
              </select>
              <button className="btn danger" onClick={() => set('start_links', s.start_links.filter((_, j) => j !== i))}>✕</button>
            </div>
          ))}
        </div>
        <button className="btn" onClick={() => set('start_links', [...(s.start_links || []), { title: '', url: 'https://', icon: 'link' }])}>
          + Link hinzufügen
        </button>
        <div className="help">„internal:calendar“ öffnet den Schuljahreskalender aus dem Admin-Panel.</div>
      </div>

      <div className="panel">
        <h2>Weitere Links (Profil → Über, Hilfe)</h2>
        <div className="form-grid">
          {LINKS.map(([k, lbl]) => (
            <div key={k}>
              <label className="fl">{lbl}</label>
              <input className="inp" placeholder="https://" value={s.links?.[k] || ''} onChange={(e) => setLink(k, e.target.value)} />
            </div>
          ))}
        </div>
      </div>

      <div style={{ position: 'sticky', bottom: 12, display: 'flex', justifyContent: 'flex-end', marginBottom: 18 }}>
        <button className="btn primary" style={{ boxShadow: '0 6px 20px rgba(255,102,51,.35)', padding: '11px 22px' }} disabled={busy} onClick={submit}>
          {busy ? 'Speichern …' : 'Einstellungen speichern'}
        </button>
      </div>

      <div className="panel">
        <h2>Admin-Passwort ändern</h2>
        <div className="form-grid">
          <div className="full">
            <label className="fl">Aktuelles Passwort</label>
            <input className="inp" type="password" value={pw.old} onChange={(e) => setPw({ ...pw, old: e.target.value })} />
          </div>
          <div>
            <label className="fl">Neues Passwort</label>
            <input className="inp" type="password" value={pw.n1} onChange={(e) => setPw({ ...pw, n1: e.target.value })} />
          </div>
          <div>
            <label className="fl">Wiederholen</label>
            <input className="inp" type="password" value={pw.n2} onChange={(e) => setPw({ ...pw, n2: e.target.value })} />
          </div>
        </div>
        <div style={{ marginTop: 12 }}>
          <button className="btn" onClick={changePw} disabled={!pw.old || !pw.n1}>Passwort ändern</button>
        </div>
      </div>
    </div>
  );
}
