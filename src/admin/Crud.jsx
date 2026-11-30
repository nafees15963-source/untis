import { useMemo, useState } from 'react';
import { useAdmin } from './AdminApp.jsx';

export function Modal({ title, children, footer, onClose, wide }) {
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={'modal' + (wide ? ' wide' : '')}>
        <div className="modal-h">
          <h3>{title}</h3>
          <button className="btn ghost" onClick={onClose} aria-label="Schließen">✕</button>
        </div>
        <div className="modal-b">{children}</div>
        {footer && <div className="modal-f">{footer}</div>}
      </div>
    </div>
  );
}

export const WEEKDAY_OPTS = [
  { value: 1, label: 'Montag' }, { value: 2, label: 'Dienstag' }, { value: 3, label: 'Mittwoch' },
  { value: 4, label: 'Donnerstag' }, { value: 5, label: 'Freitag' }, { value: 6, label: 'Samstag' }, { value: 7, label: 'Sonntag' },
];

export function studentLabel(s) {
  return `${s.last_name}, ${s.first_name}${s.class_name ? ` (${s.class_name})` : ''}`;
}

export function ClassPicker({ value = [], onChange }) {
  const { db } = useAdmin();
  const classes = [...(db.classes || [])].sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true }));
  const sel = new Set(value);
  if (!classes.length) return <div className="muted" style={{ fontSize: 13 }}>Noch keine Klassen angelegt (Menü → Klassen)</div>;
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
      {classes.map((c) => (
        <label key={c.id} className="tag" style={{ cursor: 'pointer', fontSize: 14, padding: '5px 10px', background: sel.has(c.id) ? '#ffe2d6' : undefined, color: sel.has(c.id) ? '#a8431c' : undefined }}>
          <input
            type="checkbox"
            style={{ marginRight: 5 }}
            checked={sel.has(c.id)}
            onChange={() => onChange(sel.has(c.id) ? value.filter((x) => x !== c.id) : [...value, c.id])}
          />
          {c.name}
        </label>
      ))}
    </div>
  );
}

export function StudentPicker({ value = [], onChange, emptyMeansAll }) {
  const { db } = useAdmin();
  const [q, setQ] = useState('');
  const students = [...(db.students || [])].sort((a, b) => studentLabel(a).localeCompare(studentLabel(b)));
  const classes = Array.from(new Set(students.map((s) => s.class_name).filter(Boolean))).sort();
  const sel = new Set(value);
  const toggle = (id) => onChange(sel.has(id) ? value.filter((x) => x !== id) : [...value, id]);
  const filtered = students.filter((s) => !q || studentLabel(s).toLowerCase().includes(q.toLowerCase()) || s.username.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="ms">
      <div className="chips">
        {value.length === 0 && (
          <span className="muted" style={{ fontSize: 13 }}>
            {emptyMeansAll ? 'Keine Auswahl (auch keine Klasse) = an alle Schüler der Schule' : 'Keine einzelnen Schüler ausgewählt'}
          </span>
        )}
        {value.map((id) => {
          const s = students.find((x) => x.id === id);
          return (
            <span key={id} className="chip">
              {s ? `${s.first_name} ${s.last_name}` : 'Gelöscht'}
              <button type="button" onClick={() => toggle(id)}>✕</button>
            </span>
          );
        })}
      </div>
      <input className="inp" placeholder="Schüler suchen …" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="quick">
        <button type="button" className="btn sm" onClick={() => onChange(Array.from(new Set([...value, ...filtered.map((s) => s.id)])))}>
          + {q ? 'Treffer' : 'alle'} hinzufügen
        </button>
        {classes.map((c) => (
          <button
            type="button"
            key={c}
            className="btn sm"
            onClick={() => onChange(Array.from(new Set([...value, ...students.filter((s) => s.class_name === c).map((s) => s.id)])))}
          >
            + Klasse {c}
          </button>
        ))}
        {value.length > 0 && (
          <button type="button" className="btn sm danger" onClick={() => onChange([])}>Auswahl leeren</button>
        )}
      </div>
      <div className="opts">
        {filtered.map((s) => (
          <label key={s.id} className="opt">
            <input type="checkbox" checked={sel.has(s.id)} onChange={() => toggle(s.id)} />
            {studentLabel(s)} <span className="muted" style={{ fontSize: 12 }}>{s.username}</span>
          </label>
        ))}
        {filtered.length === 0 && <div className="muted" style={{ padding: 6, fontSize: 13 }}>Keine Schüler gefunden</div>}
      </div>
    </div>
  );
}

export function Field({ f, row, setRow }) {
  const { db } = useAdmin();
  const v = row[f.key];
  const set = (val) => setRow({ ...row, [f.key]: val });
  let input;
  switch (f.type) {
    case 'textarea':
      input = <textarea className="ta" value={v || ''} onChange={(e) => set(e.target.value)} placeholder={f.placeholder} />;
      break;
    case 'select': {
      const opts = typeof f.options === 'function' ? f.options(db, row) : f.options;
      input = (
        <select className="sel" value={v ?? ''} onChange={(e) => set(e.target.value === '' ? null : f.numeric ? Number(e.target.value) : e.target.value)}>
          {!f.required && <option value="">{f.emptyLabel || '— keine Auswahl —'}</option>}
          {opts.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      );
      break;
    }
    case 'weekday':
      input = (
        <select className="sel" value={v ?? ''} onChange={(e) => set(e.target.value ? Number(e.target.value) : null)}>
          {!f.required && <option value="">—</option>}
          {WEEKDAY_OPTS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      );
      break;
    case 'classes':
      input = <ClassPicker value={v || []} onChange={set} />;
      break;
    case 'students':
      input = <StudentPicker value={v || []} onChange={set} emptyMeansAll={f.emptyMeansAll} />;
      break;
    case 'checkbox':
      input = (
        <label className="chk">
          <input type="checkbox" checked={!!v} onChange={(e) => set(e.target.checked)} /> {f.checkLabel || f.label}
        </label>
      );
      break;
    case 'color':
      input = (
        <div style={{ display: 'flex', gap: 8 }}>
          <input type="color" value={v || '#1e88e5'} onChange={(e) => set(e.target.value)} style={{ width: 48, height: 38, border: 0, background: 'none' }} />
          <input className="inp" value={v || ''} onChange={(e) => set(e.target.value)} />
        </div>
      );
      break;
    case 'time':
      input = <input className="inp" type="time" value={(v || '').slice(0, 5)} onChange={(e) => set(e.target.value || null)} />;
      break;
    case 'date':
      input = <input className="inp" type="date" value={v || ''} onChange={(e) => set(e.target.value || null)} />;
      break;
    case 'datetime':
      input = (
        <input
          className="inp"
          type="datetime-local"
          value={v ? toLocalInput(v) : ''}
          onChange={(e) => set(e.target.value ? new Date(e.target.value).toISOString() : null)}
        />
      );
      break;
    case 'number':
      input = <input className="inp" type="number" value={v ?? ''} onChange={(e) => set(e.target.value === '' ? null : Number(e.target.value))} />;
      break;
    default:
      input = <input className="inp" value={v || ''} onChange={(e) => set(e.target.value)} placeholder={f.placeholder} />;
  }
  return (
    <div className={f.full || f.type === 'textarea' || f.type === 'students' || f.type === 'classes' ? 'full' : ''}>
      {f.type !== 'checkbox' && <label className="fl">{f.label}{f.required ? ' *' : ''}</label>}
      {input}
      {f.help && <div className="help">{f.help}</div>}
    </div>
  );
}

function toLocalInput(iso) {
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function EditModal({ config, initial, onClose }) {
  const { save, remove, notify, fail } = useAdmin();
  const [row, setRow] = useState(initial);
  const [busy, setBusy] = useState(false);
  const isNew = !initial.id;

  async function submit() {
    const missing = config.fields.find((f) => f.required && (row[f.key] === undefined || row[f.key] === null || row[f.key] === ''));
    if (missing) return fail(`Bitte „${missing.label}“ ausfüllen.`);
    setBusy(true);
    try {
      const out = config.beforeSave ? config.beforeSave(row) : row;
      await save(config.table, out);
      notify('Gespeichert');
      onClose();
    } catch (e) {
      fail(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function del() {
    if (!window.confirm(config.beforeDelete ? config.beforeDelete(row) : 'Wirklich löschen?')) return;
    try {
      await remove(config.table, row.id);
      notify('Gelöscht');
      onClose();
    } catch (e) {
      fail(e.message);
    }
  }
  return (
    <Modal
      title={(isNew ? 'Neu: ' : 'Bearbeiten: ') + config.singular}
      onClose={onClose}
      wide={config.wide}
      footer={
        <>
          {!isNew && <button className="btn danger left" onClick={del}>Löschen</button>}
          <button className="btn" onClick={onClose}>Abbrechen</button>
          <button className="btn primary" onClick={submit} disabled={busy}>{busy ? 'Speichern …' : 'Speichern'}</button>
        </>
      }
    >
      <div className="form-grid">
        {config.fields.map((f) => (
          <Field key={f.key} f={f} row={row} setRow={setRow} />
        ))}
      </div>
    </Modal>
  );
}

export function CrudSection({ config }) {
  const ctx = useAdmin();
  const { db } = ctx;
  const [edit, setEdit] = useState(null);
  const [q, setQ] = useState('');
  const rows = useMemo(() => {
    let list = [...(db[config.table] || [])];
    if (config.sort) list.sort((a, b) => config.sort(a, b, db));
    if (q && config.search) list = list.filter((r) => config.search(r, db).toLowerCase().includes(q.toLowerCase()));
    return list;
  }, [db, config, q]);

  return (
    <div>
      <h1>{config.title}</h1>
      <p className="lead">{config.lead}</p>
      <div className="panel">
        <div className="toolbar">
          {config.search && <input className="inp search" placeholder="Suchen …" value={q} onChange={(e) => setQ(e.target.value)} />}
          <div className="grow" />
          {config.extraTools && config.extraTools(ctx)}
          <button className="btn primary" onClick={() => setEdit(config.defaults ? config.defaults(db) : {})}>+ {config.singular} anlegen</button>
        </div>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                {config.columns.map((c) => <th key={c.label}>{c.label}</th>)}
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  {config.columns.map((c) => <td key={c.label}>{c.render(r, db)}</td>)}
                  <td className="acts">
                    {config.rowActions && config.rowActions(r, ctx)}
                    <button className="btn sm" onClick={() => setEdit(r)}>Bearbeiten</button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={config.columns.length + 1} className="muted" style={{ textAlign: 'center', padding: 30 }}>Noch keine Einträge</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      {edit && <EditModal config={config} initial={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}
