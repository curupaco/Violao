import { useCallback, useEffect, useState } from 'react';

export type AdultTheme = 'dark' | 'light';
export type Theme = AdultTheme | 'kids';

const THEME_KEY = 'violao:theme';
const KIDS_MODE_KEY = 'violao:kids_mode';

const THEME_COLORS: Record<Theme, string> = {
  dark: '#09090b',
  light: '#f4f4f5',
  kids: '#FFF0D8',
};

const listeners = new Set<() => void>();

export function getStoredAdultTheme(): AdultTheme {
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

export function getStoredKidsMode(): boolean {
  try {
    return localStorage.getItem(KIDS_MODE_KEY) === 'true';
  } catch {
    // ignore storage errors
  }
  return false;
}

export function getStoredTheme(): Theme {
  if (getStoredKidsMode()) {
    return 'kids';
  }
  return getStoredAdultTheme();
}

export function applyTheme(theme: Theme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  if (theme === 'kids') {
    root.classList.remove('light', 'dark');
    root.setAttribute('data-theme', 'kids');
  } else {
    root.removeAttribute('data-theme');
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
  }

  const metaThemeColor = document.querySelector('meta[name="theme-color"]');
  if (metaThemeColor) {
    metaThemeColor.setAttribute('content', THEME_COLORS[theme]);
  }
}

export function initTheme(): void {
  applyTheme(getStoredTheme());
}

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

function persistAdultTheme(theme: AdultTheme): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore storage errors
  }
  if (!getStoredKidsMode()) {
    applyTheme(theme);
  }
  notifyListeners();
}

export function setStoredKidsMode(enabled: boolean): void {
  try {
    localStorage.setItem(KIDS_MODE_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
  applyTheme(enabled ? 'kids' : getStoredAdultTheme());
  notifyListeners();
}

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(() => getStoredTheme());
  const [adultTheme, setAdultThemeState] = useState<AdultTheme>(() =>
    getStoredAdultTheme(),
  );

  useEffect(() => {
    const sync = () => {
      setThemeState(getStoredTheme());
      setAdultThemeState(getStoredAdultTheme());
    };
    listeners.add(sync);
    return () => {
      listeners.delete(sync);
    };
  }, []);

  const setTheme = useCallback((next: Theme) => {
    if (next === 'kids') {
      setStoredKidsMode(true);
      return;
    }
    try {
      localStorage.setItem(KIDS_MODE_KEY, 'false');
    } catch {
      // ignore storage errors
    }
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // ignore storage errors
    }
    applyTheme(next);
    notifyListeners();
  }, []);

  const toggleTheme = useCallback(() => {
    if (getStoredKidsMode()) return;
    const current = getStoredAdultTheme();
    const next: AdultTheme = current === 'dark' ? 'light' : 'dark';
    persistAdultTheme(next);
  }, []);

  const setKidsMode = useCallback((enabled: boolean) => {
    setStoredKidsMode(enabled);
  }, []);

  return {
    theme,
    adultTheme,
    isKidsMode: theme === 'kids',
    setTheme,
    toggleTheme,
    setKidsMode,
  };
}
