const ACCESS_KEY = 'tawaasol.access';
const REFRESH_KEY = 'tawaasol.refresh';

export const getAccessToken = () => localStorage.getItem(ACCESS_KEY);

export function setTokens({ accessToken, refreshToken }) {
  if (accessToken) localStorage.setItem(ACCESS_KEY, accessToken);
  if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

async function request(path, options = {}, token) {
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body && !(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  return fetch(path, { ...options, headers });
}

async function refreshAccessToken() {
  const refreshToken = localStorage.getItem(REFRESH_KEY);
  if (!refreshToken) return null;
  const res = await fetch('/auth/refresh', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken })
  });
  if (!res.ok) {
    clearTokens();
    return null;
  }
  const data = await res.json();
  setTokens(data);
  return data.accessToken;
}

export async function api(path, options = {}) {
  let res = await request(path, options, getAccessToken());
  if (res.status === 401 && localStorage.getItem(REFRESH_KEY)) {
    const token = await refreshAccessToken();
    if (token) res = await request(path, options, token);
  }
  if (!res.ok) {
    let message = res.statusText || 'Request failed';
    try {
      const body = await res.json();
      if (body && body.error) message = body.error;
    } catch (err) { /* non-JSON error body */ }
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }
  if (res.status === 204) return null;
  return res.json();
}

export async function signIn(userId) {
  const res = await fetch('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId })
  });
  if (!res.ok) throw new Error('Could not sign in with that ID');
  const data = await res.json();
  setTokens(data);
  return data;
}

export async function signOut() {
  const refreshToken = localStorage.getItem(REFRESH_KEY);
  clearTokens();
  if (!refreshToken) return;
  try {
    await fetch('/auth/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken })
    });
  } catch (err) { /* best effort */ }
}

export async function uploadFile(file) {
  const form = new FormData();
  form.append('file', file);
  return api('/api/upload', { method: 'POST', body: form });
}
