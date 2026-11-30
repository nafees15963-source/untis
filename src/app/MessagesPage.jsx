import { useState } from 'react';
import { useApp } from './StudentApp.jsx';
import { ProfileSwitchButton, TopBar } from './ui.jsx';
import { IconSearch } from './icons.jsx';
import { fmtShortDay } from '../lib/util.js';

export default function MessagesPage() {
  const { data, push, loading } = useApp();
  const [search, setSearch] = useState(null);
  const q = (search || '').toLowerCase();
  const msgs = (data?.messages || []).filter(
    (m) => !q || [m.subject, m.body, m.sender_short].some((x) => (x || '').toLowerCase().includes(q))
  );

  return (
    <div className="page bg">
      <TopBar
        title="Mitteilungen"
        left={<ProfileSwitchButton />}
        loading={loading && !data}
        right={
          <button className="round-btn" aria-label="Suchen" onClick={() => setSearch(search === null ? '' : null)}>
            <IconSearch size={28} />
          </button>
        }
      />
      {search !== null && (
        <div className="search-row">
          <input autoFocus placeholder="Suchen" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      )}
      {msgs.map((m) => (
        <button key={m.id} className={'msg-item' + (m.read ? '' : ' unread')} onClick={() => push('message', { id: m.id })}>
          <div className="avatar">{(m.sender_short || '?')[0].toUpperCase()}</div>
          <div className="body">
            <div className="l1">
              <span className="from">{m.sender_short || 'Schule'}</span>
              <span className="date">{fmtShortDay(m.sent_at)}</span>
            </div>
            <div className="l2">{m.subject}</div>
            <div className="l3">{(m.body || '').replace(/\n+/g, ' ')}</div>
          </div>
        </button>
      ))}
      {data && msgs.length === 0 && <div className="empty">Keine Mitteilungen</div>}
    </div>
  );
}
