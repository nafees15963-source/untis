import { useMemo, useRef, useState } from 'react';
import { useApp } from './StudentApp.jsx';
import { ProfileSwitchButton, TopBar } from './ui.jsx';
import {
  IconDots, IconChevronDown, IconGotoDate, IconViewCols, IconCheck, IconCircle, IconCircleChecked, IconHelp,
} from './icons.jsx';
import {
  WEEKDAYS_SHORT, MONTHS_TINY, addDays, startOfWeek, isoWeek, isWeekend, lessonsForDate, toMin, hhmm,
  ymd, nowMin, timetableName, inRange, parseYmd,
} from '../lib/util.js';

const PX = 1.46; // Pixel pro Minute (wie Original)
const PAD = 16;

function lsGet(k, d) {
  try {
    return localStorage.getItem(k) ?? d;
  } catch {
    return d;
  }
}
function lsSet(k, v) {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* ignorieren */
  }
}

function schoolDaysFrom(start, n) {
  const out = [];
  let d = new Date(start);
  while (out.length < n) {
    if (!isWeekend(d)) out.push(d);
    d = addDays(d, 1);
  }
  return out;
}

function stripPriority(l) {
  const t = l.change?.type;
  if (t === 'cancel') return 0;
  if (t && t !== 'none') return 3;
  if (l.exam) return 2;
  return 1;
}

/** Überlappende Stunden wie im Original: eine Hauptstunde breit, die übrigen als schmale Streifen mit Zahl */
function layoutCollapsed(items) {
  const out = [];
  let group = [];
  let groupEnd = -1;
  const flush = () => {
    if (!group.length) return;
    if (group.length === 1) out.push({ l: group[0], strip: false, strips: 0 });
    else {
      const main = [...group].sort((a, b) => stripPriority(b) - stripPriority(a) || a.s - b.s)[0];
      const rest = group.filter((g) => g !== main);
      out.push({ l: main, strip: false, strips: rest.length });
      rest.forEach((g, i) => out.push({ l: g, strip: true, idx: i, strips: rest.length }));
    }
    group = [];
  };
  items.forEach((l) => {
    if (l.s >= groupEnd) {
      flush();
      groupEnd = l.e;
    } else groupEnd = Math.max(groupEnd, l.e);
    group.push(l);
  });
  flush();
  return out;
}

export default function TimetablePage() {
  const { data, now, openSheet, settings, openLink } = useApp();
  const [view, setView] = useState(() => lsGet('sp_view', 'week'));
  const [anchor, setAnchor] = useState(() => {
    const t = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return t;
  });
  const [menu, setMenu] = useState(null);
  const [showCal, setShowCal] = useState(() => lsGet('sp_showcal', '0') === '1');
  const [anim, setAnim] = useState('');
  const dateRef = useRef(null);
  const touch = useRef(null);

  const days = useMemo(() => {
    if (view === 'week') return schoolDaysFrom(startOfWeek(anchor), 5);
    const n = Number(view);
    const start = isWeekend(anchor) ? schoolDaysFrom(anchor, 1)[0] : anchor;
    return schoolDaysFrom(start, n);
  }, [view, anchor]);

  const periods = data?.periods || [];
  const dayStart = periods.length ? Math.min(...periods.map((p) => toMin(p.start_time))) : 7 * 60 + 55;
  const dayEnd = periods.length ? Math.max(...periods.map((p) => toMin(p.end_time))) : 22 * 60;
  const y = (m) => (m - dayStart) * PX + PAD;
  const totalH = y(dayEnd) + 140;

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayStr = ymd(today);
  const nm = nowMin(now);

  function shift(dir) {
    setAnim(dir > 0 ? 'left' : 'right');
    setTimeout(() => setAnim(''), 260);
    if (view === 'week') setAnchor((a) => addDays(startOfWeek(a), 7 * dir));
    else {
      const n = Number(view);
      setAnchor((a) => {
        if (dir > 0) return schoolDaysFrom(addDays(days[days.length - 1], 1), 1)[0];
        let d = addDays(days[0], -1);
        let count = 0;
        while (count < n) {
          if (!isWeekend(d)) count++;
          if (count < n) d = addDays(d, -1);
        }
        return d;
      });
    }
  }

  function onTouchStart(e) {
    const t = e.touches[0];
    touch.current = { x: t.clientX, y: t.clientY, time: Date.now() };
  }
  function onTouchEnd(e) {
    if (!touch.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touch.current.x;
    const dy = t.clientY - touch.current.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) shift(dx < 0 ? 1 : -1);
    touch.current = null;
  }

  function chooseView(v) {
    setView(v);
    lsSet('sp_view', v);
    setMenu(null);
  }

  const first = days[0];
  const events = (data?.calendar || []);

  return (
    <div className="tt">
      <div className="tt-head">
        <TopBar
          className=""
          left={<ProfileSwitchButton />}
          right={
            <button className="round-btn muted" onClick={() => setMenu('main')} aria-label="Menü">
              <IconDots size={26} />
            </button>
          }
        >
          <button className="tt-name" onClick={() => setMenu('name')}>
            {timetableName(data?.me)} <IconChevronDown size={20} />
          </button>
        </TopBar>
        <div className="tt-days">
          <div className="kw">
            <div className="k">KW {isoWeek(first)}</div>
            <div className="m">{MONTHS_TINY[first.getMonth()]}</div>
          </div>
          {days.map((d) => {
            const isT = ymd(d) === todayStr;
            return (
              <div key={ymd(d)} className={'day' + (isT ? ' today' : '')}>
                <div className="n">{WEEKDAYS_SHORT[d.getDay()]}</div>
                <div className={'d' + (isT ? ' today' : '')}>{d.getDate()}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="tt-scroll" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <div
          className="tt-grid"
          style={{
            height: totalH,
            transition: anim ? 'none' : 'transform .25s, opacity .25s',
            transform: anim === 'left' ? 'translateX(-12px)' : anim === 'right' ? 'translateX(12px)' : 'none',
            opacity: anim ? 0.4 : 1,
          }}
        >
          <div className="tt-times">
            {periods.map((p, i) => {
              const s = toMin(p.start_time);
              const e = toMin(p.end_time);
              const prev = periods[i - 1];
              const nextP = periods[i + 1];
              const sharedStart = prev && toMin(prev.end_time) === s;
              const sharedEnd = nextP && toMin(nextP.start_time) === e;
              const isWord = !/^\d+\.?$/.test(p.label);
              return (
                <div key={p.id} className="tt-time" style={{ top: y(s), height: (e - s) * PX }}>
                  {!sharedStart && <div className="t" style={{ top: 3 }}>{hhmm(p.start_time)}</div>}
                  <div className={'lbl' + (isWord ? ' word' : '')}>{p.label}</div>
                  {sharedEnd ? (
                    <div className="t" style={{ bottom: -8 }}>{hhmm(p.end_time)}</div>
                  ) : (
                    <div className="t" style={{ bottom: 3 }}>{hhmm(p.end_time)}</div>
                  )}
                </div>
              );
            })}
          </div>

          {Array.from(
            new Set(periods.flatMap((p) => [toMin(p.start_time), toMin(p.end_time)]))
          ).map((m) => (
            <div key={m} className="tt-line" style={{ top: y(m) }} />
          ))}

          <div className="tt-cols">
            {days.map((d) => {
              const ds = ymd(d);
              const holiday = events.find(
                (c) => c.kind === 'holiday' && inRange(ds, c.date_from, c.date_to || c.date_from)
              );
              const dayEvents = showCal
                ? events.filter((c) => c.kind !== 'holiday' && inRange(ds, c.date_from, c.date_to || c.date_from))
                : [];
              const items = data ? layoutCollapsed(lessonsForDate(data, d)) : [];
              const isPastDay = ds < todayStr;
              const isToday = ds === todayStr;
              return (
                <div key={ds} className="tt-col">
                  {holiday && (
                    <div className="tt-holiday" style={{ top: PAD, height: y(dayEnd) - PAD }}>
                      {holiday.title}
                    </div>
                  )}
                  {dayEvents.map((ev, i) => (
                    <div key={ev.id} className="tt-event" style={{ top: 2 + i * 18 }}>
                      {ev.title}
                    </div>
                  ))}
                  {items.map(({ l, strip, idx, strips }) => {
                    const past = isPastDay || (isToday && l.e <= nm);
                    const STRIP = 21;
                    if (strip) {
                      return (
                        <div
                          key={l.id}
                          role="button"
                          tabIndex={0}
                          className={'lesson-strip' + (l.change?.type === 'cancel' ? ' cancel' : '') + (past ? ' past' : '')}
                          style={{
                            top: y(l.s) + 1,
                            height: (l.e - l.s) * PX - 2,
                            right: 1.5 + (strips - 1 - idx) * (STRIP + 2),
                            width: STRIP,
                          }}
                          onClick={() => openSheet('lesson', { lesson: l })}
                        >
                          1
                        </div>
                      );
                    }
                    return (
                      <LessonCard
                        key={l.id}
                        l={l}
                        past={past}
                        style={{
                          top: y(l.s) + 1,
                          height: (l.e - l.s) * PX - 2,
                          left: 1.5,
                          right: 1.5 + strips * (STRIP + 2),
                        }}
                        onClick={() => openSheet('lesson', { lesson: l })}
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>

          {days.some((d) => ymd(d) === todayStr) && nm >= dayStart && nm <= dayEnd && (
            <>
              <div className="now-line" style={{ top: y(nm) }}>
                {days.map((d, i) =>
                  ymd(d) === todayStr ? (
                    <div
                      key={i}
                      className="today-seg"
                      style={{ left: `${(i / days.length) * 100}%`, width: `${100 / days.length}%` }}
                    />
                  ) : null
                )}
              </div>
              <div className="now-label" style={{ top: y(nm) }}>
                {String(now.getHours()).padStart(2, '0')}:{String(now.getMinutes()).padStart(2, '0')}
              </div>
            </>
          )}
        </div>
      </div>

      <input
        ref={dateRef}
        type="date"
        className="date-input-hidden"
        onChange={(e) => {
          if (e.target.value) setAnchor(parseYmd(e.target.value));
        }}
      />

      {menu && <div className="menu-backdrop" onClick={() => setMenu(null)} />}
      {menu === 'main' && (
        <div className="glass-menu">
          <button
            className="mi"
            onClick={() => {
              setMenu(null);
              const el = dateRef.current;
              if (!el) return;
              el.value = ymd(anchor);
              if (el.showPicker) {
                try {
                  el.showPicker();
                  return;
                } catch {
                  /* Fallback */
                }
              }
              el.focus();
              el.click();
            }}
          >
            <span className="chk" />
            <span className="mic"><IconGotoDate size={30} /></span>
            Gehe zu Datum
          </button>
          <hr />
          <div className="sect">Ansicht</div>
          {[
            ['1', 'Tag', 1],
            ['2', '2 Tage', 2],
            ['3', '3 Tage', 3],
            ['week', 'Woche', 5],
          ].map(([v, label, n]) => (
            <button key={v} className="mi" onClick={() => chooseView(v)}>
              <span className="chk">{view === v && <IconCheck size={22} sw={2} />}</span>
              <span className="mic"><IconViewCols n={n} size={28} /></span>
              {label}
            </button>
          ))}
          <hr />
          <div className="sect">Externe Kalender</div>
          <button
            className="mi"
            onClick={() => {
              const v = !showCal;
              setShowCal(v);
              lsSet('sp_showcal', v ? '1' : '0');
            }}
          >
            <span className="chk" />
            <span className="mic">{showCal ? <IconCircleChecked size={28} /> : <IconCircle size={28} />}</span>
            <span>
              Schuljahres-
              <br />
              kalender
            </span>
          </button>
          <hr />
          <button
            className="mi"
            onClick={() => {
              setMenu(null);
              openLink(settings.links?.help);
            }}
          >
            <span className="chk" />
            <span className="mic"><IconHelp size={28} /></span>
            Hilfe
          </button>
        </div>
      )}
      {menu === 'name' && (
        <div className="glass-menu" style={{ right: '50%', transform: 'translateX(50%)', transformOrigin: 'top center' }}>
          <div className="sect" style={{ paddingLeft: 22 }}>Stundenplan</div>
          <button className="mi" onClick={() => setMenu(null)}>
            <span className="chk"><IconCheck size={22} sw={2} /></span>
            {timetableName(data?.me)}
          </button>
          <button
            className="mi"
            onClick={() => {
              setMenu(null);
              setAnchor(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
            }}
          >
            <span className="chk" />
            Heute anzeigen
          </button>
        </div>
      )}
    </div>
  );
}

export function LessonCard({ l, style, onClick, past }) {
  const c = l.change;
  const type = c?.type;
  const isExam = type === 'exam' || (!!l.exam && type !== 'cancel');
  const cls =
    type === 'cancel' ? 'cancel' : type === 'substitution' ? 'sub' : isExam || (type && type !== 'none') ? 'info' : '';
  const hasInfo = (type && type !== 'cancel' && type !== 'none' && (c.note || type === 'info' || type === 'room' || type === 'exam')) || isExam || (c?.homework);
  const short = style.height < 95;

  let teacher = l.teacher?.short;
  if (type === 'substitution') {
    teacher = (
      <>
        {l.teacher && <span className="strike-mark">{l.teacher.short}</span>}
        {l.newTeacher && <> <span className="new-mark">{l.newTeacher.short}</span></>}
      </>
    );
  } else if (l.newTeacher) {
    teacher = <span className="new-mark">{l.newTeacher.short}</span>;
  }
  let room = l.room?.short;
  if (l.newRoom) room = <span className="new-mark">{l.newRoom.short}</span>;

  return (
    <div role="button" tabIndex={0} className={'lesson ' + cls + (past ? ' past' : '')} style={style} onClick={onClick}>
      <span className="stripe" style={{ background: l.subject?.color || '#9aa3ad' }} />
      <div className="ln sub">{l.subject?.short || l.title || '—'}</div>
      {teacher && <div className="ln">{teacher}</div>}
      {room && <div className="ln">{room}</div>}
      {l.class_text && !short && <div className="ln">{l.class_text}</div>}
      {hasInfo ? (
        <span className="corner">
          <span className="ibadge">i</span>
        </span>
      ) : short ? (
        <span className="corner">
          <IconDots size={16} />
        </span>
      ) : null}
    </div>
  );
}
