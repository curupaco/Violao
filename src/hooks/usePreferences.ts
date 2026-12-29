import { useCallback, useState } from 'react';

const FONT_SIZE_KEY = 'violao:default_font_size';
export const MIN_FONT_SIZE = 12;
export const MAX_FONT_SIZE = 28;
export const DEFAULT_FONT_SIZE = 16;

export function getStoredDefaultFontSize(): number {
  try {
    const raw = localStorage.getItem(FONT_SIZE_KEY);
    if (!raw) return DEFAULT_FONT_SIZE;
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= MIN_FONT_SIZE && parsed <= MAX_FONT_SIZE) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_FONT_SIZE;
}

export function setStoredDefaultFontSize(size: number): number {
  const clamped = Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, Math.round(size)));
  try {
    localStorage.setItem(FONT_SIZE_KEY, String(clamped));
  } catch {
    // ignore storage errors
  }
  return clamped;
}

export function useDefaultFontSize() {
  const [defaultFontSize, setDefaultFontSizeState] = useState<number>(() =>
    getStoredDefaultFontSize(),
  );

  const updateDefaultFontSize = useCallback((size: number) => {
    const clamped = setStoredDefaultFontSize(size);
    setDefaultFontSizeState(clamped);
  }, []);

  return {
    defaultFontSize,
    updateDefaultFontSize,
  };
}
