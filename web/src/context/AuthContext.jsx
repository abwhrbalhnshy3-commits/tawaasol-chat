import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, signIn as signInRequest, signOut as signOutRequest, clearTokens, getAccessToken } from '../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    if (!getAccessToken()) {
      setLoading(false);
      return () => { active = false; };
    }
    api('/api/me')
      .then((profile) => { if (active) setUser(profile); })
      .catch(() => { clearTokens(); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const signIn = useCallback(async (userId) => {
    await signInRequest(userId);
    const profile = await api('/api/me');
    setUser(profile);
    return profile;
  }, []);

  const signOut = useCallback(async () => {
    await signOutRequest();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
