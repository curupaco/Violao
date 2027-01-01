import { useEffect, useRef, useState } from 'react';
import {
  Hand,
  Minus,
  Pause,
  Play,
  Plus,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BottomNav } from '../components/BottomNav';
import { FlynMascot } from '../components/FlynMascot';
import { ThemeToggleButton } from '../components/ThemeToggleButton';
import { useTheme } from '../hooks/useTheme';
import { useWakeLock } from '../hooks/useWakeLock';
import { MetronomeEngine } from '../lib/metronome';

const BPM_STORAGE_KEY = 'violao:metronome_bpm';
const BEATS_STORAGE_KEY = 'violao:metronome_beats';
const MIN_BPM = 30;
const MAX_BPM = 240;

const TIME_SIGNATURES: Array<{ beats: number; label: string }> = [
  { beats: 2, label: '2/4' },
  { beats: 3, label: '3/4' },
  { beats: 4, label: '4/4' },
  { beats: 5, label: '5/4' },
  { beats: 6, label: '6/8' },
];

const BPM_PRESETS = [60, 80, 100, 120, 140];

function getStoredBpm(): number {
  try {
    const raw = Number(localStorage.getItem(BPM_STORAGE_KEY));
    if (Number.isFinite(raw) && raw >= MIN_BPM && raw <= MAX_BPM) {
      return Math.round(raw);
    }
  } catch {
    // ignore storage errors
  }
  return 90;
}

function getStoredBeats(): number {
  try {
    const raw = Number(localStorage.getItem(BEATS_STORAGE_KEY));
    if (TIME_SIGNATURES.some((t) => t.beats === raw)) {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 4;
}

function getTempoMarking(bpm: number): string {
  if (bpm < 60) return 'Largo';
  if (bpm < 76) return 'Adagio';
  if (bpm < 108) return 'Andante';
  if (bpm < 120) return 'Moderato';
  if (bpm < 168) return 'Allegro';
  return 'Presto';
}

interface MetronomePageProps {
  embedded?: boolean;
}

export function MetronomePage({ embedded = false }: MetronomePageProps = {}) {
  const { isKidsMode } = useTheme();
  const [bpm, setBpm] = useState<number>(() => getStoredBpm());
  const [beatsPerBar, setBeatsPerBar] = useState<number>(() => getStoredBeats());
  const [subdivisionsPerBeat, setSubdivisionsPerBeat] = useState<1 | 2>(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [activeBeat, setActiveBeat] = useState<number>(-1);

  const engineRef = useRef<MetronomeEngine | null>(null);
  const tapTimesRef = useRef<number[]>([]);

  useWakeLock(isPlaying);

  useEffect(() => {
    try {
      localStorage.setItem(BPM_STORAGE_KEY, String(bpm));
    } catch {
      // ignore storage errors
    }
  }, [bpm]);

  useEffect(() => {
    try {
      localStorage.setItem(BEATS_STORAGE_KEY, String(beatsPerBar));
    } catch {
      // ignore storage errors
    }
  }, [beatsPerBar]);

  useEffect(() => {
    const engine = new MetronomeEngine({
      bpm,
      beatsPerBar,
      subdivisionsPerBeat,
      muted,
      onTick: (info) => {
        if (info.subdivision === 0) {
          setActiveBeat(info.beatInBar);
        }
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.updateConfig({
      bpm,
      beatsPerBar,
      subdivisionsPerBeat,
      muted,
    });
  }, [bpm, beatsPerBar, subdivisionsPerBeat, muted]);

  const togglePlay = () => {
    const engine = engineRef.current;
    if (!engine) return;
    if (isPlaying) {
      engine.stop();
      setIsPlaying(false);
      setActiveBeat(-1);
    } else {
      engine.start();
      setIsPlaying(true);
    }
  };

  const adjustBpm = (delta: number) => {
    setBpm((prev) => Math.max(MIN_BPM, Math.min(MAX_BPM, prev + delta)));
  };

  const handleTapTempo = () => {
    const now = performance.now();
    const recent = tapTimesRef.current.filter((t) => now - t < 2500);
    recent.push(now);
    tapTimesRef.current = recent.slice(-5);

    if (recent.length >= 2) {
      let sum = 0;
      for (let i = 1; i < recent.length; i++) {
        sum += recent[i] - recent[i - 1];
      }
      const avgMs = sum / (recent.length - 1);
      const nextBpm = Math.round(60000 / avgMs);
      setBpm(Math.max(MIN_BPM, Math.min(MAX_BPM, nextBpm)));
    }
  };

  const currentSignatureLabel =
    TIME_SIGNATURES.find((t) => t.beats === beatsPerBar)?.label ??
    `${beatsPerBar}/4`;
  const tempoMarking = getTempoMarking(bpm);

  const mainContent = (
    <main className="mx-auto max-w-2xl space-y-4 px-4 py-5">
      {isKidsMode && (
        <FlynMascot
          mood="beat"
          size="sm"
          pulse={isPlaying && activeBeat === 0}
          speech={
            isPlaying
              ? 'Acompanhe o pulso junto comigo!'
              : 'Escolha a velocidade e toque junto com o Flyn!'
          }
        />
      )}
      {/* Card principal: indicador visual de tempos + BPM */}
        <section className="rounded-3xl border border-zinc-800/90 bg-zinc-900/50 p-5 space-y-5">
          {/* Bolinhas dos tempos do compasso */}
          <div className="flex items-center justify-center gap-2.5">
            {Array.from({ length: beatsPerBar }, (_, i) => {
              const isCurrent = isPlaying && activeBeat === i;
              const isDownbeat = i === 0;
              return (
                <div
                  key={i}
                  className={[
                    'flex h-10 w-10 items-center justify-center rounded-full border font-mono text-xs font-bold transition-all duration-75',
                    isCurrent
                      ? isDownbeat
                        ? 'scale-110 border-emerald-400 bg-emerald-500 text-zinc-950 shadow-lg shadow-emerald-500/25'
                        : 'scale-110 border-amber-400 bg-amber-500 text-zinc-950 shadow-lg shadow-amber-500/25'
                      : isDownbeat
                        ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                        : 'border-zinc-800 bg-zinc-950 text-zinc-500',
                  ].join(' ')}
                >
                  {i + 1}
                </div>
              );
            })}
          </div>

          {/* Leitura grande de BPM */}
          <div className="text-center">
            <div className="flex items-baseline justify-center gap-2">
              <span className="font-mono text-6xl font-extrabold tracking-tight text-zinc-100">
                {bpm}
              </span>
              <span className="text-sm font-semibold uppercase tracking-wider text-amber-400">
                {isKidsMode ? 'Velocidade' : 'BPM'}
              </span>
            </div>
            <p className="mt-1 text-xs font-medium text-zinc-400">
              {tempoMarking}
            </p>
          </div>

          {/* Slider */}
          <input
            type="range"
            min={MIN_BPM}
            max={MAX_BPM}
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            aria-label="Ajustar BPM"
            className="w-full accent-amber-500 cursor-pointer"
          />

          {/* Botões -5 / -1 / Tap / +1 / +5 */}
          <div className="grid grid-cols-5 gap-2">
            <button
              type="button"
              onClick={() => adjustBpm(-5)}
              disabled={bpm <= MIN_BPM}
              className="rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 font-mono text-xs font-semibold text-zinc-200 transition hover:border-zinc-700 disabled:opacity-40"
            >
              -5
            </button>
            <button
              type="button"
              onClick={() => adjustBpm(-1)}
              disabled={bpm <= MIN_BPM}
              aria-label="Diminuir 1 BPM"
              className="flex items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 text-zinc-200 transition hover:border-zinc-700 disabled:opacity-40"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleTapTempo}
              className="flex items-center justify-center gap-1 rounded-xl border border-amber-500/40 bg-amber-500/10 py-2.5 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20 active:scale-95"
            >
              <Hand className="h-3.5 w-3.5" />
              {isKidsMode ? 'Batida' : 'Tap'}
            </button>
            <button
              type="button"
              onClick={() => adjustBpm(1)}
              disabled={bpm >= MAX_BPM}
              aria-label="Aumentar 1 BPM"
              className="flex items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 text-zinc-200 transition hover:border-zinc-700 disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => adjustBpm(5)}
              disabled={bpm >= MAX_BPM}
              className="rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 font-mono text-xs font-semibold text-zinc-200 transition hover:border-zinc-700 disabled:opacity-40"
            >
              +5
            </button>
          </div>

          {/* Atalhos rápidos de BPM */}
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {BPM_PRESETS.map((preset) => {
              const active = bpm === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setBpm(preset)}
                  className={[
                    'rounded-lg border px-2.5 py-1 font-mono text-xs font-medium transition',
                    active
                      ? 'border-amber-500/60 bg-amber-500 text-zinc-950'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200',
                  ].join(' ')}
                >
                  {preset}
                </button>
              );
            })}
          </div>
        </section>

        {/* Configurações de compasso e subdivisão */}
        <section className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-4 space-y-3.5">
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-zinc-300">
              Compasso
            </span>
            <div className="grid grid-cols-5 gap-1.5">
              {TIME_SIGNATURES.map((sig) => {
                const active = beatsPerBar === sig.beats;
                return (
                  <button
                    key={sig.beats}
                    type="button"
                    onClick={() => {
                      setBeatsPerBar(sig.beats);
                      setActiveBeat(-1);
                    }}
                    className={[
                      'rounded-xl border py-2 font-mono text-xs font-semibold transition',
                      active
                        ? 'border-amber-500/60 bg-amber-500 text-zinc-950'
                        : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700',
                    ].join(' ')}
                  >
                    {sig.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-zinc-300">
              Subdivisão
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setSubdivisionsPerBeat(1)}
                className={[
                  'rounded-xl border py-2 text-xs font-semibold transition',
                  subdivisionsPerBeat === 1
                    ? 'border-amber-500/60 bg-amber-500 text-zinc-950'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700',
                ].join(' ')}
              >
                Semínima (1×)
              </button>
              <button
                type="button"
                onClick={() => setSubdivisionsPerBeat(2)}
                className={[
                  'rounded-xl border py-2 text-xs font-semibold transition',
                  subdivisionsPerBeat === 2
                    ? 'border-amber-500/60 bg-amber-500 text-zinc-950'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700',
                ].join(' ')}
              >
                Colcheia (2×)
              </button>
            </div>
          </div>
        </section>

        {/* Controles principais: Iniciar/Pausar + Silenciar */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={togglePlay}
            className={[
              'flex flex-1 items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold transition active:scale-[0.99]',
              isPlaying
                ? 'border border-zinc-700 bg-zinc-800 text-zinc-100 hover:bg-zinc-700'
                : 'bg-amber-500 text-zinc-950 shadow-lg shadow-amber-500/20 hover:bg-amber-400',
            ].join(' ')}
          >
            {isPlaying ? (
              <>
                <Pause className="h-4 w-4 fill-current" />
                Pausar
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                {isKidsMode ? 'Começar Ritmo' : 'Iniciar Metrônomo'}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Ativar som' : 'Silenciar som'}
            title={muted ? 'Ativar som' : 'Silenciar som'}
            className={[
              'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border transition',
              muted
                ? 'border-red-500/40 bg-red-500/10 text-red-300'
                : 'border-zinc-800 bg-zinc-900 text-zinc-200 hover:border-zinc-700',
            ].join(' ')}
          >
            {muted ? (
              <VolumeX className="h-5 w-5" />
            ) : (
              <Volume2 className="h-5 w-5" />
            )}
          </button>
        </div>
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
              Metrônomo
            </h1>
            <p className="text-xs text-zinc-400">
              {tempoMarking} • {currentSignatureLabel}
            </p>
          </div>

          <ThemeToggleButton />
        </div>
      </header>

      {mainContent}

      <BottomNav />
    </div>
  );
}
