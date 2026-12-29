import { useEffect, useRef, useState } from 'react';

interface WakeLockState {
  isSupported: boolean;
  isActive: boolean;
  error: string | null;
}

/**
 * Mantém a tela do dispositivo acesa enquanto `enabled` for verdadeiro
 * usando a Screen Wake Lock API, com reativação automática ao voltar para o app.
 */
export function useWakeLock(enabled = true): WakeLockState {
  const isSupported =
    typeof navigator !== 'undefined' && 'wakeLock' in navigator;

  const sentinelRef = useRef<WakeLockSentinel | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || !isSupported) {
      setIsActive(false);
      return;
    }

    let cancelled = false;

    const requestWakeLock = async () => {
      if (cancelled || document.visibilityState !== 'visible') return;
      try {
        // Evita duplicar sentinel se já estiver ativo
        if (sentinelRef.current && !sentinelRef.current.released) {
          setIsActive(true);
          return;
        }
        const sentinel = await navigator.wakeLock.request('screen');
        if (cancelled) {
          await sentinel.release().catch(() => {});
          return;
        }
        sentinelRef.current = sentinel;
        setIsActive(true);
        setError(null);

        sentinel.addEventListener('release', () => {
          if (!cancelled) {
            setIsActive(false);
          }
        });
      } catch (err) {
        if (!cancelled) {
          setIsActive(false);
          setError(
            err instanceof Error
              ? err.message
              : 'Não foi possível manter a tela acesa.',
          );
        }
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void requestWakeLock();
      }
    };

    void requestWakeLock();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (sentinelRef.current) {
        const current = sentinelRef.current;
        sentinelRef.current = null;
        void current.release().catch(() => {});
      }
      setIsActive(false);
    };
  }, [enabled, isSupported]);

  return { isSupported, isActive, error };
}
