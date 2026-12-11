import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import Avatar from '../components/Avatar.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Icon from '../components/Icon.jsx';
import { clock, fullDate, timeAgo } from '../lib/format.js';

export default function MessageHistory() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/conversations').then(setConversations).catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    const term = query.trim();
    if (!term) {
      setResults([]);
      setSearching(false);
      return undefined;
    }
    let active = true;
    setSearching(true);
    const timer = setTimeout(() => {
      api(`/api/search?q=${encodeURIComponent(term)}`)
        .then((rows) => { if (active) setResults(rows); })
        .catch((err) => { if (active) setError(err.message); })
        .finally(() => { if (active) setSearching(false); });
    }, 300);
    return () => { active = false; clearTimeout(timer); };
  }, [query]);

  const term = query.trim();

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Message history</h1>
          <p className="sub">Search everything you have said, across every conversation.</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="search">
          <span className="search-icon"><Icon name="search" size={16} /></span>
          <input
            className="input"
            placeholder="Search messages and conversations"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search message history"
          />
        </div>
      </div>

      {error && <div className="alert error" style={{ marginBottom: 14 }}>{error}</div>}

      <div className="card">
        {term ? (
          searching ? (
            <div className="center-note" style={{ minHeight: 140 }}>Searching…</div>
          ) : results.length === 0 ? (
            <EmptyState icon="search" title="No messages found" text={`Nothing matches “${term}”. Try another word.`} />
          ) : (
            <div className="list">
              {results.map((item) => (
                <Link
                  className="row"
                  key={item.id}
                  to={`/chat-interface?user=${encodeURIComponent(item.counterpartId)}`}
                >
                  <Avatar name={item.counterpartName} id={item.counterpartId} size="sm" />
                  <div className="row-main">
                    <div className="row-title">
                      {item.counterpartName}
                      {item.hasAttachments && <span className="pill">file</span>}
                    </div>
                    <div className="row-sub">{item.content}</div>
                  </div>
                  <div className="row-side">
                    <span className="time">{fullDate(item.timestamp)}</span>
                    <span className="time">{clock(item.timestamp)}</span>
                  </div>
                </Link>
              ))}
            </div>
          )
        ) : conversations.length === 0 ? (
          <EmptyState icon="clock" title="No history yet" text="Your conversations will show up here once you start chatting." />
        ) : (
          <>
            <h3 style={{ fontSize: 14, marginBottom: 8, padding: '0 4px' }}>Recent conversations</h3>
            <div className="list">
              {conversations.map((chat) => (
                <Link className="row" key={chat.userId} to={`/chat-interface?user=${encodeURIComponent(chat.userId)}`}>
                  <Avatar name={chat.displayName} id={chat.userId} size="sm" />
                  <div className="row-main">
                    <div className="row-title">{chat.displayName}</div>
                    <div className="row-sub">{chat.lastMessage || 'No messages yet'}</div>
                  </div>
                  <div className="row-side">
                    <span className="time">{timeAgo(chat.lastMessageAt)}</span>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
