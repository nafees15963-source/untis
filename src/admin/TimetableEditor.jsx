import { useMemo, useState } from 'react';
import { useAdmin } from './AdminApp.jsx';
import { Modal, Field, studentLabel, WEEKDAY_OPTS } from './Crud.jsx';
import { teacherOpts, roomOpts, subjectOpts } from './configs.jsx';
import { ChangeEditor } from './ChangeEditor.jsx';
import {
  addDays, startOfWeek, ymd, toMin, hhmm, isoWeek, fmtDate, WEEKDAYS_SHORT, inRange, timetableName,
} from '../lib/util.js';

const PX = 1.05;

function LessonModal({ initial, date, onClose }) {
  const { db, save, remove, notify, fail } = useAdmin();
  const [tab, setTab] = useState(date && initial.id ? 'change' : 'lesson');
  const [row, setRow] = useState(initial);
  const [busy, setBusy] = useState(false);
  const periods = [...db.periods].sort((a, b) => a.sort - b.sort);
  const startP = periods.find((p) => hhmm(p.start_time) === hhmm(row.start_time));
  const endP = periods.find((p) => hhmm(p.end_time) === hhmm(row.end_time));
  const isNew = !initial.id;

  async function submit() {
    if (!row.weekday || !row.start_time || !row.end_time) return fail('Wochentag und Zeit sind Pflicht.');
    if (toMin(row.end_time) <= toMin(row.start_time)) return fail('Das Ende muss nach dem Beginn liegen.');
    if (!row.subject_id && !row.title) return fail('Bitte ein Fach oder einen Titel angeben.');
    setBusy(true);
    try {
      await save('lessons', row);
      notify('Stunde gespeichert');
      onClose();
    } catch (e) {
      fail(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function del() {
    const n = (row.student_ids || []).length + (row.class_ids || []).length;
    if (!window.confirm(`Diese Stunde komplett löschen${n > 1 ? ' (für alle zugeordneten Schüler und Klassen)' : ''}?`)) return;
    await remove('lessons', row.id);
    notify('Gelöscht');
    onClose();
  }

  const lessonForm = (
    <div className="form-grid">
      <div>
        <label className="fl">Wochentag *</label>
        <select className="sel" value={row.weekday || ''} onChange={(e) => setRow({ ...row, weekday: Number(e.target.value) })}>
          {WEEKDAY_OPTS.slice(0, 6).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <div style={{ flex: 1 }}>
          <label className="fl">Von Stunde</label>
          <select
            className="sel"
            value={startP?.id || ''}
            onChange={(e) => {
              const p = periods.find((x) => x.id === e.target.value);
              if (!p) return;
              const next = { ...row, start_time: p.start_time };
              if (!row.end_time || toMin(row.end_time) <= toMin(p.start_time)) next.end_time = p.end_time;
              setRow(next);
            }}
          >
            <option value="">eigene Zeit</option>
            {periods.map((p) => <option key={p.id} value={p.id}>{p.label} ({hhmm(p.start_time)})</option>)}
          </select>
        </div>
        <div style={{ flex: 1 }}>
          <label className="fl">Bis Stunde</label>
          <select
            className="sel"
            value={endP?.id || ''}
            onChange={(e) => {
              const p = periods.find((x) => x.id === e.target.value);
              if (p) setRow({ ...row, end_time: p.end_time });
            }}
          >
            <option value="">eigene Zeit</option>
            {periods.map((p) => <option key={p.id} value={p.id}>{p.label} ({hhmm(p.end_time)})</option>)}
          </select>
        </div>
      </div>
      <Field f={{ key: 'start_time', label: 'Beginn', type: 'time' }} row={row} setRow={setRow} />
      <Field f={{ key: 'end_time', label: 'Ende', type: 'time' }} row={row} setRow={setRow} />
      <Field f={{ key: 'subject_id', label: 'Fach', type: 'select', options: subjectOpts }} row={row} setRow={setRow} />
      <Field f={{ key: 'teacher_id', label: 'Lehrer', type: 'select', options: teacherOpts }} row={row} setRow={setRow} />
      <Field f={{ key: 'room_id', label: 'Raum', type: 'select', options: roomOpts }} row={row} setRow={setRow} />
      <Field f={{ key: 'class_text', label: 'Klasse / Kurs (4. Zeile)', placeholder: 'z. B. 11EB1,11EB2' }} row={row} setRow={setRow} />
      <Field f={{ key: 'title', label: 'Titel (falls kein Fach)', placeholder: 'z. B. AG' }} row={row} setRow={setRow} />
      <Field f={{ key: 'note', label: 'Information zur Stunde (dauerhaft)' }} row={row} setRow={setRow} />
      <Field f={{ key: 'link_url', label: 'Link (z. B. itslearning-Kurs)', placeholder: 'https://' }} row={row} setRow={setRow} />
      <Field f={{ key: 'valid_from', label: 'Gültig ab', type: 'date', help: 'Leer = immer' }} row={row} setRow={setRow} />
      <Field f={{ key: 'valid_to', label: 'Gültig bis', type: 'date', help: 'Gleiches Datum wie „ab“ = einmalige Stunde' }} row={row} setRow={setRow} />
      <Field f={{ key: 'class_ids', label: 'Ganze Klassen in dieser Stunde', type: 'classes' }} row={row} setRow={setRow} />
      <Field f={{ key: 'student_ids', label: 'Zusätzlich einzelne Schüler (Kurs)', type: 'students' }} row={row} setRow={setRow} />
    </div>
  );

  return (
    <Modal
      wide
      title={isNew ? 'Neue Stunde' : `Stunde: ${db.subjects.find((s) => s.id === row.subject_id)?.short || row.title || ''}`}
      onClose={onClose}
      footer={
        tab === 'lesson' ? (
          <>
            {!isNew && <button className="btn danger left" onClick={del}>Stunde löschen</button>}
            <button className="btn" onClick={onClose}>Abbrechen</button>
            <button className="btn primary" onClick={submit} disabled={busy}>{busy ? 'Speichern …' : 'Speichern'}</button>
          </>
        ) : null
      }
    >
      {!isNew && date && (
        <div className="toolbar">
          <button className={'btn' + (tab === 'change' ? ' primary' : '')} onClick={() => setTab('change')}>
            Nur am {fmtDate(date)} ändern (Entfall/Vertretung)
          </button>
          <button className={'btn' + (tab === 'lesson' ? ' primary' : '')} onClick={() => setTab('lesson')}>
            Regelmäßige Stunde bearbeiten
          </button>
        </div>
      )}
      {tab === 'change' ? <ChangeEditor lesson={initial} date={date} onDone={onClose} /> : lessonForm}
    </Modal>
  );
}

function CopyModal({ target, onClose }) {
  const { db, save, notify, fail } = useAdmin();
  const [src, setSrc] = useState('');
  const [busy, setBusy] = useState(false);
  const others = db.students.filter((s) => s.id !== target.id).sort((a, b) => studentLabel(a).localeCompare(studentLabel(b)));
  const srcLessons = db.lessons.filter((l) => l.student_ids.includes(src));
  async function run() {
    setBusy(true);
    try {
      for (const l of srcLessons) {
        if (!l.student_ids.includes(target.id)) await save('lessons', { id: l.id, student_ids: [...l.student_ids, target.id] });
      }
      notify(`${srcLessons.length} Stunden übernommen`);
      onClose();
    } catch (e) {
      fail(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={`Stundenplan übernehmen für ${target.first_name} ${target.last_name}`}
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>Abbrechen</button>
          <button className="btn primary" disabled={!src || busy} onClick={run}>{srcLessons.length} Stunden übernehmen</button>
        </>
      }
    >
      <p className="muted" style={{ marginTop: 0 }}>
        Der Schüler wird in alle Stunden des gewählten Schülers eingetragen (gemeinsame Kurse). Änderungen an diesen
        Stunden gelten dann für beide.
      </p>
      <select className="sel" value={src} onChange={(e) => setSrc(e.target.value)}>
        <option value="">— Schüler wählen —</option>
        {others.map((s) => (
          <option key={s.id} value={s.id}>
            {studentLabel(s)} – {db.lessons.filter((l) => l.student_ids.includes(s.id)).length} Stunden
          </option>
        ))}
      </select>
    </Modal>
  );
}

export default function TimetableEditor() {
  const { db, save, notify, fail } = useAdmin();
  const students = [...db.students].sort((a, b) => studentLabel(a).localeCompare(studentLabel(b)));
  const classes = [...db.classes].sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true }));
  const [selRaw, setSel] = useState('');
  const [week, setWeek] = useState(() => startOfWeek(new Date()));
  const [edit, setEdit] = useState(null);
  const [copying, setCopying] = useState(false);
  const valid = (v) => (v.startsWith('c:') ? classes.some((c) => 'c:' + c.id === v) : students.some((x) => 's:' + x.id === v));
  const sel = selRaw && valid(selRaw) ? selRaw : classes[0] ? 'c:' + classes[0].id : students[0] ? 's:' + students[0].id : '';
  const isClass = sel.startsWith('c:');
  const selId = sel.slice(2);
  const sid = isClass ? null : selId;
  const klass = isClass ? classes.find((c) => c.id === selId) : null;
  const student = !isClass ? db.students.find((x) => x.id === selId) : null;
  const target = klass || student;
  const periods = [...db.periods].sort((a, b) => a.sort - b.sort);
  const dayStart = periods.length ? Math.min(...periods.map((p) => toMin(p.start_time))) : 480;
  const dayEnd = periods.length ? Math.max(...periods.map((p) => toMin(p.end_time))) : 960;
  const y = (m) => (m - dayStart) * PX;
  const days = Array.from({ length: 5 }, (_, i) => addDays(week, i));
  const todayStr = ymd(new Date());

  const lessons = useMemo(
    () =>
      db.lessons.filter((l) =>
        isClass
          ? (l.class_ids || []).includes(selId)
          : l.student_ids.includes(selId) || (student?.class_id && (l.class_ids || []).includes(student.class_id))
      ),
    [db.lessons, isClass, selId, student]
  );
  const newIds = isClass ? { class_ids: [selId], student_ids: [] } : { student_ids: [selId], class_ids: [] };

  async function clearPlan() {
    const own = isClass ? lessons : lessons.filter((l) => l.student_ids.includes(selId));
    const name = isClass ? `Klasse ${klass.name}` : `${student.first_name} ${student.last_name}`;
    if (!window.confirm(`${name} aus ${own.length} Stunden entfernen?`)) return;
    try {
      for (const l of own)
        await save(
          'lessons',
          isClass
            ? { id: l.id, class_ids: (l.class_ids || []).filter((x) => x !== selId) }
            : { id: l.id, student_ids: l.student_ids.filter((x) => x !== selId) }
        );
      notify('Stundenplan geleert');
    } catch (e) {
      fail(e.message);
    }
  }

  return (
    <div>
      <h1>Stundenpläne <span className="muted" style={{ fontSize: 16, fontWeight: 400 }}>· {db.school?.name}</span></h1>
      <p className="lead">
        Klasse oder Schüler wählen. Freies Feld anklicken = neue Stunde. Stunde anklicken = Entfall/Vertretung/Prüfung für
        diesen Tag oder dauerhaft ändern. Stunden einer Klasse bekommen alle Schüler der Klasse automatisch.
      </p>
      <div className="panel">
        <div className="toolbar">
          <select className="sel" style={{ maxWidth: 340 }} value={sel} onChange={(e) => setSel(e.target.value)}>
            {!classes.length && !students.length && <option value="">Erst Klassen oder Schüler anlegen</option>}
            {classes.length > 0 && (
              <optgroup label="Klassen">
                {classes.map((c) => <option key={c.id} value={'c:' + c.id}>Klasse {c.name}</option>)}
              </optgroup>
            )}
            {students.length > 0 && (
              <optgroup label="Schüler">
                {students.map((x) => <option key={x.id} value={'s:' + x.id}>{studentLabel(x)}</option>)}
              </optgroup>
            )}
          </select>
          {student && <span className="muted">Im Plan: <b>{timetableName(student)}</b> · {lessons.length} Stunden</span>}
          {klass && <span className="muted">{db.students.filter((x) => x.class_id === klass.id).length} Schüler · {lessons.length} Stunden</span>}
          <div className="grow" />
          <button className="btn" onClick={() => setWeek(addDays(week, -7))}>‹</button>
          <button className="btn" onClick={() => setWeek(startOfWeek(new Date()))}>KW {isoWeek(week)} · Heute</button>
          <button className="btn" onClick={() => setWeek(addDays(week, 7))}>›</button>
        </div>
        {target && (
          <div className="toolbar">
            <button className="btn primary" onClick={() => setEdit({ row: { weekday: 1, ...newIds }, date: null })}>+ Stunde anlegen</button>
            {student && <button className="btn" onClick={() => setCopying(true)}>Plan von anderem Schüler übernehmen</button>}
            {lessons.length > 0 && <button className="btn danger" onClick={clearPlan}>Plan leeren</button>}
          </div>
        )}
        {target && (
          <div style={{ overflowX: 'auto' }}>
            <div className="te-grid">
              <div className="hd">KW {isoWeek(week)}</div>
              {days.map((d) => (
                <div key={ymd(d)} className={'hd' + (ymd(d) === todayStr ? ' today' : '')}>
                  {WEEKDAYS_SHORT[d.getDay()]} {fmtDate(d).slice(0, 6)}
                </div>
              ))}
              <div className="te-time" style={{ height: y(dayEnd) + 4 }}>
                {periods.map((p) => (
                  <div key={p.id} className="te-pl" style={{ top: y(toMin(p.start_time)) + 2 }}>
                    <b>{p.label}</b> <span>{hhmm(p.start_time)}</span>
                  </div>
                ))}
              </div>
              {days.map((d, di) => {
                const ds = ymd(d);
                const wd = di + 1;
                const dayLessons = lessons
                  .filter((l) => l.weekday === wd && inRange(ds, l.valid_from, l.valid_to))
                  .sort((a, b) => toMin(a.start_time) - toMin(b.start_time));
                return (
                  <div key={ds} className="te-col" style={{ height: y(dayEnd) + 4 }}>
                    {periods.map((p) => (
                      <div
                        key={p.id}
                        className="te-slot"
                        title="Neue Stunde"
                        style={{ top: y(toMin(p.start_time)), height: (toMin(p.end_time) - toMin(p.start_time)) * PX }}
                        onClick={() =>
                          setEdit({ row: { weekday: wd, start_time: p.start_time, end_time: p.end_time, ...newIds }, date: null })
                        }
                      />
                    ))}
                    {dayLessons.map((l) => {
                      const sub = db.subjects.find((s) => s.id === l.subject_id);
                      const ch = db.lesson_changes.find((c) => c.lesson_id === l.id && c.date === ds);
                      const t = db.teachers.find((x) => x.id === l.teacher_id);
                      const r = db.rooms.find((x) => x.id === l.room_id);
                      return (
                        <button
                          key={l.id}
                          className={'te-les ' + (ch ? (ch.type === 'substitution' ? 'sub' : ch.type === 'exam' ? 'info' : ch.type === 'none' ? '' : ch.type) : '')}
                          style={{ top: y(toMin(l.start_time)) + 1, height: (toMin(l.end_time) - toMin(l.start_time)) * PX - 2 }}
                          onClick={() => setEdit({ row: l, date: ds })}
                        >
                          <span className="bar" style={{ background: sub?.color || '#999' }} />
                          <b>{sub?.short || l.title}</b> {t?.short} · {r?.short}
                          {(l.class_ids || []).length > 0 && (
                            <div className="muted">Kl. {(l.class_ids || []).map((id) => db.classes.find((c) => c.id === id)?.name).join(', ')}</div>
                          )}
                          {l.student_ids.length > 1 && <div className="muted">{l.student_ids.length} Schüler</div>}
                          {ch?.note && <div className="muted">{ch.note}</div>}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        )}
        <div className="legend">
          <span className="l-c">Entfall</span>
          <span className="l-s">Vertretung / Lehrer fehlt</span>
          <span className="l-i">Prüfung / Info / Raumänderung</span>
        </div>
      </div>
      {edit && <LessonModal initial={edit.row} date={edit.date} onClose={() => setEdit(null)} />}
      {copying && student && <CopyModal target={student} onClose={() => setCopying(false)} />}
    </div>
  );
}
