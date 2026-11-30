import { useMemo, useState } from 'react';
import { useAdmin } from './AdminApp.jsx';
import { Modal, studentLabel } from './Crud.jsx';
import { genPassword, makeUsername, timetableName } from '../lib/util.js';

function credText(list, schoolName) {
  const url = window.location.origin;
  return list
    .map((c) => `${c.first_name} ${c.last_name}${c.class_name ? ` (${c.class_name})` : ''}\nApp: ${url}\nSchule: ${schoolName || ''}\nBenutzername: ${c.username}\nPasswort: ${c.password}`)
    .join('\n\n');
}

function copy(text, notify) {
  navigator.clipboard?.writeText(text).then(
    () => notify('In die Zwischenablage kopiert'),
    () => window.prompt('Kopieren:', text)
  );
}

function printCreds(list, settings) {
  const w = window.open('', '_blank');
  if (!w) return;
  const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Zugangsdaten</title>
  <style>body{font-family:-apple-system,Arial,sans-serif;margin:20px}.c{border:1px dashed #999;border-radius:10px;padding:14px 18px;margin:0 0 14px;width:330px;display:inline-block;vertical-align:top;margin-right:14px;page-break-inside:avoid}
  h3{margin:0 0 6px}.m{font-family:Menlo,monospace;font-size:15px;line-height:1.7}small{color:#666}</style></head><body>
  ${list
    .map(
      (c) => `<div class="c"><small>${esc(settings.school_name)} · ${esc(settings.app_name)}</small><h3>${esc(c.first_name)} ${esc(c.last_name)}</h3>
  <div class="m">App: ${esc(window.location.origin)}<br>Schule: ${esc(settings.school_name)}<br>Benutzername: <b>${esc(c.username)}</b><br>Passwort: <b>${esc(c.password)}</b></div></div>`
    )
    .join('')}
  <script>window.print()</script></body></html>`);
  w.document.close();
}

function StudentModal({ initial, onClose, onCreds }) {
  const { save, remove, notify, fail, db } = useAdmin();
  const isNew = !initial.id;
  const [row, setRow] = useState({ ...initial, _password: isNew ? genPassword() : '' });
  const [autoUser, setAutoUser] = useState(isNew);
  const [busy, setBusy] = useState(false);
  const set = (k, v) => {
    const next = { ...row, [k]: v };
    if (autoUser && (k === 'first_name' || k === 'last_name')) next.username = makeUsername(next.first_name, next.last_name);
    setRow(next);
  };

  async function submit() {
    if (!row.first_name || !row.last_name || !row.username) return fail('Vorname, Nachname und Benutzername sind Pflicht.');
    if (db.students.some((s) => s.id !== row.id && s.username.toLowerCase() === row.username.toLowerCase()))
      return fail('Dieser Benutzername ist bereits vergeben.');
    setBusy(true);
    try {
      const saved = await save('students', row);
      notify('Gespeichert');
      if (row._password) onCreds([{ ...saved, class_name: db.classes.find((c) => c.id === saved.class_id)?.name, password: row._password }]);
      onClose();
    } catch (e) {
      fail(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function del() {
    if (!window.confirm(`${row.first_name} ${row.last_name} wirklich löschen? Abwesenheiten werden mitgelöscht.`)) return;
    await remove('students', row.id);
    notify('Gelöscht');
    onClose();
  }

  return (
    <Modal
      title={isNew ? 'Neuer Schüler' : `Schüler bearbeiten: ${row.first_name} ${row.last_name}`}
      onClose={onClose}
      footer={
        <>
          {!isNew && <button className="btn danger left" onClick={del}>Löschen</button>}
          <button className="btn" onClick={onClose}>Abbrechen</button>
          <button className="btn primary" disabled={busy} onClick={submit}>{busy ? 'Speichern …' : 'Speichern'}</button>
        </>
      }
    >
      <div className="form-grid">
        <div>
          <label className="fl">Vorname *</label>
          <input className="inp" value={row.first_name || ''} onChange={(e) => set('first_name', e.target.value)} autoFocus />
        </div>
        <div>
          <label className="fl">Nachname *</label>
          <input className="inp" value={row.last_name || ''} onChange={(e) => set('last_name', e.target.value)} />
        </div>
        <div>
          <label className="fl">Benutzername (Login) *</label>
          <input
            className="inp"
            value={row.username || ''}
            onChange={(e) => {
              setAutoUser(false);
              set('username', e.target.value.replace(/\s/g, ''));
            }}
          />
          <div className="help">Standard: Vorname.Nachname · Im Stundenplan steht: <b>{timetableName(row)}</b></div>
        </div>
        <div>
          <label className="fl">{isNew ? 'Passwort *' : 'Neues Passwort (leer = unverändert)'}</label>
          <div style={{ display: 'flex', gap: 6 }}>
            <input className="inp" value={row._password} onChange={(e) => set('_password', e.target.value)} style={{ fontFamily: 'ui-monospace, Menlo, monospace' }} />
            <button type="button" className="btn" onClick={() => set('_password', genPassword())} title="Neu generieren">↻</button>
          </div>
        </div>
        <div>
          <label className="fl">Klasse</label>
          <div style={{ display: 'flex', gap: 6 }}>
            <select className="sel" value={row.class_id || ''} onChange={(e) => set('class_id', e.target.value || null)}>
              <option value="">— keine Klasse —</option>
              {[...db.classes].sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true })).map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <button
              type="button"
              className="btn"
              title="Neue Klasse"
              onClick={async () => {
                const name = window.prompt('Name der neuen Klasse (z. B. 7a):');
                if (!name) return;
                try {
                  const c = await save('classes', { name: name.trim() });
                  set('class_id', c.id);
                } catch (e) {
                  fail(e.message);
                }
              }}
            >
              +
            </button>
          </div>
        </div>
        <div>
          <label className="fl">E-Mail</label>
          <input className="inp" value={row.email || ''} onChange={(e) => set('email', e.target.value)} />
        </div>
        <div className="full">
          <label className="fl">Straße</label>
          <input className="inp" value={row.street || ''} onChange={(e) => set('street', e.target.value)} />
        </div>
        <div>
          <label className="fl">Postleitzahl</label>
          <input className="inp" value={row.zip || ''} onChange={(e) => set('zip', e.target.value)} />
        </div>
        <div>
          <label className="fl">Stadt</label>
          <input className="inp" value={row.city || ''} onChange={(e) => set('city', e.target.value)} />
        </div>
        <div className="full">
          <label className="chk">
            <input type="checkbox" checked={row.active !== false} onChange={(e) => set('active', e.target.checked)} />
            Zugang aktiv (Schüler kann sich anmelden)
          </label>
        </div>
      </div>
    </Modal>
  );
}

function ImportModal({ onClose, onCreds }) {
  const { save, notify, fail, db } = useAdmin();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const rows = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.split(/[;,\t]/).map((x) => x.trim()))
    .filter((p) => p[0] && p[1]);

  async function run() {
    setBusy(true);
    const creds = [];
    const taken = new Set(db.students.map((s) => s.username.toLowerCase()));
    const classMap = Object.fromEntries(db.classes.map((c) => [c.name.toLowerCase(), c.id]));
    try {
      for (const [first_name, last_name, class_name, email] of rows) {
        let class_id = null;
        if (class_name) {
          class_id = classMap[class_name.toLowerCase()];
          if (!class_id) {
            const c = await save('classes', { name: class_name });
            class_id = classMap[class_name.toLowerCase()] = c.id;
          }
        }
        let username = makeUsername(first_name, last_name);
        let n = 2;
        while (taken.has(username.toLowerCase())) username = makeUsername(first_name, last_name) + n++;
        taken.add(username.toLowerCase());
        const password = genPassword();
        const saved = await save('students', { first_name, last_name, class_id, email: email || null, username, _password: password });
        creds.push({ ...saved, class_name, password });
      }
      notify(`${creds.length} Schüler angelegt`);
      onCreds(creds);
      onClose();
    } catch (e) {
      fail(e.message);
      if (creds.length) onCreds(creds);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title="Mehrere Schüler importieren"
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>Abbrechen</button>
          <button className="btn primary" disabled={busy || !rows.length} onClick={run}>
            {busy ? 'Anlegen …' : `${rows.length} Schüler anlegen`}
          </button>
        </>
      }
    >
      <p className="muted" style={{ marginTop: 0 }}>
        Eine Zeile pro Schüler: <code>Vorname;Nachname;Klasse;E-Mail</code> (Klasse und E-Mail optional). Fehlende Klassen werden automatisch angelegt. Du kannst auch
        direkt aus Excel kopieren. Benutzernamen und Passwörter werden automatisch erzeugt.
      </p>
      <textarea className="ta" style={{ minHeight: 200 }} value={text} onChange={(e) => setText(e.target.value)} placeholder={'Nafees;Ahmed;11EB1\nMax;Mustermann;11EB2'} />
    </Modal>
  );
}

export default function StudentsSection() {
  const { db, save, notify, fail } = useAdmin();
  const [edit, setEdit] = useState(null);
  const [importing, setImporting] = useState(false);
  const [creds, setCreds] = useState(null);
  const [q, setQ] = useState('');
  const [cls, setCls] = useState('');
  const classes = db.classes.map((c) => c.name).sort((a, b) => a.localeCompare(b, 'de', { numeric: true }));
  const list = useMemo(
    () =>
      [...db.students]
        .filter((s) => !cls || s.class_name === cls)
        .filter((s) => !q || `${studentLabel(s)} ${s.username} ${s.email || ''}`.toLowerCase().includes(q.toLowerCase()))
        .sort((a, b) => studentLabel(a).localeCompare(studentLabel(b))),
    [db.students, q, cls]
  );

  async function resetPw(s) {
    if (!window.confirm(`Neues Passwort für ${s.first_name} ${s.last_name} erzeugen? Das alte Passwort ist danach ungültig.`)) return;
    const password = genPassword();
    try {
      await save('students', { id: s.id, _password: password });
      setCreds([{ ...s, password }]);
    } catch (e) {
      fail(e.message);
    }
  }
  async function resetAll() {
    if (!window.confirm(`Für ${list.length} Schüler neue Passwörter erzeugen?`)) return;
    const out = [];
    for (const s of list) {
      const password = genPassword();
      await save('students', { id: s.id, _password: password });
      out.push({ ...s, password });
    }
    setCreds(out);
  }

  return (
    <div>
      <h1>Schüler & Zugänge <span className="muted" style={{ fontSize: 16, fontWeight: 400 }}>· {db.school?.name}</span></h1>
      <p className="lead">
        Schüler anlegen, Benutzername + Passwort erzeugen und weitergeben. Passwörter werden verschlüsselt gespeichert und
        nur direkt nach dem Erzeugen angezeigt.
      </p>
      {creds && (
        <div className="panel">
          <h2>🔑 Zugangsdaten – jetzt kopieren oder drucken</h2>
          <div className="cred" style={{ whiteSpace: 'pre-wrap', maxHeight: 320, overflowY: 'auto' }}>{credText(creds, db.school?.name)}</div>
          <div className="toolbar" style={{ marginTop: 12, marginBottom: 0 }}>
            <button className="btn primary" onClick={() => copy(credText(creds, db.school?.name), notify)}>Kopieren</button>
            <button className="btn" onClick={() => printCreds(creds, { ...db.settings, school_name: db.school?.name })}>Drucken / PDF</button>
            <button className="btn ghost" onClick={() => setCreds(null)}>Schließen</button>
          </div>
        </div>
      )}
      <div className="panel">
        <div className="toolbar">
          <input className="inp search" placeholder="Suchen …" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="sel" style={{ width: 160 }} value={cls} onChange={(e) => setCls(e.target.value)}>
            <option value="">Alle Klassen</option>
            {classes.map((c) => <option key={c}>{c}</option>)}
          </select>
          <div className="grow" />
          {list.length > 0 && <button className="btn" onClick={resetAll}>Neue Passwörter für Liste</button>}
          <button className="btn" onClick={() => setImporting(true)}>Import (Liste)</button>
          <button className="btn primary" onClick={() => setEdit({ active: true })}>+ Schüler anlegen</button>
        </div>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>Name</th><th>Benutzername</th><th>Im Plan</th><th>Klasse</th><th>Stunden</th><th>Status</th><th />
              </tr>
            </thead>
            <tbody>
              {list.map((s) => (
                <tr key={s.id}>
                  <td><b>{s.last_name}</b>, {s.first_name}</td>
                  <td><code>{s.username}</code></td>
                  <td>{timetableName(s)}</td>
                  <td>{s.class_name}</td>
                  <td>{db.lessons.filter((l) => l.student_ids.includes(s.id) || (s.class_id && (l.class_ids || []).includes(s.class_id))).length}</td>
                  <td>{s.active ? <span className="tag green">aktiv</span> : <span className="tag red">gesperrt</span>}</td>
                  <td className="acts">
                    <button className="btn sm" onClick={() => resetPw(s)}>Neues Passwort</button>
                    <button className="btn sm" onClick={() => setEdit(s)}>Bearbeiten</button>
                  </td>
                </tr>
              ))}
              {list.length === 0 && (
                <tr><td colSpan={7} className="muted" style={{ textAlign: 'center', padding: 30 }}>Noch keine Schüler</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      {edit && <StudentModal initial={edit} onClose={() => setEdit(null)} onCreds={setCreds} />}
      {importing && <ImportModal onClose={() => setImporting(false)} onCreds={setCreds} />}
    </div>
  );
}
