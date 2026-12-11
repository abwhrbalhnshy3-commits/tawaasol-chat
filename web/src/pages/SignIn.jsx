import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Icon from '../components/Icon.jsx';

export default function SignIn() {
  const { user, signIn } = useAuth();
  const [userId, setUserId] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  async function submit(event) {
    event.preventDefault();
    const value = userId.trim();
    if (!value) {
      setError('Enter a user ID to continue');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await signIn(value);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="signin">
      <div className="signin-card">
        <div className="brand">
          <span className="brand-mark"><Icon name="chat" size={19} /></span>
          <span>
            <span className="brand-name">Tawaasol Chat</span>
            <span className="brand-sub">Sign in to your workspace</span>
          </span>
        </div>

        <form onSubmit={submit}>
          <div className="field">
            <label className="label" htmlFor="userId">User ID</label>
            <input
              id="userId"
              className="input"
              placeholder="e.g. demo"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              autoComplete="username"
            />
            <span className="hint">An ID that does not exist yet creates a new account.</span>
          </div>
          {error && <div className="alert error" style={{ marginBottom: 14 }}>{error}</div>}
          <button className="btn primary block" type="submit" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="hint" style={{ marginTop: 16 }}>
          Try the sample account <strong>demo</strong> to explore the workspace with example conversations.
        </p>
      </div>
    </div>
  );
}
