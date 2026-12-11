import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import Icon from '../components/Icon.jsx';

const PRIVACY = [
  { value: 'everyone', title: 'Everyone', text: 'Anyone on Tawaasol can start a chat with you.' },
  { value: 'contacts', title: 'My contacts', text: 'Only people in your contact list can message you.' },
  { value: 'nobody', title: 'Nobody', text: 'New messages are blocked until you change this.' }
];

export default function Settings() {
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/settings').then(setSettings).catch((err) => setError(err.message));
  }, []);

  function update(patch) {
    setNotice('');
    setSettings((prev) => ({ ...prev, ...patch }));
  }

  async function save() {
    setSaving(true);
    setError('');
    try {
      const saved = await api('/api/settings', { method: 'PATCH', body: JSON.stringify(settings) });
      setSettings(saved);
      setNotice('Settings saved');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!settings) {
    return (
      <>
        <div className="page-head"><div><h1>Settings</h1><p className="sub">Control notifications and who can message you.</p></div></div>
        <div className="card"><div className="center-note" style={{ minHeight: 140 }}>{error || 'Loading settings…'}</div></div>
      </>
    );
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Settings</h1>
          <p className="sub">Control notifications and who can message you.</p>
        </div>
      </div>

      <div className="stack">
        <div className="card">
          <div className="row-between">
            <div style={{ minWidth: 0 }}>
              <strong style={{ fontSize: 14.5 }}>Notification sounds</strong>
              <p className="hint">Play a sound when a new message arrives.</p>
            </div>
            <button
              type="button"
              className="switch"
              role="switch"
              aria-checked={settings.notificationSound}
              aria-label="Notification sounds"
              onClick={() => update({ notificationSound: !settings.notificationSound })}
            >
              <span />
            </button>
          </div>
          <hr style={{ border: 0, borderTop: '1px solid var(--line)', margin: '16px 0' }} />
          <div className="row-between">
            <div style={{ minWidth: 0 }}>
              <strong style={{ fontSize: 14.5 }}>Read receipts</strong>
              <p className="hint">Let contacts know when you have read their messages.</p>
            </div>
            <button
              type="button"
              className="switch"
              role="switch"
              aria-checked={settings.readReceipts}
              aria-label="Read receipts"
              onClick={() => update({ readReceipts: !settings.readReceipts })}
            >
              <span />
            </button>
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: 15, marginBottom: 4 }}>Message privacy</h3>
          <p className="hint" style={{ marginBottom: 14 }}>Choose who is allowed to send you new messages.</p>
          <div className="stack-sm">
            {PRIVACY.map((option) => (
              <label key={option.value} className={`option ${settings.messagePrivacy === option.value ? 'on' : ''}`}>
                <input
                  type="radio"
                  name="messagePrivacy"
                  value={option.value}
                  checked={settings.messagePrivacy === option.value}
                  onChange={() => update({ messagePrivacy: option.value })}
                />
                <span>
                  <strong>{option.title}</strong>
                  <span>{option.text}</span>
                </span>
              </label>
            ))}
          </div>
        </div>

        {notice && <div className="alert">{notice}</div>}
        {error && <div className="alert error">{error}</div>}

        <div>
          <button className="btn primary" onClick={save} disabled={saving}>
            <Icon name="check" size={16} /> {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>
    </>
  );
}
