import { useEffect, useState } from 'react';
import { useApp } from './StudentApp.jsx';
import { BackButton, TopBar, Row, Skeleton, RichText } from './ui.jsx';
import {
  IconFilter, IconSearch, IconExam, IconSprechstunden, IconAbwesenheit, IconBook, IconHeadset, IconAppWindow,
  IconPortrait, IconDoc, IconLock, IconOpenSource, IconEye, IconEyeOff, IconClearFilled,
  IconClock, IconCheckCircle, IconXCircle, IconInfo, IconChevronRight, IconCheck,
} from './icons.jsx';
import { rpc } from '../lib/api.js';
import {
  fmtDate, fmtDateLong, hhmm, WEEKDAYS, ymd, MONTHS, MONTHS_SHORT, parseYmd, initials, fmtShortDay,
} from '../lib/util.js';

function Page({ children, white, className = '' }) {
  return <div className={'page slide-in ' + (white ? 'white ' : 'bg ') + className}>{children}</div>;
}

function useSearchFilter() {
  const [search, setSearch] = useState(null);
  const btn = (
    <button className="round-btn" aria-label="Suchen" onClick={() => setSearch(search === null ? '' : null)}>
      <IconSearch size={28} />
    </button>
  );
  const box =
    search !== null ? (
      <div className="search-row">
        <input autoFocus placeholder="Suchen" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
    ) : null;
  const match = (...vals) => !search || vals.some((v) => (v || '').toLowerCase().includes(search.toLowerCase()));
  return { btn, box, match };
}

function FilterButton({ active, onClick }) {
  return (
    <button className="round-btn muted" aria-label="Filter" onClick={onClick} style={active ? { color: 'var(--orange)' } : null}>
      <IconFilter size={28} />
    </button>
  );
}

const byId = (arr, id) => (arr || []).find((x) => x.id === id);

/* ---------- Meine Termine ---------- */
function ExamsPage() {
  const { data, loading } = useApp();
  const { btn, box, match } = useSearchFilter();
  const [all, setAll] = useState(false);
  const todayStr = ymd(new Date());
  const exams = (data?.exams || []).filter((e) => (all || e.date >= todayStr));
  const last = exams.length ? exams[exams.length - 1].date : null;
  const items = exams
    .map((e) => ({ ...e, subject: byId(data.subjects, e.subject_id), room: byId(data.rooms, e.room_id) }))
    .filter((e) => match(e.title, e.subject?.name, e.subject?.short, e.class_text, e.room?.name));
  const groups = [];
  items.forEach((e) => {
    const g = groups[groups.length - 1];
    if (g && g.date === e.date) g.items.push(e);
    else groups.push({ date: e.date, items: [e] });
  });
  return (
    <Page>
      <TopBar
        left={<BackButton />}
        title="Meine Termine"
        subtitle={last ? `bis ${fmtDate(last)}` : null}
        loading={loading}
        right={
          <>
            <FilterButton active={all} onClick={() => setAll(!all)} />
            {btn}
          </>
        }
      />
      {box}
      {!data ? (
        <Skeleton />
      ) : groups.length === 0 ? (
        <div className="empty">Keine Termine</div>
      ) : (
        groups.map((g) => (
          <div key={g.date}>
            <div className="date-h">{fmtDateLong(g.date)}</div>
            {g.items.map((e) => (
              <div key={e.id} className="ev-card" style={{ marginBottom: 12 }}>
                <span className="ic"><IconExam size={30} /></span>
                <div className="lines">
                  {e.subject && <div>{e.subject.name ? `${e.subject.name} (${e.subject.short})` : e.subject.short}</div>}
                  {e.title && <div>{e.title}</div>}
                  {e.class_text && <div>{e.class_text}</div>}
                  {(e.start_time || e.end_time) && (
                    <div>{hhmm(e.start_time)}{e.end_time ? ` – ${hhmm(e.end_time)}` : ''}</div>
                  )}
                  {e.room && <div>{e.room.short}{e.room.name && e.room.name !== e.room.short ? ` (${e.room.name})` : ''}</div>}
                  {e.note && <div className="sm">{e.note}</div>}
                </div>
              </div>
            ))}
          </div>
        ))
      )}
    </Page>
  );
}

/* ---------- Sprechstunden ---------- */
function OfficeHoursPage() {
  const { data, loading } = useApp();
  const { btn, box, match } = useSearchFilter();
  const [showAll, setShowAll] = useState(true);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 450);
    return () => clearTimeout(t);
  }, []);
  const items = (data?.office_hours || [])
    .map((o) => ({ ...o, teacher: byId(data.teachers, o.teacher_id), room: byId(data.rooms, o.room_id) }))
    .filter((o) => match(o.teacher?.short, o.teacher?.name, o.note, o.room?.short));
  return (
    <Page>
      <TopBar
        left={<BackButton />}
        title="Sprechstunden"
        subtitle={`ab ${fmtDate(new Date())}`}
        loading={loading}
        right={
          <>
            <FilterButton active={!showAll} onClick={() => setShowAll(!showAll)} />
            {btn}
          </>
        }
      />
      {box}
      {!data || !ready ? (
        <Skeleton />
      ) : items.length === 0 ? (
        <div className="empty">Keine Sprechstunden</div>
      ) : (
        items.map((o) => (
          <div key={o.id} className="ev-card" style={{ marginBottom: 12, marginTop: 4 }}>
            <span className="ic"><IconSprechstunden size={30} /></span>
            <div className="lines">
              <div>
                {o.teacher?.name ? `${o.teacher.name} (${o.teacher.short})` : o.teacher?.short}
              </div>
              <div className="sm">
                {o.weekday ? WEEKDAYS[o.weekday % 7] : ''} {hhmm(o.start_time)}
                {o.end_time ? ` – ${hhmm(o.end_time)}` : ''}
              </div>
              {o.room && <div className="sm">{o.room.short}</div>}
              {o.note && <div className="sm">{o.note}</div>}
            </div>
          </div>
        ))
      )}
    </Page>
  );
}

/* ---------- Meine Abwesenheiten (wie Original: Karten, Filter-Seite) ---------- */
const STATUS = { excused: 'entschuldigt', unexcused: 'nicht entschuldigt', open: 'offen' };
const RANGES = [
  ['year', 'Aktuelles Schuljahr'],
  ['4w', 'Letzte 4 Wochen'],
  ['all', 'Alle'],
];
function schoolYear(settings) {
  const now = new Date();
  const y = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;
  return {
    from: settings.school_year_start || `${y}-08-17`,
    to: settings.school_year_end || `${y + 1}-07-02`,
  };
}
const shortDate = (s) => {
  const d = parseYmd(s);
  return `${d.getDate()}. ${MONTHS_SHORT[d.getMonth()]}`;
};
const tm = (t) => hhmm(t).replace(/^0/, '');

function lsGetStr(k, d) {
  try {
    return localStorage.getItem(k) ?? d;
  } catch {
    return d;
  }
}
function lsSetStr(k, v) {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* ignorieren */
  }
}

function AbsencesPage() {
  const { data, loading, settings } = useApp();
  const [range, setRangeRaw] = useState(() => lsGetStr('sp_abs_range', 'year'));
  const [onlyUnexcused, setOnlyRaw] = useState(() => lsGetStr('sp_abs_unexc', '0') === '1');
  const [filterOpen, setFilterOpen] = useState(false);
  const [rangeOpen, setRangeOpen] = useState(false);
  const setRange = (v) => { setRangeRaw(v); lsSetStr('sp_abs_range', v); };
  const setOnly = (v) => { setOnlyRaw(v); lsSetStr('sp_abs_unexc', v ? '1' : '0'); };

  const sy = schoolYear(settings);
  const today = ymd(new Date());
  const from = range === 'year' ? sy.from : range === '4w' ? ymd(new Date(Date.now() - 28 * 86400000)) : null;
  const to = range === 'year' ? sy.to : range === '4w' ? today : null;
  const subtitle = from ? `${fmtDate(from)} - ${fmtDate(to)}` : 'Alle';

  const items = (data?.absences || [])
    .filter((a) => (!from || (a.date_to || a.date_from) >= from) && (!to || a.date_from <= to))
    .filter((a) => !onlyUnexcused || a.status !== 'excused')
    .sort((x, y) => y.date_from.localeCompare(x.date_from) || (y.start_time || '').localeCompare(x.start_time || ''));

  if (filterOpen) {
    return (
      <Page white>
        <TopBar className="" left={<BackButton onClick={() => setFilterOpen(false)} />} title="Filter" />
        <div className="flist">
          <button className="frow" onClick={() => setRangeOpen(!rangeOpen)}>
            <span className="fl">Startzeitraum</span>
            <span className="fv">{RANGES.find((r) => r[0] === range)?.[1]}</span>
            <span className="chev"><IconChevronRight size={24} /></span>
          </button>
          {rangeOpen &&
            RANGES.map(([v, label]) => (
              <button key={v} className="frow sub" onClick={() => { setRange(v); setRangeOpen(false); }}>
                <span className="fl">{label}</span>
                {range === v && <span className="fcheck"><IconCheck size={22} sw={2} /></span>}
              </button>
            ))}
          <label className="frow">
            <span className="fl">Nicht entschuldigte</span>
            <input type="checkbox" className="ios-switch" checked={onlyUnexcused} onChange={(e) => setOnly(e.target.checked)} />
          </label>
        </div>
      </Page>
    );
  }

  return (
    <Page>
      <TopBar
        left={<BackButton />}
        title="Meine Abwesenheiten"
        subtitle={subtitle}
        loading={loading}
        right={<FilterButton active={range !== 'year' || onlyUnexcused} onClick={() => setFilterOpen(true)} />}
      />
      <div style={{ height: 14 }} />
      {!data ? (
        <Skeleton />
      ) : items.length === 0 ? (
        <div className="empty">Keine Abwesenheiten</div>
      ) : (
        items.map((a) => (
          <div key={a.id} className="abs-card">
            <div className="d">
              {shortDate(a.date_from)}
              {a.date_to && a.date_to !== a.date_from ? ` - ${shortDate(a.date_to)}` : ''}
            </div>
            <div className="r">
              <IconClock size={21} />
              <span>{a.start_time ? `${tm(a.start_time)} - ${tm(a.end_time || a.start_time)}` : 'ganztägig'}</span>
            </div>
            {(a.reason || a.note) && (
              <div className="r">
                <IconInfo size={21} />
                <span className="ell">{[a.reason, a.note].filter(Boolean).join(', ')}</span>
              </div>
            )}
            <div className={'r st ' + a.status}>
              {a.status === 'excused' ? <IconCheckCircle size={21} /> : a.status === 'unexcused' ? <IconXCircle size={21} /> : <IconClock size={21} />}
              <span>{STATUS[a.status]}</span>
            </div>
          </div>
        ))
      )}
    </Page>
  );
}

/* ---------- Schuljahreskalender ---------- */
function CalendarPage() {
  const { data, loading } = useApp();
  const items = data?.calendar || [];
  const groups = [];
  items.forEach((c) => {
    const d = parseYmd(c.date_from);
    const key = `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    const g = groups[groups.length - 1];
    if (g && g.key === key) g.items.push(c);
    else groups.push({ key, items: [c] });
  });
  return (
    <Page>
      <TopBar left={<BackButton />} title="Schuljahreskalender" loading={loading} />
      {!data ? (
        <Skeleton />
      ) : groups.length === 0 ? (
        <div className="empty">Keine Einträge</div>
      ) : (
        groups.map((g) => (
          <div key={g.key}>
            <div className="date-h">{g.key}</div>
            {g.items.map((c) => (
              <div key={c.id} className="ev-card" style={{ marginBottom: 12 }}>
                <span className="ic"><IconBook size={30} /></span>
                <div className="lines">
                  <div>{c.title}</div>
                  <div className="sm">
                    {fmtDate(c.date_from)}
                    {c.date_to && c.date_to !== c.date_from ? ` – ${fmtDate(c.date_to)}` : ''}
                  </div>
                  {c.note && <div className="sm">{c.note}</div>}
                </div>
              </div>
            ))}
          </div>
        ))
      )}
    </Page>
  );
}

/* ---------- Nachrichten zum Tag ---------- */
function DayNewsPage() {
  const { data } = useApp();
  const todayStr = ymd(new Date());
  const anns = (data?.announcements || []).filter(
    (a) => (!a.date_from || a.date_from <= todayStr) && (!a.date_to || a.date_to >= todayStr)
  );
  return (
    <Page>
      <TopBar left={<BackButton />} title="Nachrichten zum Tag" />
      <div style={{ height: 20 }} />
      {anns.map((a) => (
        <div key={a.id} className="day-msg">
          <div className="h">{a.title || ''}</div>
          <div className="t">
            <RichText text={a.body} />
          </div>
        </div>
      ))}
      {anns.length === 0 && <div className="empty">Keine Nachrichten</div>}
    </Page>
  );
}

/* ---------- Mitteilung ---------- */
function MessagePage({ id }) {
  const { data, acc, setData } = useApp();
  const m = (data?.messages || []).find((x) => x.id === id);
  useEffect(() => {
    if (m && !m.read) {
      rpc('student_mark_read', { p_token: acc.token, p_message_id: id }).catch(() => {});
      setData((d) => ({ ...d, messages: d.messages.map((x) => (x.id === id ? { ...x, read: true } : x)) }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  if (!m) return null;
  return (
    <Page>
      <TopBar left={<BackButton />} title={m.subject} />
      <div className="msg-detail">
        <div className="head">
          <div className="avatar">{(m.sender_short || '?')[0].toUpperCase()}</div>
          <div>
            <div style={{ fontSize: 18, color: 'var(--text)' }}>{m.sender_short || 'Schule'}</div>
            <div style={{ fontSize: 15, color: 'var(--text-2)' }}>{fmtShortDay(m.sent_at)} {new Date(m.sent_at).getFullYear()}</div>
          </div>
        </div>
        <div className="subj">{m.subject}</div>
        <div className="text">
          <RichText text={m.body} />
        </div>
      </div>
    </Page>
  );
}

/* ---------- Passwort ändern ---------- */
function PwField({ label, value, onChange, autoFocus }) {
  const [show, setShow] = useState(false);
  const [focus, setFocus] = useState(false);
  return (
    <div className="field">
      <div className="flabel">{label}</div>
      <div className={'input-wrap' + (focus ? ' focus' : '')}>
        <input
          type={show ? 'text' : 'password'}
          value={value}
          autoFocus={autoFocus}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocus(true)}
          onBlur={() => setTimeout(() => setFocus(false), 120)}
        />
        <button type="button" className="iact" onClick={() => setShow(!show)} aria-label="Anzeigen">
          {show ? <IconEye size={28} /> : <IconEyeOff size={28} />}
        </button>
        {focus && value && (
          <button type="button" className="iact" style={{ color: '#7d8893', paddingLeft: 0 }} onMouseDown={(e) => e.preventDefault()} onClick={() => onChange('')}>
            <IconClearFilled size={24} />
          </button>
        )}
      </div>
    </div>
  );
}
function PasswordPage() {
  const { acc } = useApp();
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [c, setC] = useState('');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  async function save() {
    setMsg(null);
    if (b.length < 6) return setMsg({ err: 'Das neue Passwort muss mindestens 6 Zeichen haben.' });
    if (b !== c) return setMsg({ err: 'Die Passwörter stimmen nicht überein.' });
    setBusy(true);
    try {
      await rpc('student_change_password', { p_token: acc.token, p_old: a, p_new: b });
      setA(''); setB(''); setC('');
      setMsg({ ok: 'Passwort wurde geändert.' });
    } catch (e) {
      setMsg({ err: e.message });
    } finally {
      setBusy(false);
    }
  }
  return (
    <Page white>
      <TopBar left={<BackButton />} title="Passwort ändern" className="" />
      <PwField label="Aktuelles Passwort" value={a} onChange={setA} />
      <PwField label="Neues Passwort" value={b} onChange={setB} />
      <PwField label="Passwort bestätigen" value={c} onChange={setC} />
      {msg?.err && <div className="err">{msg.err}</div>}
      {msg?.ok && <div className="ok">{msg.ok}</div>}
      <button className="btn-orange" disabled={busy || !a || !b || !c} onClick={save}>
        Aktualisieren
      </button>
      <button className="btn-link" onClick={() => setMsg({ ok: 'Bitte wende dich an die Schulverwaltung, um ein neues Passwort zu erhalten.' })}>
        Passwort vergessen?
      </button>
    </Page>
  );
}

/* ---------- Über ---------- */
function AboutPage() {
  const { settings, openLink } = useApp();
  const L = settings.links || {};
  return (
    <Page>
      <TopBar left={<BackButton />} title="Über" />
      <div style={{ height: 14 }} />
      <div className="group">
        <Row icon={<IconHeadset size={30} />} label="Hilfe" onClick={() => openLink(L.help)} />
      </div>
      <div className="group">
        <Row icon={<IconAppWindow size={30} />} label={settings.app_name || 'App'} onClick={() => openLink(L.website)} />
        <Row icon={<IconPortrait size={30} />} label="Jobs" onClick={() => openLink(L.jobs)} />
        <Row icon={<IconDoc size={30} />} label="AGB" onClick={() => openLink(L.agb)} />
        <Row icon={<IconLock size={30} />} label="Datenschutz" onClick={() => openLink(L.privacy)} />
        <Row icon={<IconOpenSource size={30} />} label="Open-Source-Lizenzen" onClick={() => openLink(L.licenses)} />
      </div>
      <div className="group">
        <Row label="Version" value={settings.version || '1.0.0'} chevron={false} />
        <Row label="Server-Version" value={settings.server_version || '1.0'} chevron={false} />
      </div>
    </Page>
  );
}

/* ---------- Was gibt es Neues ---------- */
function NewsPage() {
  const { data, settings } = useApp();
  const items = data?.news || [];
  return (
    <Page white>
      <TopBar left={<BackButton />} title="Was gibt es Neues" className="" />
      <div style={{ padding: '4px 22px 20px' }}>
        {settings.logo && (
          <img src={settings.logo} alt="" style={{ width: 64, height: 64, borderRadius: 14, display: 'block', margin: '6px 0 14px' }} />
        )}
        <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--navy)', marginBottom: 6 }}>
          {settings.app_name} – Versionshinweise
        </div>
        {items.length === 0 && <div className="empty">Noch keine Einträge</div>}
        {items.map((n) => (
          <div key={n.id} style={{ marginTop: 22 }}>
            <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--navy)' }}>
              {n.version} ({fmtDate(n.date)})
            </div>
            <ul style={{ fontSize: 18, lineHeight: 1.5, color: 'var(--text)', paddingLeft: 22 }}>
              {n.body.split('\n').filter(Boolean).map((line, i) => (
                <li key={i}>{line.replace(/^[-•]\s*/, '')}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Page>
  );
}

export const SUBPAGES = {
  exams: ExamsPage,
  office: OfficeHoursPage,
  absences: AbsencesPage,
  calendar: CalendarPage,
  daynews: DayNewsPage,
  message: MessagePage,
  password: PasswordPage,
  about: AboutPage,
  news: NewsPage,
};

export { initials };
