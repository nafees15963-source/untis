import { useState } from 'react';
import { useApp } from './StudentApp.jsx';
import { ProfileSwitchButton, Row } from './ui.jsx';
import {
  IconMegaphone, IconInfo, IconClose, IconTermine, IconSprechstunden, IconAbwesenheit, LINK_ICONS, IconLink,
} from './icons.jsx';
import { WEEKDAYS, MONTHS, addDays, lessonsForDate, nowMin, ymd, hhmm, isWeekend } from '../lib/util.js';

function useDismissed(key) {
  const [v, setV] = useState(() => {
    try {
      return localStorage.getItem(key) === '1';
    } catch {
      return false;
    }
  });
  return [
    v,
    () => {
      setV(true);
      try {
        localStorage.setItem(key, '1');
      } catch {
        /* ignorieren */
      }
    },
  ];
}

export default function StartPage() {
  const { data, settings, now, push, setTab, openLink } = useApp();
  const [collapsed, setCollapsed] = useState(false);
  const wn = settings.whats_new || {};
  const [dismissed, dismiss] = useDismissed('sp_news_dismissed_' + (wn.title || '') + (wn.text || ''));

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayStr = ymd(today);
  const anns = (data?.announcements || []).filter(
    (a) => (!a.date_from || a.date_from <= todayStr) && (!a.date_to || a.date_to >= todayStr)
  );

  const lessonsToday = data ? lessonsForDate(data, today) : [];
  const nm = nowMin(now);
  // Wie im Original: aktuelle + nächste Stunde, restliche Stunden des Tages als Farbpillen
  const remaining = lessonsToday.filter((l) => l.e > nm);

  // Nächster Schultag mit Stunden (für "Morgen" bzw. Wochentag)
  let nextDay = null;
  let nextLessons = [];
  if (data) {
    for (let i = 1; i <= 10; i++) {
      const d = addDays(today, i);
      if (isWeekend(d)) continue;
      const ls = lessonsForDate(data, d);
      if (ls.length) {
        nextDay = d;
        nextLessons = ls;
        break;
      }
    }
  }
  const tomorrow = addDays(today, 1);
  const nextIsTomorrow = nextDay && ymd(nextDay) === ymd(tomorrow);
  const nextLabel = nextDay ? (nextIsTomorrow ? 'Morgen' : WEEKDAYS[nextDay.getDay()]) : 'Morgen';

  // Schule heute vorbei → nächsten Schultag zeigen (wie im Original: "Morgen | Mein Stundenplan")
  const afterSchool = remaining.length === 0 && nextLessons.length > 0;
  const headLabel = afterSchool ? nextLabel : 'Heute';
  const list = afterSchool ? nextLessons : remaining;
  const shown = list.slice(0, 2);
  const rest = list.slice(2);
  const lessonsTomorrow = nextIsTomorrow ? nextLessons : [];

  const links = settings.start_links || [];

  return (
    <div className="page bg" onScroll={(e) => setCollapsed(e.currentTarget.scrollTop > 60)}>
      <div className={'start-head' + (collapsed ? ' collapsed' : '')}>
        <ProfileSwitchButton />
        <div className="small-title">{settings.school_name}</div>
      </div>
      <h1 className="school-title">{settings.school_name}</h1>

      {anns.length > 0 ? (
        <div className="ann-scroll">
          {anns.map((a) => (
            <button key={a.id} className="ann-card" onClick={() => push('daynews')}>
              <div className="ann-top">
                <IconMegaphone size={32} />
              </div>
              <div className="ann-body">
                {a.title && <div className="ann-title">{a.title}</div>}
                <div className="ann-text">{a.body.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\n+/g, ' ')}</div>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div style={{ height: 30 }} />
      )}

      <button className="card today-card" onClick={() => setTab('plan')}>
        <div className="left">
          <div className="wd">{WEEKDAYS[today.getDay()]}</div>
          <div className="daynum">{today.getDate()}</div>
          <div className="month">{MONTHS[today.getMonth()]}</div>
        </div>
        <div className="right">
          <div className="head">
            {headLabel}<span className="bar">|</span>Mein Stundenplan
          </div>
          {shown.length ? (
            shown.map((l) => (
              <div key={l.id} className="tc-lesson">
                <div className="stripe" style={{ background: l.subject?.color || '#999' }} />
                <div className={'txt' + (l.change?.type === 'cancel' ? ' cancelled-txt' : '')}>
                  <b>{l.subject?.short || l.title}</b>
                  <br />
                  {l.newTeacher?.short || l.teacher?.short}
                  <br />
                  {l.newRoom?.short || l.room?.short}
                </div>
                <div className="times">
                  <span>{hhmm(l.start_time)}</span>
                  <span>{hhmm(l.end_time)}</span>
                </div>
              </div>
            ))
          ) : (
            <div className="none">{lessonsToday.length ? 'Keine weiteren Stunden' : 'Keine Stunden'}</div>
          )}
          {rest.length > 0 ? (
            <Pills list={rest} />
          ) : afterSchool ? null : (
            <>
              <div className="tomorrow">{nextLabel}</div>
              {(nextIsTomorrow ? lessonsTomorrow : nextLessons).length ? (
                <Pills list={nextIsTomorrow ? lessonsTomorrow : nextLessons} />
              ) : (
                <div className="none">Keine Stunden</div>
              )}
            </>
          )}
        </div>
      </button>

      {wn.show !== false && !dismissed && (wn.title || wn.text) && (
        <div className="card news-card">
          <div className="side">
            <IconInfo size={30} />
          </div>
          <div className="content">
            <h3>{wn.title}</h3>
            <p>{wn.text}</p>
            {wn.show_logo && settings.logo && <img className="logo" src={settings.logo} alt="" />}
          </div>
          <button className="x" onClick={dismiss} aria-label="Schließen">
            <IconClose size={16} sw={2.4} />
          </button>
        </div>
      )}

      <div className="group">
        <Row icon={<IconTermine size={30} />} label="Meine Termine" onClick={() => push('exams')} />
        <Row icon={<IconSprechstunden size={30} />} label="Sprechstunden" onClick={() => push('office')} />
        <Row icon={<IconAbwesenheit size={30} />} label="Meine Abwesenheiten" onClick={() => push('absences')} />
      </div>

      {links.length > 0 && (
        <div className="group">
          {links.map((l, i) => {
            const I = LINK_ICONS[l.icon] || IconLink;
            return <Row key={i} icon={<I size={30} />} label={l.title} onClick={() => openLink(l.url)} />;
          })}
        </div>
      )}
    </div>
  );
}

function Pills({ list }) {
  return (
    <div className="pills">
      {list.map((l) => (
        <span
          key={l.id}
          className="pill"
          style={{ background: l.change?.type === 'cancel' ? '#d4d6da' : l.subject?.color || '#999' }}
        />
      ))}
      <span className="more">+{list.length} {list.length === 1 ? 'Stunde' : 'Stunden'}</span>
    </div>
  );
}
