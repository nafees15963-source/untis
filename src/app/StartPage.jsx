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
  const current =
    lessonsToday.find((l) => l.s <= nm && l.e > nm) || lessonsToday.find((l) => l.s > nm) || null;

  let next = addDays(today, 1);
  const tomorrowIsSchoolDay = !isWeekend(next);
  const lessonsTomorrow = data && tomorrowIsSchoolDay ? lessonsForDate(data, next) : [];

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
            Heute<span className="bar">|</span>Mein Stundenplan
          </div>
          {current ? (
            <div className="tc-lesson">
              <div className="stripe" style={{ background: current.subject?.color || '#999' }} />
              <div className={'txt' + (current.change?.type === 'cancel' ? ' cancelled-txt' : '')}>
                <b>{current.subject?.short || current.title}</b>
                <br />
                {current.newTeacher?.short || current.teacher?.short}
                <br />
                {current.newRoom?.short || current.room?.short}
              </div>
              <div className="times">
                <span>{hhmm(current.start_time)}</span>
                <span>{hhmm(current.end_time)}</span>
              </div>
            </div>
          ) : (
            <div className="none">{lessonsToday.length ? 'Keine weiteren Stunden' : 'Keine Stunden'}</div>
          )}
          <div className="tomorrow">Morgen</div>
          {lessonsTomorrow.length ? (
            <div className="pills">
              {lessonsTomorrow.map((l) => (
                <span
                  key={l.id}
                  className="pill"
                  style={{
                    background: l.change?.type === 'cancel' ? '#d4d6da' : l.subject?.color || '#999',
                  }}
                />
              ))}
              <span className="more">+{lessonsTomorrow.length} Stunden</span>
            </div>
          ) : (
            <div className="none">Keine Stunden</div>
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
