import { useCallback, useEffect, useState } from 'react';

export type Theme = 'dark' | 'light';

const THEME_KEY = 'violao:theme';
const THEME_COLORS: Record<Theme, string> = {
  dark: '#09090b',
  light: '#f4f4f5',
};

const listeners = new Set<() => void>();

export function getStoredTheme(): Theme {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    if (raw === 'light' || raw === 'dark') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'dark';
}

export function applyTheme(theme: Theme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.remove('light', 'dark');
  root.classList.add(theme);

  const metaThemeColor = document.querySelector('meta[name="theme-color"]');
  if (metaThemeColor) {
    metaThemeColor.setAttribute('content', THEME_COLORS[theme]);
  }
}

export function initTheme(): void {
  applyTheme(getStoredTheme());
}

function persistAndNotify(theme: Theme): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore storage errors
  }
  applyTheme(theme);
  for (const listener of listeners) {
    listener();
  }
}

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(() => getStoredTheme());

  useEffect(() => {
    const sync = () => {
      setThemeState(getStoredTheme());
    };
    listeners.add(sync);
    return () => {
      listeners.delete(sync);
    };
  }, []);

  const setTheme = useCallback((next: Theme) => {
    persistAndNotify(next);
  }, []);

  const toggleTheme = useCallback(() => {
    const current = getStoredTheme();
    const next: Theme = current === 'dark' ? 'light' : 'dark';
    persistAndNotify(next);
  }, []);

  return {
    theme,
    setTheme,
    toggleTheme,
  };
}
