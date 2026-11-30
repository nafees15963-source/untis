import { useApp } from './StudentApp.jsx';
import { ProfileSwitchButton, TopBar, Row } from './ui.jsx';
import {
  IconContact, IconLockSwitch, IconMegaphone, IconStarBox, IconInfo, IconLogout, IconUpDown,
} from './icons.jsx';
import { initials } from '../lib/util.js';

export default function ProfilePage() {
  const { data, acc, push, openSheet, logout, settings, openLink } = useApp();
  const me = data?.me || acc;
  return (
    <div className="page bg">
      <TopBar title={me ? `${me.last_name} ${me.first_name}` : ''} left={<ProfileSwitchButton />} />
      <button className="card profile-card" onClick={() => openSheet('accounts')}>
        <div className="avatar lg">{initials(me)}</div>
        <div>
          <div className="uname">{me?.username}</div>
          <span className="badge">Schüler*in</span>
        </div>
        <span className="ud">
          <IconUpDown size={24} />
        </span>
      </button>

      <div className="group">
        <Row icon={<IconContact size={30} />} label="Kontaktdaten" onClick={() => openSheet('contact')} />
        <Row icon={<IconLockSwitch size={30} />} label="Passwort ändern" onClick={() => push('password')} />
      </div>

      <div className="group">
        <Row icon={<IconMegaphone size={30} />} label="Was gibt es Neues" onClick={() => push('news')} />
        <Row icon={<IconStarBox size={30} />} label="App bewerten" onClick={() => openLink(settings.links?.rate)} />
        <Row icon={<IconInfo size={30} />} label="Über" onClick={() => push('about')} />
      </div>

      <div className="group">
        <Row icon={<IconLogout size={30} />} label="Abmelden" onClick={logout} />
      </div>
    </div>
  );
}
