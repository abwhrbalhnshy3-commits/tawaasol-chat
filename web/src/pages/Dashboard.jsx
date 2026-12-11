import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import Avatar from '../components/Avatar.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Icon from '../components/Icon.jsx';
import { timeAgo } from '../lib/format.js';

export default function Dashboard() {
  const [conversations, setConversations] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([api('/api/conversations'), api('/api/contacts')])
      .then(([chats, people]) => {
        if (!active) return;
        setConversations(chats);
        setContacts(people);
      })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const unread = conversations.reduce((sum, chat) => sum + chat.unread, 0);
  const needle = query.trim().toLowerCase();
  const visible = conversations.filter((chat) =>
    !needle
    || (chat.displayName || chat.userId).toLowerCase().includes(needle)
    || (chat.lastMessage || '').toLowerCase().includes(needle)
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Chats</h1>
          <p className="sub">Pick up where you left off — your ongoing conversations.</p>
        </div>
        <Link className="btn primary" to="/contacts">
          <Icon name="plus" size={16} /> New chat
        </Link>
      </div>

      <div className="stat-grid">
        <div className="stat">
          <div className="k">Active chats</div>
          <div className="v">{conversations.length}</div>
        </div>
        <div className="stat">
          <div className="k">Unread messages</div>
          <div className="v">{unread}</div>
        </div>
        <div className="stat">
          <div className="k">Contacts</div>
          <div className="v">{contacts.length}</div>
        </div>
      </div>

      <div className="card">
        <div className="search" style={{ marginBottom: 10 }}>
          <span className="search-icon"><Icon name="search" size={16} /></span>
          <input
            className="input"
            placeholder="Search conversations"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search conversations"
          />
        </div>

        {error && <div className="alert error">{error}</div>}

        {loading ? (
          <div className="center-note" style={{ minHeight: 160 }}>Loading conversations…</div>
        ) : visible.length === 0 ? (
          <EmptyState
            icon="chat"
            title={needle ? 'No conversations match that search' : 'No conversations yet'}
            text={needle ? 'Try a different name or message text.' : 'Open a contact to send your first message.'}
            action={!needle && <Link className="btn primary" to="/contacts">Browse contacts</Link>}
          />
        ) : (
          <div className="list">
            {visible.map((chat) => (
              <Link className="row" key={chat.userId} to={`/chat-interface?user=${encodeURIComponent(chat.userId)}`}>
                <Avatar name={chat.displayName} id={chat.userId} />
                <div className="row-main">
                  <div className="row-title">{chat.displayName}</div>
                  <div className="row-sub">{chat.lastMessage || 'No messages yet'}</div>
                </div>
                <div className="row-side">
                  <span className="time">{timeAgo(chat.lastMessageAt)}</span>
                  {chat.unread > 0 && <span className="badge">{chat.unread}</span>}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
