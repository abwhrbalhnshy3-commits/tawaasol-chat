import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from '../components/Avatar.jsx';
import Icon from '../components/Icon.jsx';
import { fullDate } from '../lib/format.js';

export default function Profile() {
  const { user, setUser, signOut } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setDisplayName(user?.displayName || '');
    setStatus(user?.status || '');
  }, [user]);

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setNotice('');
    setError('');
    try {
      const updated = await api('/api/me', {
        method: 'PATCH',
        body: JSON.stringify({ displayName, status })
      });
      setUser(updated);
      setNotice('Profile updated');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Profile</h1>
          <p className="sub">Update how you appear to the people you chat with.</p>
        </div>
      </div>

      <div className="stack">
        <div className="card">
          <div className="row-between" style={{ alignItems: 'flex-start', gap: 16 }}>
            <div style={{ display: 'flex', gap: 14, alignItems: 'center', minWidth: 0 }}>
              <Avatar name={displayName || user?.displayName} id={user?.userId} size="lg" />
              <div style={{ minWidth: 0 }}>
                <h2 style={{ fontSize: 18 }}>{user?.displayName}</h2>
                <p className="sub">@{user?.userId}</p>
                <p className="hint" style={{ marginTop: 4 }}>{user?.status || 'No status set'}</p>
              </div>
            </div>
            <span className="pill ok">Active</span>
          </div>
        </div>

        <form className="card" onSubmit={save}>
          <h3 style={{ fontSize: 15, marginBottom: 14 }}>Display details</h3>
          <div className="field">
            <label className="label" htmlFor="displayName">Display name</label>
            <input
              id="displayName"
              className="input"
              value={displayName}
              maxLength={60}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name"
            />
            <span className="hint">This is the name contacts see in their chat list.</span>
          </div>
          <div className="field">
            <label className="label" htmlFor="status">Status</label>
            <input
              id="status"
              className="input"
              value={status}
              maxLength={140}
              onChange={(e) => setStatus(e.target.value)}
              placeholder="Available, Busy, On a call…"
            />
          </div>
          {notice && <div className="alert" style={{ marginBottom: 12 }}>{notice}</div>}
          {error && <div className="alert error" style={{ marginBottom: 12 }}>{error}</div>}
          <button className="btn primary" type="submit" disabled={saving}>
            <Icon name="check" size={16} /> {saving ? 'Saving…' : 'Save profile'}
          </button>
        </form>

        <div className="card">
          <h3 style={{ fontSize: 15, marginBottom: 12 }}>Account</h3>
          <div className="stack-sm">
            <div className="row-between">
              <span className="hint">User ID</span>
              <strong style={{ fontSize: 13.5 }}>{user?.userId}</strong>
            </div>
            <div className="row-between">
              <span className="hint">Member since</span>
              <strong style={{ fontSize: 13.5 }}>{user?.createdAt ? fullDate(user.createdAt) : '—'}</strong>
            </div>
          </div>
          <hr style={{ border: 0, borderTop: '1px solid var(--line)', margin: '16px 0' }} />
          <div className="row-between">
            <div>
              <strong style={{ fontSize: 13.5 }}>Sign out</strong>
              <p className="hint">End this session on this device.</p>
            </div>
            <button className="btn danger" onClick={signOut} type="button">
              <Icon name="logout" size={16} /> Sign out
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
