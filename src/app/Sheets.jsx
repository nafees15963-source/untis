import { useState } from 'react';
import { useApp } from './StudentApp.jsx';
import { TopBar } from './ui.jsx';
import { IconClose, IconCheck, IconInfo, IconPlus, IconLogout, IconDots, IconExam, IconTermine, IconLayers, IconChevronRight } from './icons.jsx';
import { rpc } from '../lib/api.js';
import { hhmm, initials, timetableName } from '../lib/util.js';

function CloseBtn() {
  const { closeSheet } = useApp();
  return (
    <button className="round-btn" onClick={closeSheet} aria-label="Schließen">
      <IconClose size={26} />
    </button>
  );
}

/* ---------- Kontaktdaten ---------- */
function ContactSheet() {
  const { data, acc, closeSheet, setData } = useApp();
  const me = data?.me || {};
  const [email, setEmail] = useState(me.email || '');
  const [focus, setFocus] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const changed = email !== (me.email || '');
  async function save() {
    setBusy(true);
    setErr('');
    try {
      await rpc('student_update_email', { p_token: acc.token, p_email: email });
      setData((d) => ({ ...d, me: { ...d.me, email } }));
      closeSheet();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="sheet">
      <TopBar
        className=""
        left={<CloseBtn />}
        title="Kontaktdaten"
        right={
          <button className="round-btn" disabled={!changed || busy} onClick={save} aria-label="Speichern">
            <IconCheck size={28} sw={1.4} />
          </button>
        }
      />
      <div className="field" style={{ marginTop: 6 }}>
        <div className="flabel">E-Mail</div>
        <div className={'input-wrap' + (focus ? ' focus' : '')}>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onFocus={() => setFocus(true)}
            onBlur={() => setFocus(false)}
            autoCapitalize="none"
          />
        </div>
      </div>
      <div className="hint-box">
        <IconInfo size={30} />
        <span>Erforderlich um Ihr Passwort zurückzusetzen</span>
      </div>
      {err && <div className="err">{err}</div>}
      {me.street && (
        <div className="field">
          <div className="flabel">Straße</div>
          <div className="fvalue">{me.street}</div>
        </div>
      )}
      {me.zip && (
        <div className="field">
          <div className="flabel">Postleitzahl</div>
          <div className="fvalue">{me.zip}</div>
        </div>
      )}
      {me.city && (
        <div className="field">
          <div className="flabel">Stadt</div>
          <div className="fvalue">{me.city}</div>
        </div>
      )}
    </div>
  );
}

/* ---------- Stunden-Details (wie Original: Datum/Zeit oben, Farbbalken, Prüfung, Info, Hausaufgaben) ---------- */
const TYPE_BADGE = {
  cancel: 'ENTFALL',
  substitution: 'VERTRETUNG',
  room: 'RAUMÄNDERUNG',
  exam: 'PRÜFUNG',
};
function LessonSheet({ lesson: l }) {
  const { push, closeSheet, openLink, settings } = useApp();
  const [open, setOpen] = useState(null);
  const c = l.change;
  const type = c?.type;
  const examTitle = c?.exam_title || l.exam?.title || (type === 'exam' ? c?.note : null);
  const isExam = type === 'exam' || !!l.exam;
  const badge = type && TYPE_BADGE[type] ? TYPE_BADGE[type] : isExam ? 'PRÜFUNG' : null;
  const info = [c?.note, l.note].filter(Boolean).join('\n');
  const hw = (c?.homework || '').split('\n').map((x) => x.trim()).filter(Boolean);
  const d = new Date(l.date + 'T00:00:00');
  const dd = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getFullYear()).slice(2)}`;
  const wd = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'][d.getDay()];
  const t = (x) => hhmm(x).replace(/^0/, '');
  const teacherNow = l.newTeacher || l.teacher;
  const head = [...(l.class_text ? l.class_text.split(/\s*,\s*/) : []), l.title].filter(Boolean);
  const link = l.link_url || (settings.start_links || []).find((x) => x.icon === 'layers')?.url;
  const linkTitle = (settings.start_links || []).find((x) => x.url === link)?.title || 'Kursraum';

  return (
    <div className="sheet ls">
      <div className="topbar" style={{ minHeight: 84, paddingTop: 18 }}>
        <CloseBtn />
        <div className="center">
          <div className="title" style={{ fontWeight: 500 }}>
            {wd} <span className="sepbar">|</span> {dd}
          </div>
          <div className="subtitle">
            {t(l.start_time)} - {t(l.end_time)}
          </div>
        </div>
        <div className="right">
          <button className="round-btn muted" aria-label="Mehr" onClick={() => setOpen(open === 'more' ? null : 'more')}>
            <IconDots size={26} />
          </button>
        </div>
      </div>
      <div className="ls-bar" style={{ background: l.subject?.color || '#9aa3ad' }} />
      <div className="ls-head">
        {head.length > 0 && (
          <div className="l1">
            {head.map((h, i) => (
              <span key={i}>
                {i > 0 && <span className="sepbar"> | </span>}
                {h}
              </span>
            ))}
          </div>
        )}
        <div className="l2">
          <span style={type === 'cancel' ? { textDecoration: 'line-through' } : null}>{l.subject?.short || l.title}</span>
          {badge && <span className={'ls-badge' + (type === 'cancel' ? ' red' : type === 'substitution' ? ' green' : '')}>{badge}</span>}
        </div>
        <div className="l3">
          {l.newRoom ? (
            <>
              <s>{l.room?.short}</s> {l.newRoom.short}
            </>
          ) : (
            l.room?.short
          )}
          {teacherNow && (
            <>
              {' · '}
              {type === 'substitution' && l.teacher ? (
                <>
                  <s>{l.teacher.short}</s>
                  {l.newTeacher ? ` ${l.newTeacher.short}` : ''}
                </>
              ) : (
                teacherNow.name ? `${teacherNow.name} (${teacherNow.short})` : teacherNow.short
              )}
            </>
          )}
        </div>
      </div>
      <div className="ls-sep" />
      <div className="ls-rows">
        {isExam && (
          <button className="ls-row" onClick={() => { closeSheet(); push('exams'); }}>
            <span className="ic"><IconExam size={32} /></span>
            <span className="tx"><span className="t">Prüfung</span><span className="s">{examTitle || 'Prüfung'}</span></span>
            <span className="chev"><IconChevronRight size={24} /></span>
          </button>
        )}
        {(info || type === 'cancel' || type === 'substitution') && (
          <button className="ls-row" onClick={() => setOpen(open === 'info' ? null : 'info')}>
            <span className="ic"><IconInfo size={32} /></span>
            <span className="tx">
              <span className="t">Information zur Stunde</span>
              <span className={'s' + (open === 'info' ? ' full' : '')}>
                {info || (type === 'cancel' ? 'Die Stunde entfällt.' : 'Vertretung')}
              </span>
            </span>
            <span className="chev"><IconChevronRight size={24} /></span>
          </button>
        )}
        <button className="ls-row" onClick={() => setOpen(open === 'hw' ? null : 'hw')}>
          <span className="ic"><IconTermine size={32} /></span>
          <span className="tx">
            <span className="t">Hausaufgaben</span>
            {open === 'hw' && hw.length > 0 && (
              <span className="s full">{hw.map((h, i) => <span key={i} style={{ display: 'block' }}>• {h}</span>)}</span>
            )}
          </span>
          <span className="count">{hw.length}</span>
          <span className="chev"><IconChevronRight size={24} /></span>
        </button>
      </div>
      {link && (
        <>
          <div className="ls-sep" />
          <div className="ls-rows">
            <button className="ls-row" onClick={() => openLink(link)}>
              <span className="ic"><IconLayers size={32} /></span>
              <span className="tx"><span className="t">{linkTitle}</span></span>
              <span className="chev"><IconChevronRight size={24} /></span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/* ---------- Profile wechseln ---------- */
function AccountsSheet() {
  const { accounts, acc, switchAccount, addAccountStart, logout, settings } = useApp();
  return (
    <div className="sheet short">
      <TopBar className="" left={<CloseBtn />} title="Profile" />
      <div className="group" style={{ marginTop: 4 }}>
        {accounts.map((a, i) => (
          <button key={a.token} className="row" onClick={() => switchAccount(i)}>
            <span className="ic">
              <span className="avatar" style={{ width: 38, height: 38, fontSize: 15 }}>{initials(a)}</span>
            </span>
            <span className="label">
              {a.username}
              <div style={{ fontSize: 14, color: 'var(--text-2)', marginTop: 2 }}>
                {settings.school_name} · {timetableName(a)}
              </div>
            </span>
            {a.token === acc?.token && (
              <span style={{ color: 'var(--orange)' }}>
                <IconCheck size={24} sw={2.2} />
              </span>
            )}
          </button>
        ))}
      </div>
      <div className="group">
        <button className="row" onClick={addAccountStart}>
          <span className="ic"><IconPlus size={26} /></span>
          <span className="label">Profil hinzufügen</span>
        </button>
        <button className="row" onClick={logout}>
          <span className="ic"><IconLogout size={28} /></span>
          <span className="label">Abmelden</span>
        </button>
      </div>
    </div>
  );
}

export const SHEETS = {
  contact: ContactSheet,
  lesson: LessonSheet,
  accounts: AccountsSheet,
};
