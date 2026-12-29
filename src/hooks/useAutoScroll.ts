import { useCallback, useEffect, useRef, useState } from 'react';

interface UseAutoScrollOptions {
  initialSpeed?: number;
  minSpeed?: number;
  maxSpeed?: number;
  onSpeedChange?: (speed: number) => void;
}

/**
 * Auto-scroll suave baseado em requestAnimationFrame com acumulador sub-pixel.
 * Escala de velocidade: 0 (parado) a 10 (rápido), em pixels por segundo.
 */
export function useAutoScroll({
  initialSpeed = 2,
  minSpeed = 0,
  maxSpeed = 10,
  onSpeedChange,
}: UseAutoScrollOptions = {}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeedState] = useState(
    Math.min(maxSpeed, Math.max(minSpeed, initialSpeed)),
  );

  const speedRef = useRef(speed);
  speedRef.current = speed;

  const onSpeedChangeRef = useRef(onSpeedChange);
  onSpeedChangeRef.current = onSpeedChange;

  useEffect(() => {
    setSpeedState(Math.min(maxSpeed, Math.max(minSpeed, initialSpeed)));
  }, [initialSpeed, minSpeed, maxSpeed]);

  const setSpeed = useCallback(
    (next: number) => {
      const clamped = Math.min(maxSpeed, Math.max(minSpeed, next));
      setSpeedState(clamped);
      onSpeedChangeRef.current?.(clamped);
      if (clamped === 0) {
        setIsPlaying(false);
      }
    },
    [minSpeed, maxSpeed],
  );

  const increaseSpeed = useCallback(() => {
    setSpeed(speedRef.current + 1);
  }, [setSpeed]);

  const decreaseSpeed = useCallback(() => {
    setSpeed(speedRef.current - 1);
  }, [setSpeed]);

  const play = useCallback(() => {
    if (speedRef.current === 0) {
      setSpeed(1);
    }
    setIsPlaying(true);
  }, [setSpeed]);

  const pause = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const toggle = useCallback(() => {
    setIsPlaying((prev) => {
      if (!prev && speedRef.current === 0) {
        setSpeed(1);
      }
      return !prev;
    });
  }, [setSpeed]);

  useEffect(() => {
    if (!isPlaying) return;

    let rafId = 0;
    let lastTimestamp = 0;
    let pixelCarry = 0;

    const step = (timestamp: number) => {
      if (lastTimestamp === 0) {
        lastTimestamp = timestamp;
      }
      const deltaSeconds = Math.min((timestamp - lastTimestamp) / 1000, 0.1);
      lastTimestamp = timestamp;

      // Velocidade em px/s: curva progressiva confortável para leitura de cifras
      // speed 1 ≈ 14 px/s, speed 2 ≈ 24 px/s, speed 5 ≈ 62 px/s, speed 10 ≈ 145 px/s
      const currentSpeed = speedRef.current;
      if (currentSpeed > 0) {
        const pxPerSec = 8 + currentSpeed * 10 + currentSpeed * currentSpeed * 0.4;
        pixelCarry += pxPerSec * deltaSeconds;

        if (pixelCarry >= 1) {
          const wholePixels = Math.floor(pixelCarry);
          pixelCarry -= wholePixels;
          window.scrollBy({ top: wholePixels, behavior: 'instant' as ScrollBehavior });

          const atBottom =
            window.innerHeight + window.scrollY >=
            document.documentElement.scrollHeight - 2;
          if (atBottom) {
            setIsPlaying(false);
            return;
          }
        }
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [isPlaying]);

  return {
    isPlaying,
    speed,
    setSpeed,
    increaseSpeed,
    decreaseSpeed,
    play,
    pause,
    toggle,
  };
}
