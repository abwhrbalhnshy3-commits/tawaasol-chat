import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import Avatar from '../components/Avatar.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Icon from '../components/Icon.jsx';
import { timeAgo } from '../lib/format.js';

export default function ConnectionRequests() {
  const [data, setData] = useState({ incoming: [], outgoing: [] });
  const [tab, setTab] = useState('incoming');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [target, setTarget] = useState('');
  const [sending, setSending] = useState(false);

  function load() {
    return api('/api/connection-requests')
      .then(setData)
      .catch((err) => setError(err.message));
  }

  useEffect(() => { load().finally(() => setLoading(false)); }, []);

  async function respond(id, action, name) {
    setError('');
    setNotice('');
    try {
      await api(`/api/connection-requests/${id}/${action}`, { method: 'POST' });
      setNotice(action === 'accept' ? `${name} is now in your contacts` : `Request from ${name} declined`);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function sendRequest(event) {
    event.preventDefault();
    const toUserId = target.trim();
    if (!toUserId) return;
    setSending(true);
    setError('');
    setNotice('');
    try {
      await api('/api/connection-requests', { method: 'POST', body: JSON.stringify({ toUserId }) });
      setNotice(`Request sent to ${toUserId}`);
      setTarget('');
      await load();
      setTab('outgoing');
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  const rows = tab === 'incoming' ? data.incoming : data.outgoing;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Connection requests</h1>
          <p className="sub">People who want to start a chat with you — and requests you have sent.</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <form onSubmit={sendRequest} className="row-between" style={{ gap: 10, flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 220px' }}>
            <label className="label" htmlFor="request-target">Send a request</label>
            <input
              id="request-target"
              className="input"
              placeholder="User ID"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
          </div>
          <button className="btn primary" type="submit" disabled={sending || !target.trim()}>
            <Icon name="plus" size={16} /> {sending ? 'Sending…' : 'Send request'}
          </button>
        </form>
      </div>

      {notice && <div className="alert" style={{ marginBottom: 14 }}>{notice}</div>}
      {error && <div className="alert error" style={{ marginBottom: 14 }}>{error}</div>}

      <div className="tabs">
        <button className={`tab ${tab === 'incoming' ? 'active' : ''}`} onClick={() => setTab('incoming')}>
          Incoming {data.incoming.length > 0 && `(${data.incoming.length})`}
        </button>
        <button className={`tab ${tab === 'outgoing' ? 'active' : ''}`} onClick={() => setTab('outgoing')}>
          Sent {data.outgoing.length > 0 && `(${data.outgoing.length})`}
        </button>
      </div>

      <div className="card">
        {loading ? (
          <div className="center-note" style={{ minHeight: 140 }}>Loading requests…</div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon="inbox"
            title={tab === 'incoming' ? 'No pending requests' : 'No sent requests'}
            text={tab === 'incoming'
              ? 'When someone asks to chat with you, it will appear here.'
              : 'Requests you send will appear here until they are answered.'}
          />
        ) : (
          <div className="list">
            {rows.map((request) => (
              <div className="row" key={request.id}>
                <Avatar name={request.displayName} id={request.userId} />
                <div className="row-main">
                  <div className="row-title">{request.displayName}</div>
                  <div className="row-sub">@{request.userId} · {timeAgo(request.createdAt)}</div>
                </div>
                {tab === 'incoming' ? (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn sm primary" onClick={() => respond(request.id, 'accept', request.displayName)}>
                      <Icon name="check" size={14} /> Accept
                    </button>
                    <button className="btn sm danger" onClick={() => respond(request.id, 'decline', request.displayName)}>
                      Decline
                    </button>
                  </div>
                ) : (
                  <span className="pill warn">Pending</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
