import { fmtDate, hhmm, WEEKDAYS } from '../lib/util.js';
import { studentLabel } from './Crud.jsx';

const byId = (arr, id) => (arr || []).find((x) => x.id === id);
export const teacherOpts = (db) =>
  [...db.teachers].sort((a, b) => a.short.localeCompare(b.short)).map((t) => ({ value: t.id, label: t.short + (t.name ? ` – ${t.name}` : '') }));
export const subjectOpts = (db) =>
  [...db.subjects].sort((a, b) => a.short.localeCompare(b.short)).map((t) => ({ value: t.id, label: t.short + (t.name ? ` – ${t.name}` : '') }));
export const roomOpts = (db) =>
  [...db.rooms].sort((a, b) => a.short.localeCompare(b.short)).map((t) => ({ value: t.id, label: t.short + (t.name && t.name !== t.short ? ` – ${t.name}` : '') }));
export const studentOpts = (db) =>
  [...db.students].sort((a, b) => studentLabel(a).localeCompare(studentLabel(b))).map((s) => ({ value: s.id, label: studentLabel(s) }));

export const recipients = (r, db) => {
  const cls = (r.class_ids || []).map((id) => (
    <span key={id} className="tag yellow">Klasse {byId(db.classes, id)?.name || '?'}</span>
  ));
  const st = r.student_ids || [];
  if (!cls.length && !st.length) return <span className="tag blue">Alle Schüler</span>;
  return (
    <>
      {cls}
      {st.length > 3 ? (
        <span className="tag">{st.length} Schüler</span>
      ) : (
        st.map((id) => {
          const s = byId(db.students, id);
          return <span key={id} className="tag">{s ? `${s.first_name} ${s.last_name}` : '?'}</span>;
        })
      )}
    </>
  );
};

export const DEFAULT_PERIODS = [
  ['1', '07:55', '08:40'], ['2', '08:45', '09:30'], ['3', '09:50', '10:35'], ['4', '10:35', '11:20'],
  ['5', '11:40', '12:25'], ['6', '12:30', '13:15'], ['Mittag', '13:15', '14:00'], ['7', '14:05', '14:50'],
  ['8', '14:50', '15:35'], ['10.', '15:35', '16:00'], ['11.', '16:00', '17:00'], ['12.', '17:00', '18:00'],
  ['13.', '18:00', '19:00'], ['14.', '19:00', '20:00'], ['15.', '20:00', '21:00'], ['16.', '21:00', '22:00'],
];

const STATUS = {
  open: <span className="tag yellow">offen</span>,
  excused: <span className="tag green">entschuldigt</span>,
  unexcused: <span className="tag red">nicht entschuldigt</span>,
};

export const CRUD_CONFIGS = {
  schools: {
    table: 'schools', title: 'Schulen', singular: 'Schule',
    lead: 'Jede Schule hat eigene Klassen, Schüler, Lehrer, Fächer, Räume, Zeitraster, Stundenpläne und Nachrichten. Oben links wählst du, welche Schule du gerade bearbeitest.',
    sort: (a, b) => a.name.localeCompare(b.name),
    defaults: () => ({ data: {} }),
    columns: [
      { label: 'Name (oben in der App)', render: (r) => <b>{r.name}</b> },
      { label: 'Klassen', render: (r, db) => (db.fullClasses || []).filter((c) => c.school_id === r.id).length },
      { label: 'Schüler', render: (r, db) => (db.fullStudents || []).filter((c) => c.school_id === r.id).length },
    ],
    rowActions: (r, { school, setSchoolId, go, notify }) =>
      school?.id === r.id ? (
        <span className="tag green" style={{ marginRight: 8 }}>ausgewählt</span>
      ) : (
        <button className="btn sm" style={{ marginRight: 6 }} onClick={() => { setSchoolId(r.id); notify(`Schule „${r.name}“ ausgewählt`); go('dash'); }}>
          Auswählen
        </button>
      ),
    beforeDelete: (r) => `Schule „${r.name}“ mit ALLEN Klassen, Schülern, Stundenplänen und Nachrichten endgültig löschen?`,
    fields: [{ key: 'name', label: 'Schulname', required: true, full: true }],
  },
  classes: {
    table: 'classes', title: 'Klassen', singular: 'Klasse',
    lead: 'Klassen der gewählten Schule. Stunden, Nachrichten und Termine kannst du ganzen Klassen zuweisen – neue Schüler der Klasse bekommen sie automatisch.',
    sort: (a, b) => a.name.localeCompare(b.name, 'de', { numeric: true }),
    search: (r) => r.name,
    columns: [
      { label: 'Klasse', render: (r) => <b>{r.name}</b> },
      { label: 'Schüler', render: (r, db) => db.students.filter((s) => s.class_id === r.id).length },
      { label: 'Stunden', render: (r, db) => db.lessons.filter((l) => (l.class_ids || []).includes(r.id)).length },
    ],
    fields: [{ key: 'name', label: 'Name', required: true, placeholder: 'z. B. 11EB1' }],
  },
  periods: {
    table: 'periods', title: 'Zeitraster', singular: 'Stunde',
    lead: 'Die Zeilen links im Stundenplan. Bezeichnung z. B. „1“, „Mittag“ oder „10.“.',
    sort: (a, b) => a.sort - b.sort || a.start_time.localeCompare(b.start_time),
    defaults: (db) => ({ sort: (db.periods.length ? Math.max(...db.periods.map((p) => p.sort)) : 0) + 1 }),
    extraTools: ({ db, save, notify, fail }) =>
      db.periods.length === 0 ? (
        <button
          className="btn"
          onClick={async () => {
            try {
              for (const [i, [label, s, e]] of DEFAULT_PERIODS.entries()) await save('periods', { sort: i + 1, label, start_time: s, end_time: e });
              notify('Standard-Zeitraster eingefügt');
            } catch (err) {
              fail(err.message);
            }
          }}
        >
          Standard-Zeitraster einfügen
        </button>
      ) : null,
    columns: [
      { label: 'Nr.', render: (r) => r.sort },
      { label: 'Bezeichnung', render: (r) => <b>{r.label}</b> },
      { label: 'Beginn', render: (r) => hhmm(r.start_time) },
      { label: 'Ende', render: (r) => hhmm(r.end_time) },
    ],
    fields: [
      { key: 'label', label: 'Bezeichnung', required: true },
      { key: 'sort', label: 'Reihenfolge', type: 'number', required: true },
      { key: 'start_time', label: 'Beginn', type: 'time', required: true },
      { key: 'end_time', label: 'Ende', type: 'time', required: true },
    ],
  },
  subjects: {
    table: 'subjects', title: 'Fächer', singular: 'Fach',
    lead: 'Kürzel und Farbe erscheinen im Stundenplan (farbiger Balken).',
    sort: (a, b) => a.short.localeCompare(b.short),
    search: (r) => `${r.short} ${r.name || ''}`,
    defaults: () => ({ color: '#1e88e5' }),
    columns: [
      { label: 'Kürzel', render: (r) => <><span className="swatch" style={{ background: r.color }} /><b>{r.short}</b></> },
      { label: 'Name', render: (r) => r.name },
    ],
    fields: [
      { key: 'short', label: 'Kürzel', required: true, placeholder: 'z. B. Mat' },
      { key: 'name', label: 'Name', placeholder: 'z. B. Mathematik' },
      { key: 'color', label: 'Farbe', type: 'color' },
    ],
  },
  teachers: {
    table: 'teachers', title: 'Lehrer', singular: 'Lehrer',
    lead: 'Lehrerkürzel für Stundenplan, Vertretungen, Mitteilungen und Sprechstunden.',
    sort: (a, b) => a.short.localeCompare(b.short),
    search: (r) => `${r.short} ${r.name || ''} ${r.email || ''}`,
    columns: [
      { label: 'Kürzel', render: (r) => <b>{r.short}</b> },
      { label: 'Name', render: (r) => r.name },
      { label: 'E-Mail', render: (r) => r.email },
    ],
    fields: [
      { key: 'short', label: 'Kürzel', required: true, placeholder: 'z. B. Bro' },
      { key: 'name', label: 'Name', placeholder: 'z. B. Frau Brown' },
      { key: 'email', label: 'E-Mail (nur Admin sichtbar)' },
    ],
  },
  rooms: {
    table: 'rooms', title: 'Räume', singular: 'Raum',
    lead: 'Räume mit Kürzel (im Stundenplan) und vollem Namen (in Details/Terminen).',
    sort: (a, b) => a.short.localeCompare(b.short),
    search: (r) => `${r.short} ${r.name || ''}`,
    columns: [
      { label: 'Kürzel', render: (r) => <b>{r.short}</b> },
      { label: 'Name', render: (r) => r.name },
    ],
    fields: [
      { key: 'short', label: 'Kürzel', required: true, placeholder: 'z. B. K 1.2' },
      { key: 'name', label: 'Name', placeholder: 'z. B. Biologieraum 1' },
    ],
  },
  announcements: {
    table: 'announcements', title: 'Tagesnachrichten', singular: 'Tagesnachricht',
    lead: 'Die orangen Karten auf der Startseite („es werden vertreten: …“). Links: [Text](https://…) oder einfach die URL einfügen.',
    wide: true,
    sort: (a, b) => (b.date_from || '').localeCompare(a.date_from || '') || a.sort - b.sort,
    search: (r) => `${r.title || ''} ${r.body}`,
    defaults: () => {
      const t = new Date();
      const d = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
      return { date_from: d, date_to: d, student_ids: [], class_ids: [], sort: 0 };
    },
    columns: [
      { label: 'Zeitraum', render: (r) => (r.date_from || r.date_to ? `${fmtDate(r.date_from) || '…'} – ${fmtDate(r.date_to) || '…'}` : <span className="tag">immer</span>) },
      { label: 'Titel', render: (r) => r.title || <span className="muted">—</span> },
      { label: 'Text', render: (r) => <span style={{ whiteSpace: 'pre-wrap' }}>{r.body.length > 120 ? r.body.slice(0, 120) + '…' : r.body}</span> },
      { label: 'An', render: recipients },
    ],
    fields: [
      { key: 'title', label: 'Titel (optional)', placeholder: 'z. B. Infos' },
      { key: 'sort', label: 'Reihenfolge', type: 'number' },
      { key: 'body', label: 'Text', type: 'textarea', required: true, placeholder: 'es werden vertreten: BrK, Koc, Dau …' },
      { key: 'date_from', label: 'Anzeigen ab', type: 'date', help: 'Leer = sofort' },
      { key: 'date_to', label: 'Anzeigen bis', type: 'date', help: 'Leer = unbegrenzt' },
      { key: 'class_ids', label: 'An ganze Klassen', type: 'classes' },
      { key: 'student_ids', label: 'An einzelne Schüler', type: 'students', emptyMeansAll: true },
    ],
  },
  messages: {
    table: 'messages', title: 'Mitteilungen', singular: 'Mitteilung',
    lead: 'Nachrichten im Tab „Mitteilungen“. Absender ist ein Lehrer (oder ein freier Name).',
    wide: true,
    sort: (a, b) => b.sent_at.localeCompare(a.sent_at),
    search: (r) => `${r.subject} ${r.body} ${r.sender_name || ''}`,
    defaults: () => ({ sent_at: new Date().toISOString(), student_ids: [], class_ids: [] }),
    columns: [
      { label: 'Datum', render: (r) => fmtDate(r.sent_at.slice(0, 10)) },
      { label: 'Von', render: (r, db) => r.sender_name || byId(db.teachers, r.sender_teacher_id)?.short || '—' },
      { label: 'Betreff', render: (r) => <b>{r.subject}</b> },
      { label: 'An', render: recipients },
    ],
    fields: [
      { key: 'sender_teacher_id', label: 'Absender (Lehrer)', type: 'select', options: teacherOpts },
      { key: 'sender_name', label: 'oder freier Absendername', placeholder: 'z. B. Sekretariat', help: 'Überschreibt den Lehrer, falls ausgefüllt' },
      { key: 'subject', label: 'Betreff', required: true, full: true },
      { key: 'body', label: 'Nachricht', type: 'textarea', required: true },
      { key: 'sent_at', label: 'Datum', type: 'datetime' },
      { key: 'class_ids', label: 'An ganze Klassen', type: 'classes' },
      { key: 'student_ids', label: 'An einzelne Schüler', type: 'students', emptyMeansAll: true },
    ],
  },
  exams: {
    table: 'exams', title: 'Termine & Klausuren', singular: 'Termin',
    lead: 'Erscheint unter „Meine Termine“.',
    wide: true,
    sort: (a, b) => a.date.localeCompare(b.date),
    search: (r, db) => `${r.title} ${r.class_text || ''} ${byId(db.subjects, r.subject_id)?.short || ''}`,
    defaults: () => ({ student_ids: [], class_ids: [] }),
    columns: [
      { label: 'Datum', render: (r) => fmtDate(r.date) },
      { label: 'Fach', render: (r, db) => byId(db.subjects, r.subject_id)?.short || '—' },
      { label: 'Titel', render: (r) => <b>{r.title}</b> },
      { label: 'Raum', render: (r, db) => byId(db.rooms, r.room_id)?.short || '' },
      { label: 'Für', render: recipients },
    ],
    fields: [
      { key: 'date', label: 'Datum', type: 'date', required: true },
      { key: 'subject_id', label: 'Fach', type: 'select', options: subjectOpts },
      { key: 'title', label: 'Titel', required: true, placeholder: 'z. B. Klausur Bio 1' },
      { key: 'class_text', label: 'Klasse / Kurs', placeholder: 'z. B. Klausur 11E.1' },
      { key: 'start_time', label: 'Beginn', type: 'time' },
      { key: 'end_time', label: 'Ende', type: 'time' },
      { key: 'room_id', label: 'Raum', type: 'select', options: roomOpts },
      { key: 'note', label: 'Notiz' },
      { key: 'class_ids', label: 'Für ganze Klassen', type: 'classes' },
      { key: 'student_ids', label: 'Für einzelne Schüler', type: 'students', emptyMeansAll: true },
    ],
  },
  absences: {
    table: 'absences', title: 'Abwesenheiten / Fehlstunden', singular: 'Abwesenheit',
    lead: 'Fehlzeiten eintragen und entschuldigen. Erscheint beim Schüler unter „Meine Abwesenheiten“.',
    sort: (a, b) => b.date_from.localeCompare(a.date_from),
    search: (r, db) => {
      const s = byId(db.students, r.student_id);
      return `${s ? studentLabel(s) : ''} ${r.reason || ''}`;
    },
    defaults: () => ({ status: 'open' }),
    columns: [
      { label: 'Schüler', render: (r, db) => { const s = byId(db.students, r.student_id); return s ? studentLabel(s) : '?'; } },
      { label: 'Datum', render: (r) => `${fmtDate(r.date_from)}${r.date_to && r.date_to !== r.date_from ? ' – ' + fmtDate(r.date_to) : ''}` },
      { label: 'Zeit', render: (r) => (r.start_time ? `${hhmm(r.start_time)}–${hhmm(r.end_time)}` : 'ganztägig') },
      { label: 'Grund', render: (r) => r.reason },
      { label: 'Status', render: (r) => STATUS[r.status] },
    ],
    rowActions: (r, { save, notify, fail }) =>
      r.status !== 'excused' ? (
        <button
          className="btn sm"
          style={{ marginRight: 6 }}
          onClick={() => save('absences', { id: r.id, status: 'excused' }).then(() => notify('Entschuldigt'), (e) => fail(e.message))}
        >
          ✓ Entschuldigen
        </button>
      ) : null,
    fields: [
      { key: 'student_id', label: 'Schüler', type: 'select', options: studentOpts, required: true, full: true },
      { key: 'date_from', label: 'Von (Datum)', type: 'date', required: true },
      { key: 'date_to', label: 'Bis (Datum)', type: 'date' },
      { key: 'start_time', label: 'Von (Uhrzeit)', type: 'time', help: 'Leer = ganztägig' },
      { key: 'end_time', label: 'Bis (Uhrzeit)', type: 'time' },
      { key: 'reason', label: 'Grund', placeholder: 'z. B. Krankheit' },
      {
        key: 'status', label: 'Status', type: 'select', required: true,
        options: [
          { value: 'open', label: 'Offen' },
          { value: 'excused', label: 'Entschuldigt' },
          { value: 'unexcused', label: 'Nicht entschuldigt' },
        ],
      },
      { key: 'note', label: 'Notiz', full: true },
    ],
  },
  office_hours: {
    table: 'office_hours', title: 'Sprechstunden', singular: 'Sprechstunde',
    lead: 'Sprechstunden der Lehrer (Start → Sprechstunden).',
    sort: (a, b) => (a.weekday || 9) - (b.weekday || 9),
    columns: [
      { label: 'Lehrer', render: (r, db) => byId(db.teachers, r.teacher_id)?.short || '—' },
      { label: 'Tag', render: (r) => (r.weekday ? WEEKDAYS[r.weekday % 7] : '') },
      { label: 'Zeit', render: (r) => `${hhmm(r.start_time)}${r.end_time ? '–' + hhmm(r.end_time) : ''}` },
      { label: 'Raum', render: (r, db) => byId(db.rooms, r.room_id)?.short || '' },
      { label: 'Notiz', render: (r) => r.note },
    ],
    fields: [
      { key: 'teacher_id', label: 'Lehrer', type: 'select', options: teacherOpts, required: true },
      { key: 'weekday', label: 'Wochentag', type: 'weekday' },
      { key: 'start_time', label: 'Beginn', type: 'time' },
      { key: 'end_time', label: 'Ende', type: 'time' },
      { key: 'room_id', label: 'Raum', type: 'select', options: roomOpts },
      { key: 'note', label: 'Notiz', placeholder: 'z. B. nach Vereinbarung' },
    ],
  },
  calendar_events: {
    table: 'calendar_events', title: 'Schuljahreskalender', singular: 'Eintrag',
    lead: 'Ferien blenden im Stundenplan die Stunden aus. Andere Einträge erscheinen, wenn der Schüler „Schuljahreskalender“ im Menü aktiviert.',
    sort: (a, b) => a.date_from.localeCompare(b.date_from),
    defaults: () => ({ kind: 'holiday' }),
    columns: [
      { label: 'Zeitraum', render: (r) => `${fmtDate(r.date_from)}${r.date_to ? ' – ' + fmtDate(r.date_to) : ''}` },
      { label: 'Titel', render: (r) => <b>{r.title}</b> },
      { label: 'Art', render: (r) => ({ holiday: 'Ferien/Feiertag', event: 'Veranstaltung', exam: 'Prüfung', other: 'Sonstiges' })[r.kind] },
    ],
    fields: [
      { key: 'title', label: 'Titel', required: true, full: true },
      { key: 'date_from', label: 'Von', type: 'date', required: true },
      { key: 'date_to', label: 'Bis', type: 'date' },
      {
        key: 'kind', label: 'Art', type: 'select', required: true,
        options: [
          { value: 'holiday', label: 'Ferien / Feiertag (kein Unterricht)' },
          { value: 'event', label: 'Veranstaltung' },
          { value: 'exam', label: 'Prüfung' },
          { value: 'other', label: 'Sonstiges' },
        ],
      },
      { key: 'note', label: 'Notiz' },
    ],
  },
  news: {
    table: 'news', title: 'Was gibt es Neues', singular: 'Versionshinweis',
    lead: 'Einträge unter Profil → „Was gibt es Neues“. Jede Zeile wird ein Aufzählungspunkt. Die Karte auf der Startseite stellst du unter Einstellungen ein.',
    sort: (a, b) => b.date.localeCompare(a.date),
    defaults: (db) => ({ version: db.settings?.version || '', date: new Date().toISOString().slice(0, 10) }),
    columns: [
      { label: 'Version', render: (r) => <b>{r.version}</b> },
      { label: 'Datum', render: (r) => fmtDate(r.date) },
      { label: 'Inhalt', render: (r) => r.body },
    ],
    fields: [
      { key: 'version', label: 'Version' },
      { key: 'date', label: 'Datum', type: 'date', required: true },
      { key: 'body', label: 'Inhalt (eine Zeile pro Punkt)', type: 'textarea', required: true },
    ],
  },
};
