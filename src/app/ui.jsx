import { useApp } from './StudentApp.jsx';
import { IconProfileSwitch, IconChevronLeft, IconChevronRight } from './icons.jsx';
import { linkify } from '../lib/util.js';

export function ProfileSwitchButton() {
  const { openSheet } = useApp();
  return (
    <button className="round-btn muted" aria-label="Profil wechseln" onClick={() => openSheet('accounts')}>
      <IconProfileSwitch size={30} />
    </button>
  );
}

export function BackButton({ onClick }) {
  const { pop } = useApp();
  return (
    <button className="round-btn" aria-label="Zurück" onClick={onClick || pop}>
      <IconChevronLeft size={26} />
    </button>
  );
}

export function TopBar({ left, title, subtitle, right, className = 'glass', loading, children }) {
  return (
    <div className={'topbar ' + className}>
      {left}
      <div className="center">
        {title && <div className="title">{title}</div>}
        {subtitle && <div className="subtitle">{subtitle}</div>}
        {children}
      </div>
      <div className="right">{right}</div>
      {loading && <div className="loadbar" />}
    </div>
  );
}

export function Row({ icon, label, value, onClick, chevron = true }) {
  return (
    <button className={'row' + (icon ? '' : ' noicon')} onClick={onClick}>
      {icon && <span className="ic">{icon}</span>}
      <span className="label">{label}</span>
      {value != null && <span className="value">{value}</span>}
      {chevron && (
        <span className="chev">
          <IconChevronRight size={22} />
        </span>
      )}
    </button>
  );
}

export function Skeleton({ groups = 6 }) {
  return (
    <div className="skel">
      {Array.from({ length: groups }, (_, g) => (
        <div key={g}>
          <div className="b" />
          <div className="b" />
          <div className="b g" />
        </div>
      ))}
    </div>
  );
}

export function RichText({ text }) {
  return (
    <>
      {linkify(text).map((p, i) =>
        p.href ? (
          <a key={i} href={p.href} target="_blank" rel="noopener noreferrer">
            {p.t}
          </a>
        ) : (
          <span key={i}>{p.t}</span>
        )
      )}
    </>
  );
}
