import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import Avatar from '../components/Avatar.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Icon from '../components/Icon.jsx';

export default function Contacts() {
  const [contacts, setContacts] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [addError, setAddError] = useState('');

  function loadContacts() {
    return api('/api/contacts')
      .then(setContacts)
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    loadContacts().finally(() => setLoading(false));
  }, []);

  // Debounced people search for the "add contact" panel
  useEffect(() => {
    if (!addOpen) return undefined;
    let active = true;
    setSearching(true);
    const timer = setTimeout(() => {
      api(`/api/directory?q=${encodeURIComponent(search.trim())}`)
        .then((rows) => { if (active) setResults(rows); })
        .catch((err) => { if (active) setAddError(err.message); })
        .finally(() => { if (active) setSearching(false); });
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [search, addOpen]);

  async function addContact(userId) {
    setAddError('');
    try {
      await api('/api/contacts', { method: 'POST', body: JSON.stringify({ userId }) });
      await loadContacts();
      setNotice(`${userId} added to your contacts`);
      setResults((rows) => rows.map((r) => (r.userId === userId ? { ...r, isContact: true } : r)));
    } catch (err) {
      setAddError(err.message);
    }
  }

  async function removeContact(userId) {
    setNotice('');
    try {
      await api(`/api/contacts/${encodeURIComponent(userId)}`, { method: 'DELETE' });
      setContacts((rows) => rows.filter((row) => row.userId !== userId));
      setNotice(`${userId} removed from your contacts`);
    } catch (err) {
      setError(err.message);
    }
  }

  const needle = query.trim().toLowerCase();
  const visible = contacts.filter((c) =>
    !needle || (c.displayName || c.userId).toLowerCase().includes(needle)
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Contacts</h1>
          <p className="sub">Manage the people you chat with and start new conversations.</p>
        </div>
        <button className="btn primary" onClick={() => { setAddOpen((v) => !v); setAddError(''); }}>
          <Icon name={addOpen ? 'close' : 'plus'} size={16} /> {addOpen ? 'Close' : 'Add contact'}
        </button>
      </div>

      {addOpen && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="field">
            <label className="label" htmlFor="contact-search">Find people by user ID</label>
            <div className="search">
              <span className="search-icon"><Icon name="search" size={16} /></span>
              <input
                id="contact-search"
                className="input"
                placeholder="Search user IDs"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          {addError && <div className="alert error" style={{ marginBottom: 12 }}>{addError}</div>}
          {searching && <p className="hint">Searching…</p>}
          {!searching && results.length === 0 && <p className="hint">No matching people yet.</p>}
          <div className="list">
            {results.map((person) => (
              <div className="row" key={person.userId}>
                <Avatar name={person.displayName} id={person.userId} size="sm" />
                <div className="row-main">
                  <div className="row-title">{person.displayName}</div>
                  <div className="row-sub">@{person.userId}{person.status ? ` · ${person.status}` : ''}</div>
                </div>
                {person.isContact ? (
                  <span className="pill ok">Contact</span>
                ) : (
                  <button className="btn sm" onClick={() => addContact(person.userId)}>Add</button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {notice && <div className="alert" style={{ marginBottom: 14 }}>{notice}</div>}
      {error && <div className="alert error" style={{ marginBottom: 14 }}>{error}</div>}

      <div className="card">
        <div className="search" style={{ marginBottom: 10 }}>
          <span className="search-icon"><Icon name="search" size={16} /></span>
          <input
            className="input"
            placeholder="Search your contacts"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search contacts"
          />
        </div>

        {loading ? (
          <div className="center-note" style={{ minHeight: 160 }}>Loading contacts…</div>
        ) : visible.length === 0 ? (
          <EmptyState
            icon="users"
            title={needle ? 'No contacts match that search' : 'No contacts yet'}
            text={needle ? 'Try another name.' : 'Add someone by their user ID to start chatting.'}
            action={!needle && <button className="btn primary" onClick={() => setAddOpen(true)}>Add your first contact</button>}
          />
        ) : (
          <div className="list">
            {visible.map((contact) => (
              <div className="row" key={contact.userId}>
                <Avatar name={contact.displayName} id={contact.userId} />
                <div className="row-main">
                  <div className="row-title">{contact.displayName}</div>
                  <div className="row-sub">{contact.status || 'No status'}</div>
                </div>
                <Link className="btn sm primary" to={`/chat-interface?user=${encodeURIComponent(contact.userId)}`}>Message</Link>
                <button className="btn sm danger" onClick={() => removeContact(contact.userId)}>Remove</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
