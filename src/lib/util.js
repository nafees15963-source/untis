export const WEEKDAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
export const WEEKDAYS_SHORT = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'];
export const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export const MONTHS_SHORT = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'];
export const MONTHS_TINY = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

const pad = (n) => String(n).padStart(2, '0');

export function ymd(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function parseYmd(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function addDays(d, n) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}
export function startOfWeek(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const wd = (x.getDay() + 6) % 7;
  return addDays(x, -wd);
}
export function isoWeekday(d) {
  return d.getDay() === 0 ? 7 : d.getDay();
}
export function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - y0) / 86400000 + 1) / 7);
}
export function isWeekend(d) {
  return d.getDay() === 0 || d.getDay() === 6;
}
export function toMin(t) {
  if (!t) return 0;
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}
export function hhmm(t) {
  return t ? t.slice(0, 5) : '';
}
export function nowMin(now = new Date()) {
  return now.getHours() * 60 + now.getMinutes();
}
export function fmtDate(s) {
  if (!s) return '';
  const d = typeof s === 'string' ? parseYmd(s.slice(0, 10)) : s;
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
}
export function fmtDateLong(s) {
  const d = typeof s === 'string' ? parseYmd(s.slice(0, 10)) : s;
  return `${WEEKDAYS_SHORT[d.getDay()].replace('.', '')}., ${fmtDate(d)}`;
}
export function fmtShortDay(iso) {
  const d = new Date(iso);
  return `${d.getDate()}. ${MONTHS_SHORT[d.getMonth()]}`;
}

/** Anzeigename im Stundenplan: Nachname + erste 3 Buchstaben des Vornamens, z. B. "AhmedNaf" */
export function timetableName(me) {
  if (!me) return '';
  const ln = (me.last_name || '').replace(/\s+/g, '');
  const fn = (me.first_name || '').replace(/\s+/g, '').slice(0, 3);
  return ln + fn;
}
export function initials(me) {
  if (!me) return '';
  return ((me.first_name || '')[0] || '') + ((me.last_name || '')[0] || '');
}
export function inRange(date, from, to) {
  if (from && date < from) return false;
  if (to && date > to) return false;
  return true;
}

/** Alle Stunden eines Datums (inkl. Änderungen) für die Schüler-Ansicht */
export function lessonsForDate(data, date) {
  const dstr = ymd(date);
  const wd = isoWeekday(date);
  const holiday = (data.calendar || []).find(
    (c) => c.kind === 'holiday' && inRange(dstr, c.date_from, c.date_to || c.date_from)
  );
  if (holiday) return [];
  const byId = (arr, id) => (arr || []).find((x) => x.id === id);
  return (data.lessons || [])
    .filter((l) => l.weekday === wd && inRange(dstr, l.valid_from, l.valid_to))
    .map((l) => {
      const change = (data.changes || []).find((c) => c.lesson_id === l.id && c.date === dstr) || null;
      const exam =
        (data.exams || []).find(
          (e) =>
            e.date === dstr &&
            e.subject_id &&
            e.subject_id === l.subject_id &&
            (!e.start_time || (toMin(e.start_time) < toMin(l.end_time) && toMin(e.end_time || e.start_time) >= toMin(l.start_time)))
        ) || null;
      return {
        ...l,
        date: dstr,
        change,
        exam,
        subject: byId(data.subjects, change?.subject_id) || byId(data.subjects, l.subject_id),
        teacher: byId(data.teachers, l.teacher_id),
        newTeacher: change ? byId(data.teachers, change.teacher_id) : null,
        room: byId(data.rooms, l.room_id),
        newRoom: change ? byId(data.rooms, change.room_id) : null,
        s: toMin(l.start_time),
        e: toMin(l.end_time),
      };
    })
    .sort((a, b) => a.s - b.s);
}

export function linkify(text) {
  // [Titel](url) und nackte URLs -> Teile für React
  const parts = [];
  const re = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|(https?:\/\/[^\s]+)/g;
  let last = 0;
  let m;
  while ((m = re.exec(text || ''))) {
    if (m.index > last) parts.push({ t: text.slice(last, m.index) });
    parts.push({ t: m[1] || m[3], href: m[2] || m[3] });
    last = re.lastIndex;
  }
  if (last < (text || '').length) parts.push({ t: text.slice(last) });
  return parts;
}

export function genPassword(len = 8) {
  const a = 'abcdefghjkmnpqrstuvwxyz23456789';
  const arr = new Uint32Array(len);
  crypto.getRandomValues(arr);
  return Array.from(arr, (n) => a[n % a.length]).join('');
}

export function makeUsername(first, last) {
  const clean = (s) =>
    (s || '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^\p{L}\p{N}-]/gu, '');
  return `${clean(first)}.${clean(last)}`;
}
