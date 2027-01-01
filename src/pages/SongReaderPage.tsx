import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  CheckCircle2,
  Edit3,
  Loader2,
  Minus,
  Pause,
  Play,
  Plus,
  Smartphone,
  WifiOff,
} from 'lucide-react';
import { ChordSheetRenderer } from '../components/ChordSheetRenderer';
import { FLYN_SPEECHES, FlynMascot } from '../components/FlynMascot';
import { SongChordsBar } from '../components/SongChordsBar';
import { ThemeToggleButton } from '../components/ThemeToggleButton';
import { useAutoScroll } from '../hooks/useAutoScroll';
import {
  getStoredDefaultFontSize,
  MAX_FONT_SIZE,
  MIN_FONT_SIZE,
  useChordsBarPreferences,
} from '../hooks/usePreferences';
import { useTheme } from '../hooks/useTheme';
import { useWakeLock } from '../hooks/useWakeLock';
import {
  extractUniqueChords,
  parseChordPro,
  transposeKey,
} from '../lib/chordpro';
import { playKidsVictoryArpeggio } from '../lib/metronome';
import { markDailyMissionStep } from '../services/kidsService';
import {
  getCachedSongById,
  getSong,
  updateSong,
} from '../services/songsService';
import type { Song } from '../types/song';

interface SongReaderPageProps {
  userId: string;
}

export function SongReaderPage({ userId }: SongReaderPageProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isKidsMode } = useTheme();

  const [song, setSong] = useState<Song | null>(() =>
    id ? getCachedSongById(userId, id) : null,
  );
  const [loading, setLoading] = useState(!song);
  const [fromCache, setFromCache] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [transposeSteps, setTransposeSteps] = useState<number>(
    song?.transpose_steps ?? 0,
  );
  const [fontSize, setFontSize] = useState<number>(() => {
    const base = getStoredDefaultFontSize();
    return isKidsMode ? Math.min(MAX_FONT_SIZE, base + 4) : base;
  });
  const [kidsCelebration, setKidsCelebration] = useState<{
    speech: string;
    mood: 'happy' | 'thumbsup';
  } | null>(null);
  const [savingTranspose, setSavingTranspose] = useState(false);
  const [selectedChord, setSelectedChord] = useState<string | null>(null);
  const chordsBar = useChordsBarPreferences();
  const bottomBarRef = useRef<HTMLDivElement | null>(null);
  const [bottomPadding, setBottomPadding] = useState<number>(140);

  // Mantém a tela acesa automaticamente durante a leitura
  const wakeLock = useWakeLock(true);

  const transposeTimerRef = useRef<number | null>(null);
  const scrollSpeedTimerRef = useRef<number | null>(null);

  const persistPatch = useCallback(
    async (patch: { transpose_steps?: number; scroll_speed?: number }) => {
      if (!id) return;
      try {
        await updateSong(userId, id, patch);
      } catch {
        // Alteração já foi salva no cache local; ignora falha silenciosa offline
      }
    },
    [id, userId],
  );

  const handleSpeedChange = useCallback(
    (nextSpeed: number) => {
      if (scrollSpeedTimerRef.current) {
        window.clearTimeout(scrollSpeedTimerRef.current);
      }
      scrollSpeedTimerRef.current = window.setTimeout(() => {
        void persistPatch({ scroll_speed: nextSpeed });
      }, 600);
    },
    [persistPatch],
  );

  const autoScroll = useAutoScroll({
    initialSpeed: song?.scroll_speed ?? 2,
    onSpeedChange: handleSpeedChange,
  });

  useEffect(() => {
    setKidsCelebration(null);
    if (!id) return;
    let active = true;

    const load = async () => {
      const result = await getSong(userId, id);
      if (!active) return;
      if (result.song) {
        setSong(result.song);
        setTransposeSteps(result.song.transpose_steps ?? 0);
      }
      setFromCache(result.fromCache);
      setError(result.error);
      setLoading(false);
    };

    void load();

    return () => {
      active = false;
      if (transposeTimerRef.current) {
        window.clearTimeout(transposeTimerRef.current);
      }
      if (scrollSpeedTimerRef.current) {
        window.clearTimeout(scrollSpeedTimerRef.current);
      }
    };
  }, [id, userId]);

  const updateTranspose = (nextSteps: number) => {
    // Mantém entre -11 e +11 semitons
    const normalized =
      nextSteps > 11 ? nextSteps - 12 : nextSteps < -11 ? nextSteps + 12 : nextSteps;
    setTransposeSteps(normalized);
    setSavingTranspose(true);

    if (transposeTimerRef.current) {
      window.clearTimeout(transposeTimerRef.current);
    }
    transposeTimerRef.current = window.setTimeout(() => {
      void persistPatch({ transpose_steps: normalized }).finally(() => {
        setSavingTranspose(false);
      });
    }, 450);
  };

  const adjustFontSize = (delta: number) => {
    setFontSize((prev) =>
      Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, prev + delta)),
    );
  };

  const songContent = song?.content ?? '';
  const parsedLines = useMemo(
    () => parseChordPro(songContent, transposeSteps),
    [songContent, transposeSteps],
  );
  const songChords = useMemo(
    () => extractUniqueChords(parsedLines),
    [parsedLines],
  );

  useEffect(() => {
    const el = bottomBarRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const update = () => {
      setBottomPadding(el.offsetHeight + 24);
    };
    update();

    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [chordsBar.dockPosition, chordsBar.viewMode, songChords.length]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-400">
        <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
      </div>
    );
  }

  if (!song) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-zinc-950 px-6 text-center">
        <p className="text-sm text-zinc-400">
          {error ?? 'Cifra não encontrada.'}
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="rounded-xl bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-100"
        >
          Voltar ao Repertório
        </button>
      </div>
    );
  }

  const currentKey = transposeKey(song.original_key, transposeSteps);

  return (
    <div
      className="min-h-screen bg-zinc-950 pt-safe"
      style={{ paddingBottom: `${bottomPadding}px` }}
    >
      {/* Header compacto */}
      <header className="sticky top-0 z-20 border-b border-zinc-800/90 bg-zinc-950/95 px-3 py-2.5 backdrop-blur-md">
        <div className="mx-auto max-w-3xl space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('/')}
                aria-label="Voltar"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-200 transition hover:bg-zinc-800"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-sm font-bold text-zinc-100">
                  {song.title}
                </h1>
                <p className="truncate text-xs text-zinc-400">{song.artist}</p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {wakeLock.isActive && (
                <span
                  title="Tela mantida acesa"
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-emerald-400"
                >
                  <Smartphone className="h-4 w-4" />
                </span>
              )}
              {fromCache && (
                <span
                  title="Modo offline (cache local)"
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-zinc-400"
                >
                  <WifiOff className="h-3.5 w-3.5" />
                </span>
              )}
              <ThemeToggleButton />
              <Link
                to={`/songs/${song.id}/edit`}
                aria-label="Editar cifra"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-200 transition hover:border-amber-500/40 hover:text-amber-300"
              >
                <Edit3 className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Barra compacta de metadados musicais */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            {song.one_string && (
              <span className="rounded-md bg-[#087F9C] px-2 py-0.5 font-semibold text-white">
                1 Corda
              </span>
            )}
            {currentKey && (
              <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 font-mono font-semibold text-amber-300">
                Tom: {currentKey}
                {transposeSteps !== 0 && (
                  <span className="text-[10px] opacity-80">
                    ({transposeSteps > 0 ? `+${transposeSteps}` : transposeSteps})
                  </span>
                )}
              </span>
            )}
            {song.capo > 0 && (
              <span className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-zinc-200">
                Capo {song.capo}ª casa
              </span>
            )}
            {song.bpm && (
              <span className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-zinc-300">
                {isKidsMode ? `Velocidade ${song.bpm}` : `${song.bpm} BPM`}
              </span>
            )}
            {song.strumming_pattern && (
              <span className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-mono tracking-wider text-amber-200">
                {song.strumming_pattern}
              </span>
            )}
          </div>

          {chordsBar.dockPosition === 'top' && songChords.length > 0 && (
            <div className="border-t border-zinc-800/70 pt-2">
              <SongChordsBar
                chords={songChords}
                viewMode={chordsBar.viewMode}
                dockPosition={chordsBar.dockPosition}
                onChangeViewMode={chordsBar.setViewMode}
                onToggleDockPosition={chordsBar.toggleDockPosition}
                selectedChord={selectedChord}
                onSelectChord={setSelectedChord}
              />
            </div>
          )}
        </div>
      </header>

      {/* Corpo da cifra */}
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-5">
        <ChordSheetRenderer
          content={song.content}
          transposeSteps={transposeSteps}
          fontSize={fontSize}
          onChordClick={setSelectedChord}
        />

        {isKidsMode && (
          <div className="space-y-3 pt-2">
            {kidsCelebration ? (
              <FlynMascot
                mood={kidsCelebration.mood}
                size="sm"
                speech={kidsCelebration.speech}
              />
            ) : (
              <button
                type="button"
                onClick={async () => {
                  const res = await markDailyMissionStep(userId, 'song');
                  if (res.missionJustCompleted) {
                    playKidsVictoryArpeggio();
                    void confetti({
                      particleCount: 75,
                      spread: 70,
                      origin: { y: 0.7 },
                      colors: ['#F47B20', '#087F9C', '#22C55E', '#A855F7', '#FACC15'],
                    });
                    setKidsCelebration({
                      mood:
                        res.newlyUnlockedStickers.length > 0
                          ? 'thumbsup'
                          : 'happy',
                      speech:
                        res.newlyUnlockedStickers.length > 0
                          ? FLYN_SPEECHES.stickerUnlocked
                          : FLYN_SPEECHES.missionComplete,
                    });
                  } else {
                    setKidsCelebration({
                      mood: 'thumbsup',
                      speech: 'Boa! Música marcada na sua Missão do Dia!',
                    });
                  }
                }}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 py-3.5 text-sm font-bold text-zinc-950 shadow-lg transition hover:bg-amber-400"
              >
                <CheckCircle2 className="h-5 w-5" />
                Terminei de tocar!
              </button>
            )}
          </div>
        )}
      </main>

      {/* Barra inferior fixa (operação com uma mão) */}
      <div
        ref={bottomBarRef}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-800 bg-zinc-950/95 px-3 py-2.5 backdrop-blur-md pb-safe"
      >
        <div className="mx-auto max-w-3xl">
          {chordsBar.dockPosition === 'bottom' && songChords.length > 0 && (
            <div className="mb-2 border-b border-zinc-800/70 pb-2">
              <SongChordsBar
                chords={songChords}
                viewMode={chordsBar.viewMode}
                dockPosition={chordsBar.dockPosition}
                onChangeViewMode={chordsBar.setViewMode}
                onToggleDockPosition={chordsBar.toggleDockPosition}
                selectedChord={selectedChord}
                onSelectChord={setSelectedChord}
              />
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
          {/* Auto-scroll */}
          <div className="flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900/90 p-1">
            <button
              type="button"
              onClick={autoScroll.toggle}
              aria-label={
                autoScroll.isPlaying
                  ? 'Pausar rolagem automática'
                  : 'Iniciar rolagem automática'
              }
              className={[
                'flex h-9 w-9 items-center justify-center rounded-lg transition active:scale-95',
                autoScroll.isPlaying
                  ? 'bg-amber-500 text-zinc-950'
                  : 'bg-zinc-800 text-zinc-100 hover:bg-zinc-700',
              ].join(' ')}
            >
              {autoScroll.isPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="h-4 w-4 fill-current" />
              )}
            </button>
            <button
              type="button"
              onClick={autoScroll.decreaseSpeed}
              disabled={autoScroll.speed <= 0}
              aria-label="Diminuir velocidade da rolagem"
              className="flex h-9 w-7 items-center justify-center rounded-lg text-zinc-300 hover:bg-zinc-800 disabled:opacity-35"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[1.5rem] text-center font-mono text-xs font-semibold text-zinc-200">
              {autoScroll.speed}
            </span>
            <button
              type="button"
              onClick={autoScroll.increaseSpeed}
              disabled={autoScroll.speed >= 10}
              aria-label="Aumentar velocidade da rolagem"
              className="flex h-9 w-7 items-center justify-center rounded-lg text-zinc-300 hover:bg-zinc-800 disabled:opacity-35"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Transposição de tom */}
          <div className="flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900/90 p-1">
            <button
              type="button"
              onClick={() => updateTranspose(transposeSteps - 1)}
              aria-label="Baixar meio tom"
              className="flex h-9 w-8 items-center justify-center rounded-lg text-zinc-200 hover:bg-zinc-800 active:scale-95"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => updateTranspose(0)}
              title="Toque para voltar ao tom original"
              className="min-w-[2.6rem] rounded-lg px-1 py-1 text-center font-mono text-xs font-bold text-amber-400 hover:bg-zinc-800"
            >
              {transposeSteps > 0 ? `+${transposeSteps}` : transposeSteps}
              {savingTranspose && (
                <span className="ml-0.5 inline-block h-1.5 w-1.5 rounded-full bg-amber-400 align-middle" />
              )}
            </button>
            <button
              type="button"
              onClick={() => updateTranspose(transposeSteps + 1)}
              aria-label="Subir meio tom"
              className="flex h-9 w-8 items-center justify-center rounded-lg text-zinc-200 hover:bg-zinc-800 active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Tamanho da fonte */}
          <div className="flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900/90 p-1">
            <button
              type="button"
              onClick={() => adjustFontSize(-1)}
              disabled={fontSize <= MIN_FONT_SIZE}
              aria-label="Diminuir fonte"
              className="flex h-9 px-2 items-center justify-center rounded-lg text-xs font-semibold text-zinc-200 hover:bg-zinc-800 disabled:opacity-35"
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => adjustFontSize(1)}
              disabled={fontSize >= MAX_FONT_SIZE}
              aria-label="Aumentar fonte"
              className="flex h-9 px-2 items-center justify-center rounded-lg text-xs font-semibold text-zinc-200 hover:bg-zinc-800 disabled:opacity-35"
            >
              A+
            </button>
          </div>
          </div>
        </div>
      </div>
    </div>
  );
}
