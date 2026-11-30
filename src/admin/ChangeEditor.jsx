import { useState } from 'react';
import { useAdmin } from './AdminApp.jsx';
import { teacherOpts, roomOpts, subjectOpts } from './configs.jsx';
import { fmtDateLong, hhmm } from '../lib/util.js';

export const CHANGE_TYPES = [
  { value: '', label: 'Normal (keine Änderung)' },
  { value: 'cancel', label: 'Entfall – Stunde fällt aus (rot, durchgestrichen)' },
  { value: 'substitution', label: 'Vertretung / Lehrer fehlt (grün umrandet, Lehrer grün durchgestrichen)' },
  { value: 'exam', label: 'Prüfung / Klausur / Test (orange, Badge „PRÜFUNG“)' },
  { value: 'room', label: 'Raumänderung (orange)' },
  { value: 'info', label: 'Information / Hinweis (orange mit ⓘ)' },
];

export const typeTag = (t) =>
  ({
    cancel: <span className="tag red">Entfall</span>,
    substitution: <span className="tag green">Vertretung</span>,
    room: <span className="tag yellow">Raum</span>,
    info: <span className="tag yellow">Info</span>,
    exam: <span className="tag yellow">Prüfung</span>,
    none: <span className="tag">Hausaufgaben</span>,
  })[t] || null;

/** Formular für eine Änderung einer Stunde an einem bestimmten Datum */
export function ChangeEditor({ lesson, date, onDone }) {
  const { db, save, remove, notify, fail } = useAdmin();
  const existing = db.lesson_changes.find((c) => c.lesson_id === lesson.id && c.date === date);
  const [c, setC] = useState(existing || { lesson_id: lesson.id, date, type: '' });
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setC({ ...c, [k]: v || null });

  async function submit() {
    setBusy(true);
    try {
      const type = c.type || (c.homework ? 'none' : '');
      if (!type) {
        if (existing) await remove('lesson_changes', existing.id);
      } else {
        await save('lesson_changes', { ...c, type, lesson_id: lesson.id, date });
      }
      notify('Änderung gespeichert');
      onDone && onDone();
    } catch (e) {
      fail(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <p className="muted" style={{ marginTop: 0 }}>
        Gilt nur für <b>{fmtDateLong(date)}</b>, {hhmm(lesson.start_time)}–{hhmm(lesson.end_time)}. Die regelmäßige Stunde bleibt unverändert.
      </p>
      <div className="form-grid">
        <div className="full">
          <label className="fl">Art der Änderung</label>
          <select className="sel" value={c.type === 'none' ? '' : c.type || ''} onChange={(e) => set('type', e.target.value)}>
            {CHANGE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
        {c.type === 'exam' && (
          <div className="full">
            <label className="fl">Prüfung – Titel (z. B. Klausur Bio 1)</label>
            <input className="inp" value={c.exam_title || ''} onChange={(e) => set('exam_title', e.target.value)} />
          </div>
        )}
        {c.type && c.type !== 'cancel' && c.type !== 'none' && c.type !== 'exam' && (
          <>
            <div>
              <label className="fl">{c.type === 'substitution' ? 'Vertretungslehrer (optional)' : 'Anderer Lehrer (optional)'}</label>
              <select className="sel" value={c.teacher_id || ''} onChange={(e) => set('teacher_id', e.target.value)}>
                <option value="">— keiner —</option>
                {teacherOpts(db).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="fl">Neuer Raum (optional)</label>
              <select className="sel" value={c.room_id || ''} onChange={(e) => set('room_id', e.target.value)}>
                <option value="">— gleicher Raum —</option>
                {roomOpts(db).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="fl">Anderes Fach (optional)</label>
              <select className="sel" value={c.subject_id || ''} onChange={(e) => set('subject_id', e.target.value)}>
                <option value="">— gleiches Fach —</option>
                {subjectOpts(db).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </>
        )}
        {c.type && c.type !== 'none' && (
          <div className="full">
            <label className="fl">Information zur Stunde (sieht der Schüler beim Antippen)</label>
            <input className="inp" value={c.note || ''} onChange={(e) => set('note', e.target.value)} placeholder="z. B. Klausur / Aufgaben auf itslearning" />
          </div>
        )}
        <div className="full">
          <label className="fl">Hausaufgaben (eine Zeile pro Aufgabe)</label>
          <textarea className="ta" style={{ minHeight: 70 }} value={c.homework || ''} onChange={(e) => set('homework', e.target.value)} />
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
        <button className="btn primary" onClick={submit} disabled={busy}>{busy ? 'Speichern …' : 'Änderung speichern'}</button>
      </div>
    </div>
  );
}
