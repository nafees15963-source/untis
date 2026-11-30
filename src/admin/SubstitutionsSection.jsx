import { useMemo, useState } from 'react';
import { useAdmin } from './AdminApp.jsx';
import { Modal } from './Crud.jsx';
import { ChangeEditor, typeTag } from './ChangeEditor.jsx';
import { teacherOpts } from './configs.jsx';
import { ymd, parseYmd, isoWeekday, inRange, hhmm, toMin, fmtDateLong, addDays } from '../lib/util.js';

export default function SubstitutionsSection() {
  const { db, save, remove, notify, fail } = useAdmin();
  const [date, setDate] = useState(() => ymd(new Date()));
  const [edit, setEdit] = useState(null);
  const [absent, setAbsent] = useState([]);
  const [absType, setAbsType] = useState('substitution');
  const [pick, setPick] = useState('');
  const d = parseYmd(date);
  const wd = isoWeekday(d);

  const lessons = useMemo(
    () =>
      db.lessons
        .filter((l) => l.weekday === wd && inRange(date, l.valid_from, l.valid_to))
        .sort((a, b) => toMin(a.start_time) - toMin(b.start_time)),
    [db.lessons, wd, date]
  );
  const by = (arr, id) => arr.find((x) => x.id === id);
  const changeOf = (l) => db.lesson_changes.find((c) => c.lesson_id === l.id && c.date === date);

  async function quick(l, type) {
    const ex = changeOf(l);
    try {
      if (!type) {
        if (ex) await remove('lesson_changes', ex.id);
      } else await save('lesson_changes', { ...(ex || {}), lesson_id: l.id, date, type });
      notify('Gespeichert');
    } catch (e) {
      fail(e.message);
    }
  }

  async function applyAbsent() {
    if (!absent.length) return;
    const affected = lessons.filter((l) => absent.includes(l.teacher_id));
    try {
      for (const l of affected) {
        const ex = changeOf(l);
        await save('lesson_changes', { ...(ex || {}), lesson_id: l.id, date, type: absType });
      }
      notify(`${affected.length} Stunden markiert`);
    } catch (e) {
      fail(e.message);
    }
  }

  async function createAnnouncement() {
    const shorts = absent.map((id) => by(db.teachers, id)?.short).filter(Boolean);
    if (!shorts.length) return fail('Bitte zuerst fehlende Lehrer auswählen.');
    try {
      await save('announcements', {
        body: `es werden vertreten: ${shorts.join(', ')}`,
        date_from: date,
        date_to: date,
        sort: 0,
        student_ids: [],
      });
      notify('Tagesnachricht erstellt');
    } catch (e) {
      fail(e.message);
    }
  }

  const changedCount = lessons.filter(changeOf).length;

  return (
    <div>
      <h1>Vertretung & Entfall</h1>
      <p className="lead">Tagesansicht aller Stunden der Schule. Ein Klick genügt für Entfall oder Vertretung.</p>

      <div className="panel">
        <div className="toolbar">
          <button className="btn" onClick={() => setDate(ymd(addDays(d, -1)))}>‹</button>
          <input className="inp" type="date" style={{ width: 170 }} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
          <button className="btn" onClick={() => setDate(ymd(addDays(d, 1)))}>›</button>
          <button className="btn" onClick={() => setDate(ymd(new Date()))}>Heute</button>
          <b style={{ marginLeft: 8 }}>{fmtDateLong(date)}</b>
          <span className="muted">· {lessons.length} Stunden, {changedCount} geändert</span>
        </div>
      </div>

      <div className="panel">
        <h2>Lehrer fehlt</h2>
        <div className="toolbar">
          <select className="sel" style={{ width: 220 }} value={pick} onChange={(e) => {
            const v = e.target.value;
            if (v && !absent.includes(v)) setAbsent([...absent, v]);
            setPick('');
          }}>
            <option value="">+ Lehrer hinzufügen</option>
            {teacherOpts(db).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          {absent.map((id) => (
            <span key={id} className="tag" style={{ fontSize: 14 }}>
              {by(db.teachers, id)?.short}{' '}
              <button className="btn ghost sm" style={{ padding: 0 }} onClick={() => setAbsent(absent.filter((x) => x !== id))}>✕</button>
            </span>
          ))}
        </div>
        <div className="toolbar" style={{ marginBottom: 0 }}>
          <select className="sel" style={{ width: 300 }} value={absType} onChange={(e) => setAbsType(e.target.value)}>
            <option value="substitution">als Vertretung markieren (grün)</option>
            <option value="cancel">als Entfall markieren (rot)</option>
          </select>
          <button className="btn primary" disabled={!absent.length} onClick={applyAbsent}>
            Alle Stunden dieser Lehrer markieren
          </button>
          <button className="btn" disabled={!absent.length} onClick={createAnnouncement}>
            Tagesnachricht „es werden vertreten: …“ erstellen
          </button>
        </div>
      </div>

      <div className="panel">
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr><th>Zeit</th><th>Fach</th><th>Lehrer</th><th>Raum</th><th>Kurs</th><th>Status</th><th /></tr>
            </thead>
            <tbody>
              {lessons.map((l) => {
                const ch = changeOf(l);
                const sub = by(db.subjects, l.subject_id);
                return (
                  <tr key={l.id}>
                    <td>{hhmm(l.start_time)}–{hhmm(l.end_time)}</td>
                    <td><span className="swatch" style={{ background: sub?.color }} /><b>{sub?.short || l.title}</b></td>
                    <td>
                      {by(db.teachers, l.teacher_id)?.short}
                      {ch?.teacher_id && <> → <b>{by(db.teachers, ch.teacher_id)?.short}</b></>}
                    </td>
                    <td>
                      {by(db.rooms, l.room_id)?.short}
                      {ch?.room_id && <> → <b>{by(db.rooms, ch.room_id)?.short}</b></>}
                    </td>
                    <td className="muted">{l.class_text || (l.class_ids || []).map((id) => db.classes.find((c) => c.id === id)?.name).filter(Boolean).join(', ') || `${l.student_ids.length} Schüler`}</td>
                    <td>{typeTag(ch?.type)} {ch?.note && <span className="muted">{ch.note}</span>}</td>
                    <td className="acts">
                      {ch ? (
                        <button className="btn sm" onClick={() => quick(l, null)}>Zurücksetzen</button>
                      ) : (
                        <>
                          <button className="btn sm danger" onClick={() => quick(l, 'cancel')}>Entfall</button>
                          <button className="btn sm" onClick={() => quick(l, 'substitution')}>Vertretung</button>
                          <button className="btn sm" onClick={() => setEdit(l)}>Prüfung…</button>
                        </>
                      )}
                      <button className="btn sm" onClick={() => setEdit(l)}>Details…</button>
                    </td>
                  </tr>
                );
              })}
              {lessons.length === 0 && (
                <tr><td colSpan={7} className="muted" style={{ textAlign: 'center', padding: 30 }}>Keine Stunden an diesem Tag</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      {edit && (
        <Modal title="Änderung für diesen Tag" onClose={() => setEdit(null)} wide>
          <ChangeEditor lesson={edit} date={date} onDone={() => setEdit(null)} />
        </Modal>
      )}
    </div>
  );
}
