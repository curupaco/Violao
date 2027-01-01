import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Clock,
  Lightbulb,
  Minus,
  Pause,
  Play,
  Plus,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import { useWakeLock } from '../hooks/useWakeLock';
import { ThemeToggleButton } from './ThemeToggleButton';
import {
  CATEGORY_LABELS,
  getExerciseById,
  getFretboardStepsForExercise,
} from '../lib/exercisesCatalog';
import {
  MetronomeEngine,
  playKidsVictoryArpeggio,
  playTransitionChime,
  type MetronomeTickInfo,
} from '../lib/metronome';
import { markDailyMissionStep } from '../services/kidsService';
import {
  recordPracticeSession,
  updateExerciseBpm,
} from '../services/practiceService';
import type {
  ExerciseDefinition,
  ExerciseProgressRecord,
  GuidedBlockConfig,
  PracticeSessionExerciseItem,
} from '../types/exercise';
import type { Song } from '../types/song';
import { ChordChangeGuide } from './ChordChangeGuide';
import { FLYN_SPEECHES, FlynMascot } from './FlynMascot';
import { FretboardGuide } from './FretboardGuide';
import { PatternGuide } from './PatternGuide';

interface ExercisePlayerProps {
  userId: string;
  mode: 'guided' | 'free';
  initialBlocks: GuidedBlockConfig[];
  progressMap: Record<string, ExerciseProgressRecord>;
  repertoireSongs: Song[];
  onClose: () => void;
  onSessionSaved: (
    updatedProgressMap: Record<string, ExerciseProgressRecord>,
  ) => void;
}

function formatMMSS(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function ExercisePlayer({
  userId,
  mode,
  initialBlocks,
  progressMap,
  repertoireSongs,
  onClose,
  onSessionSaved,
}: ExercisePlayerProps) {
  const [blocks] = useState<GuidedBlockConfig[]>(initialBlocks);
  const { isKidsMode } = useTheme();
  const [blockIndex, setBlockIndex] = useState(0);
  const [kidsFinishFeedback, setKidsFinishFeedback] = useState<{
    mood: 'happy' | 'thumbsup';
    speech: string;
  } | null>(null);

  const currentBlock = blocks[blockIndex] ?? blocks[0];
  const exercise: ExerciseDefinition = useMemo(
    () =>
      getExerciseById(currentBlock.exerciseId) ??
      getExerciseById('warmup-1234')!,
    [currentBlock.exerciseId],
  );

  const getInitialBpm = useCallback(
    (ex: ExerciseDefinition) =>
      progressMap[ex.id]?.last_bpm ?? ex.defaultBpm,
    [progressMap],
  );

  const [bpm, setBpm] = useState<number>(() => getInitialBpm(exercise));
  const [muted, setMuted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(
    currentBlock.minutes * 60,
  );
  const [elapsedInBlock, setElapsedInBlock] = useState(0);

  // Estado da transição de 5s entre blocos
  const [transitionSeconds, setTransitionSeconds] = useState<number | null>(
    null,
  );
  const [transitionPaused, setTransitionPaused] = useState(false);

  // Estados específicos por tipo de guia
  const [startFret, setStartFret] = useState<number>(
    exercise.startFretOptions?.[0] ?? 1,
  );
  const [customChords, setCustomChords] = useState<string[]>(
    exercise.defaultChords ?? ['C', 'D7'],
  );
  const [barsPerChord, setBarsPerChord] = useState<1 | 2 | 4>(
    exercise.defaultBarsPerChord ?? 2,
  );

  // Pulso visual do metrônomo
  const [tickInfo, setTickInfo] = useState<MetronomeTickInfo>({
    stepIndex: 0,
    beatInBar: 0,
    subdivision: 0,
    barCount: 0,
  });

  // Resumo final
  const [completedItems, setCompletedItems] = useState<
    PracticeSessionExerciseItem[]
  >([]);
  const [isFinished, setIsFinished] = useState(false);
  const [bumpedIds, setBumpedIds] = useState<Record<string, boolean>>({});
  const [savingResult, setSavingResult] = useState(false);

  const tapTimesRef = useRef<number[]>([]);
  const metronomeRef = useRef<MetronomeEngine | null>(null);

  useWakeLock(isPlaying || transitionSeconds !== null);

  // Sincroniza estados quando muda de bloco
  useEffect(() => {
    setBpm(getInitialBpm(exercise));
    setSecondsLeft(currentBlock.minutes * 60);
    setElapsedInBlock(0);
    setStartFret(exercise.startFretOptions?.[0] ?? 1);
    setCustomChords(exercise.defaultChords ?? ['C', 'D7']);
    setBarsPerChord(exercise.defaultBarsPerChord ?? 2);
    setTickInfo({ stepIndex: 0, beatInBar: 0, subdivision: 0, barCount: 0 });
  }, [blockIndex, currentBlock.minutes, exercise, getInitialBpm]);

  // Motor do metrônomo
  useEffect(() => {
    const engine = new MetronomeEngine({
      bpm,
      beatsPerBar: exercise.beatsPerBar,
      subdivisionsPerBeat: exercise.subdivisionsPerBeat,
      muted,
      onTick: (info) => setTickInfo(info),
    });
    metronomeRef.current = engine;
    return () => {
      engine.dispose();
      metronomeRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    metronomeRef.current?.updateConfig({
      bpm,
      beatsPerBar: exercise.beatsPerBar,
      subdivisionsPerBeat: exercise.subdivisionsPerBeat,
      muted,
    });
  }, [bpm, exercise.beatsPerBar, exercise.subdivisionsPerBeat, muted]);

  useEffect(() => {
    if (isPlaying) {
      metronomeRef.current?.start();
    } else {
      metronomeRef.current?.stop();
    }
  }, [isPlaying]);

  const finishSession = useCallback(
    async (items: PracticeSessionExerciseItem[]) => {
      setIsPlaying(false);
      setTransitionSeconds(null);
      setCompletedItems(items);
      setIsFinished(true);

      const totalSeconds = items.reduce((acc, it) => acc + it.seconds, 0);
      if (totalSeconds <= 0) return;

      setSavingResult(true);
      try {
        const res = await recordPracticeSession(userId, {
          mode,
          durationSeconds: totalSeconds,
          exercises: items,
        });
        onSessionSaved(res.progressMap);
        if (isKidsMode) {
          const missionRes = await markDailyMissionStep(userId, 'exercise');
          if (missionRes.missionJustCompleted) {
            playKidsVictoryArpeggio();
            void confetti({
              particleCount: 75,
              spread: 70,
              origin: { y: 0.65 },
              colors: ['#F47B20', '#087F9C', '#22C55E', '#A855F7', '#FACC15'],
            });
            if (missionRes.newlyUnlockedStickers.length > 0) {
              setKidsFinishFeedback({
                mood: 'thumbsup',
                speech: FLYN_SPEECHES.stickerUnlocked,
              });
            } else {
              setKidsFinishFeedback({
                mood: 'happy',
                speech: FLYN_SPEECHES.missionComplete,
              });
            }
          } else {
            setKidsFinishFeedback({
              mood: 'thumbsup',
              speech:
                'Treino salvo! Falta pouco para completar a Missão do Dia!',
            });
          }
        }
      } finally {
        setSavingResult(false);
      }
    },
    [isKidsMode, mode, onSessionSaved, userId],
  );

  const handleCompleteCurrentBlock = useCallback(() => {
    const item: PracticeSessionExerciseItem = {
      exercise_id: exercise.id,
      title: exercise.title,
      category: exercise.category,
      bpm,
      seconds: Math.max(15, elapsedInBlock || currentBlock.minutes * 60),
    };
    const nextItems = [...completedItems, item];

    if (blockIndex < blocks.length - 1) {
      setIsPlaying(false);
      playTransitionChime();
      setCompletedItems(nextItems);
      setTransitionSeconds(5);
      setTransitionPaused(false);
    } else {
      playTransitionChime();
      void finishSession(nextItems);
    }
  }, [
    blockIndex,
    blocks.length,
    bpm,
    completedItems,
    currentBlock.minutes,
    elapsedInBlock,
    exercise.category,
    exercise.id,
    exercise.title,
    finishSession,
  ]);

  // Cronômetro regressivo do bloco ativo
  useEffect(() => {
    if (!isPlaying || isFinished || transitionSeconds !== null) return;

    const timer = window.setInterval(() => {
      setElapsedInBlock((prev) => prev + 1);
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          handleCompleteCurrentBlock();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [handleCompleteCurrentBlock, isFinished, isPlaying, transitionSeconds]);

  // Contagem regressiva automática de 5s entre blocos
  useEffect(() => {
    if (transitionSeconds === null || transitionPaused) return;

    if (transitionSeconds <= 0) {
      setTransitionSeconds(null);
      setBlockIndex((prev) => prev + 1);
      setIsPlaying(true);
      return;
    }

    const tid = window.setTimeout(() => {
      setTransitionSeconds((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);

    return () => window.clearTimeout(tid);
  }, [transitionPaused, transitionSeconds]);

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
      setBpm(Math.max(exercise.minBpm, Math.min(exercise.maxBpm, nextBpm)));
    }
  };

  const handleBumpBpm = async (item: PracticeSessionExerciseItem) => {
    if (bumpedIds[item.exercise_id]) return;
    setBumpedIds((prev) => ({ ...prev, [item.exercise_id]: true }));
    const nextProgress = await updateExerciseBpm(
      userId,
      item.exercise_id,
      item.bpm + 5,
    );
    onSessionSaved(nextProgress);
  };

  const fretboardSteps = useMemo(
    () => getFretboardStepsForExercise(exercise, startFret),
    [exercise, startFret],
  );

  // Tela de conclusão do treino
  if (isFinished) {
    const totalMins = Math.max(
      1,
      Math.round(
        completedItems.reduce((acc, it) => acc + it.seconds, 0) / 60,
      ),
    );

    return (
      <div className="min-h-screen bg-zinc-950 px-4 py-8 pt-safe pb-safe">
        <div className="mx-auto max-w-xl space-y-5">
          <div className="flex justify-end">
            <ThemeToggleButton />
          </div>
          <div className="rounded-3xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center space-y-3">
            {isKidsMode ? (
              <FlynMascot
                mood={kidsFinishFeedback?.mood ?? 'thumbsup'}
                size="md"
                speech={
                  kidsFinishFeedback?.speech ??
                  'Treino concluído! Salvando suas estrelinhas...'
                }
              />
            ) : (
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400">
                <CheckCircle2 className="h-7 w-7" />
              </div>
            )}
            <h1 className="text-xl font-bold text-zinc-100">
              Treino concluído!
            </h1>
            <p className="mt-1 text-sm text-zinc-300">
              {totalMins} min praticados • {completedItems.length}{' '}
              {completedItems.length === 1 ? 'exercício' : 'exercícios'}
            </p>
            {savingResult && (
              <p className="mt-2 text-xs text-zinc-400">
                Sincronizando progresso...
              </p>
            )}
          </div>

          <div className="space-y-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              {isKidsMode
                ? 'Velocidade para o próximo treino'
                : 'Evolução de BPM para o próximo treino'}
            </h2>
            {completedItems.map((item) => {
              const bumped = Boolean(bumpedIds[item.exercise_id]);
              return (
                <div
                  key={item.exercise_id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-zinc-100">
                      {item.title}
                    </p>
                    <p className="text-xs text-zinc-400">
                      Praticado a{' '}
                      <span className="font-mono font-bold text-amber-300">
                        {isKidsMode
                          ? `Velocidade ${item.bpm}`
                          : `${item.bpm} BPM`}
                      </span>
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={bumped}
                    onClick={() => void handleBumpBpm(item)}
                    className={[
                      'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition',
                      bumped
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : 'border-amber-500/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25',
                    ].join(' ')}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {bumped
                      ? isKidsMode
                        ? `Próxima: ${item.bpm + 5}`
                        : `Próximo: ${item.bpm + 5} BPM`
                      : isKidsMode
                        ? 'Foi fácil! (+5)'
                        : 'Foi limpo (+5 BPM)'}
                  </button>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-2xl bg-amber-500 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-amber-400"
          >
            {isKidsMode ? 'Voltar para Missões' : 'Voltar para Exercícios'}
          </button>
        </div>
      </div>
    );
  }

  const nextBlock = blocks[blockIndex + 1];
  const nextExercise = nextBlock ? getExerciseById(nextBlock.exerciseId) : null;

  return (
    <div className="min-h-screen bg-zinc-950 pb-10 pt-safe">
      {/* Cabeçalho fixo do player */}
      <header className="sticky top-0 z-20 border-b border-zinc-800/90 bg-zinc-950/95 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto max-w-2xl space-y-2">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Sair
            </button>

            <div className="text-center">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                {mode === 'guided'
                  ? `Bloco ${blockIndex + 1} de ${blocks.length} • ${currentBlock.label}`
                  : CATEGORY_LABELS[exercise.category]}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 font-mono text-sm font-bold text-zinc-100">
                <Clock className="h-3.5 w-3.5 text-amber-400" />
                {formatMMSS(secondsLeft)}
              </div>
              <ThemeToggleButton />
            </div>
          </div>

          {mode === 'guided' && (
            <div className="grid grid-cols-4 gap-1.5">
              {blocks.map((b, idx) => (
                <div
                  key={b.blockId}
                  className={[
                    'h-1.5 rounded-full transition-colors',
                    idx < blockIndex
                      ? 'bg-emerald-500'
                      : idx === blockIndex
                        ? 'bg-amber-400'
                        : 'bg-zinc-800',
                  ].join(' ')}
                />
              ))}
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 py-5">
        {/* Título e instrução */}
        <div>
          <h1 className="text-xl font-bold text-zinc-100">{exercise.title}</h1>
          <p className="mt-0.5 text-xs text-zinc-400">{exercise.subtitle}</p>
          <p className="mt-2 text-xs leading-relaxed text-zinc-300">
            {exercise.instructions}
          </p>
        </div>

        {/* Tela de transição automática entre blocos (5s) */}
        {transitionSeconds !== null && nextBlock && (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 text-center space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              Próximo bloco em {transitionSeconds}s
            </p>
            <h2 className="text-lg font-bold text-zinc-100">
              {nextBlock.label}: {nextExercise?.title}
            </h2>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setTransitionPaused((p) => !p)}
                className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200"
              >
                {transitionPaused ? 'Retomar contagem' : 'Pausar espera'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTransitionSeconds(null);
                  setBlockIndex((prev) => prev + 1);
                  setIsPlaying(true);
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-amber-500 px-4 py-1.5 text-xs font-semibold text-zinc-950"
              >
                Iniciar agora
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Guia visual sincronizado */}
        {transitionSeconds === null && (
          <>
            {exercise.kind === 'fretboard' && (
              <FretboardGuide
                steps={fretboardSteps}
                activeStepIndex={tickInfo.stepIndex}
                startFretOptions={exercise.startFretOptions}
                selectedStartFret={startFret}
                onChangeStartFret={setStartFret}
              />
            )}

            {exercise.kind === 'pattern' && exercise.patternSteps && (
              <PatternGuide
                steps={exercise.patternSteps}
                activeStepIndex={tickInfo.stepIndex}
                isPlaying={isPlaying}
              />
            )}

            {exercise.kind === 'chord_change' && (
              <ChordChangeGuide
                presetChords={exercise.defaultChords ?? ['C', 'D7']}
                activeChords={customChords}
                onChangeChords={setCustomChords}
                barsPerChord={barsPerChord}
                onChangeBarsPerChord={setBarsPerChord}
                barCount={tickInfo.barCount}
                beatInBar={tickInfo.beatInBar}
                beatsPerBar={exercise.beatsPerBar}
                isPlaying={isPlaying}
                repertoireSongs={repertoireSongs}
                defaultSourceMode={
                  exercise.id === 'chords-repertoire' ? 'repertoire' : 'preset'
                }
              />
            )}
          </>
        )}

        {/* Painel do Metrônomo + Controles do Bloco */}
        <section className="space-y-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-4">
          {/* Indicador visual dos tempos do compasso */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {Array.from({ length: exercise.beatsPerBar }, (_, i) => {
                const active = isPlaying && tickInfo.beatInBar === i;
                return (
                  <span
                    key={i}
                    className={[
                      'h-3 w-3 rounded-full transition-all',
                      active && i === 0
                        ? 'scale-125 bg-amber-400 shadow-sm shadow-amber-400'
                        : active
                          ? 'scale-110 bg-zinc-100'
                          : 'bg-zinc-800',
                    ].join(' ')}
                  />
                );
              })}
              <span className="ml-1 text-[11px] text-zinc-400">
                {exercise.beatsPerBar}/4
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleTapTempo}
                className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:border-amber-500/40"
              >
                {isKidsMode ? 'Batida' : 'Tap Tempo'}
              </button>
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Ativar som' : 'Silenciar metrônomo'}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-950 text-zinc-300 hover:text-zinc-100"
              >
                {muted ? (
                  <VolumeX className="h-4 w-4 text-zinc-500" />
                ) : (
                  <Volume2 className="h-4 w-4 text-amber-400" />
                )}
              </button>
            </div>
          </div>

          {/* Controle de BPM */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setBpm((v) => Math.max(exercise.minBpm, v - 5))
                  }
                  className="rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-1 font-mono text-xs text-zinc-300 hover:bg-zinc-800"
                >
                  -5
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setBpm((v) => Math.max(exercise.minBpm, v - 1))
                  }
                  aria-label="Diminuir 1 BPM"
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-300 hover:bg-zinc-800"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="text-center">
                <span className="font-mono text-2xl font-extrabold text-amber-400">
                  {bpm}
                </span>
                <span className="ml-1 text-xs text-zinc-400">
                  {isKidsMode ? 'Velocidade' : 'BPM'}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setBpm((v) => Math.min(exercise.maxBpm, v + 1))
                  }
                  aria-label="Aumentar 1 BPM"
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-300 hover:bg-zinc-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setBpm((v) => Math.min(exercise.maxBpm, v + 5))
                  }
                  className="rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-1 font-mono text-xs text-zinc-300 hover:bg-zinc-800"
                >
                  +5
                </button>
              </div>
            </div>

            <input
              type="range"
              min={exercise.minBpm}
              max={exercise.maxBpm}
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              aria-label="Ajustar BPM"
              className="w-full accent-amber-500"
            />
          </div>

          {/* Botões principais: Play/Pause, +1 min, Concluir/Pular */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className={[
                'flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition active:scale-[0.99]',
                isPlaying
                  ? 'border border-zinc-700 bg-zinc-800 text-zinc-100 hover:bg-zinc-700'
                  : 'bg-amber-500 text-zinc-950 hover:bg-amber-400',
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
                  Iniciar
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setSecondsLeft((s) => s + 60)}
              className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-3 text-xs font-medium text-zinc-300 hover:border-zinc-700"
            >
              +1 min
            </button>

            <button
              type="button"
              onClick={handleCompleteCurrentBlock}
              className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-3 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
            >
              {blockIndex < blocks.length - 1 ? (
                <>
                  <span>Próximo</span>
                  <SkipForward className="h-3.5 w-3.5" />
                </>
              ) : (
                <span>Concluir</span>
              )}
            </button>
          </div>
        </section>

        {/* Dica / Atalho técnico da apostila */}
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/20 bg-amber-500/5 p-3.5 text-xs text-zinc-300">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <span className="font-semibold text-amber-300">Dica técnica: </span>
            {exercise.tip}
          </div>
        </div>
      </main>
    </div>
  );
}
