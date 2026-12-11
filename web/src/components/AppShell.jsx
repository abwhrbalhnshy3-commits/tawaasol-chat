import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from './Avatar.jsx';
import Icon from './Icon.jsx';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: 'chat' },
  { to: '/chat-interface', label: 'Chat', icon: 'message' },
  { to: '/contacts', label: 'Contacts', icon: 'users' },
  { to: '/connection-requests', label: 'Requests', icon: 'inbox', badge: 'requests' },
  { to: '/shared-media', label: 'Shared media', icon: 'image' },
  { to: '/message-history', label: 'Message history', icon: 'clock' },
  { to: '/profile', label: 'Profile', icon: 'user' },
  { to: '/settings', label: 'Settings', icon: 'sliders' }
];

export default function AppShell({ children }) {
  const { user, signOut } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(0);

  useEffect(() => { setOpen(false); }, [location.pathname]);

  useEffect(() => {
    let active = true;
    api('/api/connection-requests')
      .then((data) => { if (active) setPending(data.incoming.length); })
      .catch(() => {});
    return () => { active = false; };
  }, [location.pathname]);

  return (
    <div className="shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <Link className="brand" to="/dashboard">
          <span className="brand-mark"><Icon name="chat" size={19} /></span>
          <span>
            <span className="brand-name">Tawaasol</span>
            <span className="brand-sub">Chat workspace</span>
          </span>
        </Link>

        <nav className="nav">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <span className="nav-icon"><Icon name={item.icon} size={17} /></span>
              {item.label}
              {item.badge === 'requests' && pending > 0 && <span className="nav-badge">{pending}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="side-user">
          <Avatar name={user?.displayName} id={user?.userId} size="sm" />
          <div className="who">
            <strong>{user?.displayName}</strong>
            <span>@{user?.userId}</span>
          </div>
          <button className="btn ghost sm" onClick={signOut} title="Sign out" aria-label="Sign out">
            <Icon name="logout" size={16} />
          </button>
        </div>
      </aside>

      <div className={`scrim ${open ? 'show' : ''}`} onClick={() => setOpen(false)} />

      <div className="main">
        <header className="topbar">
          <button className="btn ghost sm" onClick={() => setOpen(true)} aria-label="Open menu">
            <Icon name="menu" size={20} />
          </button>
          <span className="topbar-title">Tawaasol Chat</span>
        </header>
        <main className="page">{children}</main>
      </div>
    </div>
  );
}
