import { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Mic, MicOff, Volume2 } from 'lucide-react';
import { BottomNav } from '../components/BottomNav';
import { FLYN_SPEECHES, FlynMascot } from '../components/FlynMascot';
import { ThemeToggleButton } from '../components/ThemeToggleButton';
import { useTheme } from '../hooks/useTheme';
import { useWakeLock } from '../hooks/useWakeLock';
import { playKidsVictoryArpeggio } from '../lib/metronome';
import {
  centsBetween,
  detectPitchYin,
  findClosestGuitarString,
  frequencyToNoteInfo,
  GUITAR_STRINGS,
  playReferenceTone,
  type GuitarString,
} from '../lib/pitchDetection';
import { markDailyMissionStep } from '../services/kidsService';

type TunerMode = 'guitar' | 'chromatic';

interface ReadingState {
  note: string;
  octave: number;
  ptName: string;
  frequency: number;
  targetFrequency: number;
  cents: number;
  detectedStringNumber: GuitarString['number'] | null;
}

interface TunerPageProps {
  embedded?: boolean;
  userId?: string;
}

export function TunerPage({ embedded = false, userId }: TunerPageProps = {}) {
  const { isKidsMode } = useTheme();
  const [mode, setMode] = useState<TunerMode>('guitar');
  const [lockedString, setLockedString] = useState<GuitarString | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reading, setReading] = useState<ReadingState | null>(null);
  const kidsTuneMarkedRef = useRef(false);

  // Mantém a tela acesa enquanto o microfone estiver ativo
  useWakeLock(isListening);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const toneCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const smoothedFreqRef = useRef<number | null>(null);
  const lastSoundAtRef = useRef<number>(0);

  const modeRef = useRef(mode);
  const lockedStringRef = useRef(lockedString);
  modeRef.current = mode;
  lockedStringRef.current = lockedString;

  const stopListening = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      void audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    smoothedFreqRef.current = null;
    setIsListening(false);
    setReading(null);
  }, []);

  useEffect(() => {
    return () => {
      stopListening();
      if (toneCtxRef.current && toneCtxRef.current.state !== 'closed') {
        void toneCtxRef.current.close();
      }
    };
  }, [stopListening]);

  const startListening = async () => {
    setError(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Seu navegador não suporta captura de áudio pelo microfone.');
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;

      const audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 4096;
      source.connect(analyser);

      audioCtxRef.current = audioCtx;
      streamRef.current = stream;
      smoothedFreqRef.current = null;
      lastSoundAtRef.current = performance.now();
      setIsListening(true);

      const buffer = new Float32Array(analyser.fftSize);

      const tick = () => {
        analyser.getFloatTimeDomainData(buffer);
        const pitch = detectPitchYin(buffer, audioCtx.sampleRate);
        const now = performance.now();

        if (pitch) {
          lastSoundAtRef.current = now;
          const prev = smoothedFreqRef.current;

          // Suavização exponencial para estabilidade visual sem travar saltos de corda
          const freq =
            prev !== null && Math.abs(pitch.frequency - prev) / prev < 0.08
              ? prev * 0.72 + pitch.frequency * 0.28
              : pitch.frequency;
          smoothedFreqRef.current = freq;

          if (modeRef.current === 'guitar') {
            const target = lockedStringRef.current;
            if (target) {
              setReading({
                note: target.note,
                octave: target.octave,
                ptName: target.ptName,
                frequency: freq,
                targetFrequency: target.frequency,
                cents: centsBetween(freq, target.frequency),
                detectedStringNumber: target.number,
              });
            } else {
              const closest = findClosestGuitarString(freq);
              setReading({
                note: closest.string.note,
                octave: closest.string.octave,
                ptName: closest.string.ptName,
                frequency: freq,
                targetFrequency: closest.string.frequency,
                cents: closest.cents,
                detectedStringNumber: closest.string.number,
              });
            }
          } else {
            const info = frequencyToNoteInfo(freq);
            setReading({
              note: info.note,
              octave: info.octave,
              ptName: info.ptName,
              frequency: freq,
              targetFrequency: info.targetFrequency,
              cents: info.cents,
              detectedStringNumber: null,
            });
          }
        } else if (now - lastSoundAtRef.current > 1200) {
          smoothedFreqRef.current = null;
          setReading(null);
        }

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    } catch (err) {
      stopListening();
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        setError(
          'Permissão do microfone negada. Libere o acesso nas configurações do navegador.',
        );
      } else if (err instanceof DOMException && err.name === 'NotFoundError') {
        setError('Nenhum microfone encontrado neste dispositivo.');
      } else {
        setError('Não foi possível iniciar o microfone.');
      }
    }
  };

  const handleToggleMic = () => {
    if (isListening) {
      stopListening();
    } else {
      void startListening();
    }
  };

  const handlePlayString = (str: GuitarString) => {
    toneCtxRef.current = playReferenceTone(str.frequency, toneCtxRef.current);
  };

  const clampedCents = reading
    ? Math.max(-50, Math.min(50, reading.cents))
    : 0;
  const isInTune = Boolean(reading && Math.abs(reading.cents) <= 5);
  const isFlat = Boolean(reading && reading.cents < -5);
  const isVeryOutOfTune = Boolean(reading && Math.abs(reading.cents) > 22);

  useEffect(() => {
    if (isKidsMode && isInTune && userId && !kidsTuneMarkedRef.current) {
      kidsTuneMarkedRef.current = true;
      void markDailyMissionStep(userId, 'tune').then((res) => {
        if (res.missionJustCompleted) {
          playKidsVictoryArpeggio();
          void confetti({
            particleCount: 75,
            spread: 70,
            origin: { y: 0.65 },
            colors: ['#F47B20', '#087F9C', '#22C55E', '#A855F7', '#FACC15'],
          });
        }
      });
    }
  }, [isInTune, isKidsMode, userId]);

  // Ângulo do ponteiro (-65° a +65°)
  const needleAngle = (clampedCents / 50) * 65;

  const modeSwitcher = (
    <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900 p-1">
      <button
        type="button"
        onClick={() => setMode('guitar')}
        className={[
          'rounded-lg px-2.5 py-1 text-xs font-medium transition',
          mode === 'guitar'
            ? 'bg-amber-500 text-zinc-950'
            : 'text-zinc-400 hover:text-zinc-200',
        ].join(' ')}
      >
        Violão
      </button>
      <button
        type="button"
        onClick={() => {
          setMode('chromatic');
          setLockedString(null);
        }}
        className={[
          'rounded-lg px-2.5 py-1 text-xs font-medium transition',
          mode === 'chromatic'
            ? 'bg-amber-500 text-zinc-950'
            : 'text-zinc-400 hover:text-zinc-200',
        ].join(' ')}
      >
        Cromático
      </button>
    </div>
  );

  const mainContent = (
    <main className="mx-auto max-w-2xl space-y-5 px-4 py-5">
      {embedded && (
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-zinc-400">
            Afinação EADGBE (440 Hz)
          </span>
          {modeSwitcher}
        </div>
      )}
        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300"
          >
            {error}
          </div>
        )}

        {isKidsMode && (
          <FlynMascot
            mood={isInTune ? 'happy' : isVeryOutOfTune ? 'confused' : 'idle'}
            size="sm"
            speech={
              isInTune
                ? FLYN_SPEECHES.tuned
                : isVeryOutOfTune
                  ? FLYN_SPEECHES.outOfTune
                  : 'Toque uma corda bem devagarzinho para acordar o violão!'
            }
          />
        )}

        {/* Mostrador principal */}
        <section
          className={[
            'rounded-3xl border p-5 text-center transition-colors',
            isInTune
              ? 'border-emerald-500/40 bg-emerald-500/5'
              : 'border-zinc-800/90 bg-zinc-900/50',
          ].join(' ')}
        >
          {/* Medidor semicircular SVG */}
          <div className="mx-auto max-w-[280px]">
            <svg viewBox="0 0 240 130" className="w-full h-auto overflow-visible">
              {/* Arco base */}
              <path
                d="M 25 112 A 95 95 0 0 1 215 112"
                fill="none"
                stroke="var(--svg-track)"
                strokeWidth="10"
                strokeLinecap="round"
              />
              {/* Zona central afinada (±5 cents) */}
              <path
                d="M 109 18 A 95 95 0 0 1 131 18"
                fill="none"
                stroke={isInTune ? '#10b981' : 'var(--svg-center-idle)'}
                strokeWidth="10"
                strokeLinecap="round"
              />

              {/* Marcações -50, 0, +50 */}
              <text x="16" y="124" fill="var(--svg-muted)" fontSize="10" textAnchor="middle">
                -50
              </text>
              <text x="120" y="9" fill="var(--svg-open)" fontSize="10" textAnchor="middle">
                0¢
              </text>
              <text x="224" y="124" fill="var(--svg-muted)" fontSize="10" textAnchor="middle">
                +50
              </text>

              {/* Ponteiro */}
              <g
                transform={`rotate(${needleAngle} 120 112)`}
                style={{ transition: 'transform 90ms ease-out' }}
              >
                <line
                  x1="120"
                  y1="112"
                  x2="120"
                  y2="26"
                  stroke={
                    !reading
                      ? 'var(--svg-string)'
                      : isInTune
                        ? '#10b981'
                        : isFlat
                          ? 'var(--svg-accent)'
                          : '#f97316'
                  }
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <circle
                  cx="120"
                  cy="112"
                  r="6"
                  fill={isInTune ? '#10b981' : 'var(--svg-pivot)'}
                />
              </g>
            </svg>
          </div>

          {/* Nota e orientação */}
          <div className="mt-1 space-y-1.5">
            {reading ? (
              <>
                <div className="flex items-baseline justify-center gap-1">
                  <span
                    className={[
                      'font-mono text-5xl font-extrabold tracking-tight',
                      isInTune
                        ? 'text-emerald-400'
                        : isFlat
                          ? 'text-amber-400'
                          : 'text-orange-400',
                    ].join(' ')}
                  >
                    {reading.note}
                  </span>
                  <span className="font-mono text-xl font-semibold text-zinc-400">
                    {reading.octave}
                  </span>
                </div>

                <p className="text-xs text-zinc-400">
                  {reading.ptName} • {reading.frequency.toFixed(1)} Hz •{' '}
                  <span className="font-mono font-semibold text-zinc-200">
                    {reading.cents > 0 ? `+${reading.cents}` : reading.cents}¢
                  </span>
                </p>

                <p
                  className={[
                    'pt-1 text-sm font-semibold',
                    isInTune
                      ? 'text-emerald-400'
                      : isFlat
                        ? 'text-amber-300'
                        : 'text-orange-300',
                  ].join(' ')}
                >
                  {isInTune
                    ? 'Afinada!'
                    : isFlat
                      ? 'Grave — aperte a tarraxa ↑'
                      : 'Aguda — solte a tarraxa ↓'}
                </p>
              </>
            ) : (
              <div className="py-3">
                <p className="font-mono text-4xl font-bold text-zinc-600">--</p>
                <p className="mt-2 text-xs text-zinc-400">
                  {isListening
                    ? 'Toque uma corda do violão perto do microfone...'
                    : 'Toque no botão abaixo para ativar o microfone'}
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleToggleMic}
            className={[
              'mt-5 inline-flex w-full max-w-xs items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold transition active:scale-[0.98]',
              isListening
                ? 'border border-zinc-700 bg-zinc-800 text-zinc-100 hover:bg-zinc-700'
                : 'bg-amber-500 text-zinc-950 shadow-lg shadow-amber-500/20 hover:bg-amber-400',
            ].join(' ')}
          >
            {isListening ? (
              <>
                <MicOff className="h-4 w-4" />
                Parar afinador
              </>
            ) : (
              <>
                <Mic className="h-4 w-4" />
                Ativar microfone
              </>
            )}
          </button>
        </section>

        {/* Seletor de cordas + som de referência */}
        <section className="space-y-3 rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Cordas do violão
            </h2>
            {mode === 'guitar' && (
              <button
                type="button"
                onClick={() => setLockedString(null)}
                className={[
                  'rounded-lg border px-2.5 py-1 text-[11px] font-medium transition',
                  lockedString === null
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                    : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200',
                ].join(' ')}
              >
                Auto
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {GUITAR_STRINGS.map((str) => {
              const isLocked = lockedString?.number === str.number;
              const isDetected = reading?.detectedStringNumber === str.number;
              const highlighted = isLocked || isDetected;

              return (
                <div
                  key={str.number}
                  className={[
                    'flex flex-col items-center rounded-xl border p-2 transition',
                    highlighted && isInTune && isDetected
                      ? 'border-emerald-500/50 bg-emerald-500/10'
                      : highlighted
                        ? 'border-amber-500/60 bg-amber-500/15'
                        : 'border-zinc-800 bg-zinc-950/70',
                  ].join(' ')}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setMode('guitar');
                      setLockedString((prev) =>
                        prev?.number === str.number ? null : str,
                      );
                    }}
                    className="flex w-full flex-col items-center text-center"
                  >
                    <span className="text-[10px] text-zinc-500">
                      {str.number}ª corda
                    </span>
                    <span className="mt-0.5 font-mono text-lg font-bold text-zinc-100">
                      {str.note}
                    </span>
                    <span className="text-[10px] text-zinc-400">
                      {str.ptName}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePlayString(str)}
                    aria-label={`Ouvir nota de referência ${str.label}`}
                    title={`Ouvir ${str.label} (${str.frequency} Hz)`}
                    className="mt-2 flex w-full items-center justify-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 py-1 text-[10px] text-zinc-300 hover:border-amber-500/40 hover:text-amber-300"
                  >
                    <Volume2 className="h-3 w-3" />
                    Ouvir
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </main>
  );

  if (embedded) {
    return mainContent;
  }

  return (
    <div className="min-h-screen bg-zinc-950 pb-28 pt-safe">
      <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-zinc-950/95 px-4 py-3.5 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-zinc-100">
              Afinador
            </h1>
            <p className="text-xs text-zinc-400">
              Afinação padrão EADGBE (440 Hz)
            </p>
          </div>

          <div className="flex items-center gap-2">
            {modeSwitcher}
            <ThemeToggleButton />
          </div>
        </div>
      </header>

      {mainContent}

      <BottomNav />
    </div>
  );
}
