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

export type ChordsViewMode = 'all' | 'row' | 'hidden';
export type ChordsDockPosition = 'top' | 'bottom';

const CHORDS_VIEW_MODE_KEY = 'violao:chords_view_mode';
const CHORDS_DOCK_POSITION_KEY = 'violao:chords_dock_position';

function getStoredChordsViewMode(): ChordsViewMode {
  try {
    const raw = localStorage.getItem(CHORDS_VIEW_MODE_KEY);
    if (raw === 'all' || raw === 'row' || raw === 'hidden') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'all';
}

function getStoredChordsDockPosition(): ChordsDockPosition {
  try {
    const raw = localStorage.getItem(CHORDS_DOCK_POSITION_KEY);
    if (raw === 'top' || raw === 'bottom') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'top';
}

export function useChordsBarPreferences() {
  const [viewMode, setViewModeState] = useState<ChordsViewMode>(() =>
    getStoredChordsViewMode(),
  );
  const [dockPosition, setDockPositionState] = useState<ChordsDockPosition>(() =>
    getStoredChordsDockPosition(),
  );

  const setViewMode = useCallback((mode: ChordsViewMode) => {
    setViewModeState(mode);
    try {
      localStorage.setItem(CHORDS_VIEW_MODE_KEY, mode);
    } catch {
      // ignore storage errors
    }
  }, []);

  const setDockPosition = useCallback((pos: ChordsDockPosition) => {
    setDockPositionState(pos);
    try {
      localStorage.setItem(CHORDS_DOCK_POSITION_KEY, pos);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleDockPosition = useCallback(() => {
    setDockPositionState((prev) => {
      const next: ChordsDockPosition = prev === 'top' ? 'bottom' : 'top';
      try {
        localStorage.setItem(CHORDS_DOCK_POSITION_KEY, next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  return {
    viewMode,
    setViewMode,
    dockPosition,
    setDockPosition,
    toggleDockPosition,
  };
}
