import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'tawasol.ui';

const DEFAULTS = {
  theme: 'light',
  accent: 'emerald',
  wallpaper: 'pattern',
  size: 'md',
  notifications: { messages: true, preview: true },
};

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULTS,
      ...parsed,
      notifications: { ...DEFAULTS.notifications, ...(parsed.notifications || {}) },
    };
  } catch (err) {
    return DEFAULTS;
  }
}

const UICtx = createContext(null);

export function UIProvider({ children }) {
  const [prefs, setPrefs] = useState(load);

  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const resolved =
        prefs.theme === 'system'
          ? window.matchMedia('(prefers-color-scheme: dark)').matches
            ? 'dark'
            : 'light'
          : prefs.theme;
      root.dataset.theme = resolved;
      root.dataset.accent = prefs.accent;
      root.dataset.wallpaper = prefs.wallpaper;
      root.dataset.size = prefs.size;
      const themeColor = document.querySelector('meta[name="theme-color"]');
      if (themeColor) themeColor.setAttribute('content', resolved === 'dark' ? '#0b141a' : '#007a63');
    };
    apply();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    if (prefs.theme !== 'system') return undefined;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [prefs]);

  const value = useMemo(
    () => ({
      ...prefs,
      update: (patch) => setPrefs((prev) => ({ ...prev, ...patch })),
      updateNotifications: (patch) => setPrefs((prev) => ({ ...prev, notifications: { ...prev.notifications, ...patch } })),
    }),
    [prefs]
  );

  return <UICtx.Provider value={value}>{children}</UICtx.Provider>;
}

export function useUI() {
  const ctx = useContext(UICtx);
  if (!ctx) throw new Error('useUI must be used inside UIProvider');
  return ctx;
}
