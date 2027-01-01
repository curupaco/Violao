import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  Flame,
  History,
  Minus,
  Play,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  WifiOff,
  X,
} from 'lucide-react';
import { BottomNav } from '../components/BottomNav';
import { ExercisePlayer } from '../components/ExercisePlayer';
import { KidsMissionPanel } from '../components/KidsMissionPanel';
import { ThemeToggleButton } from '../components/ThemeToggleButton';
import { useTheme } from '../hooks/useTheme';
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  DEFAULT_GUIDED_BLOCKS,
  DURATION_PRESETS,
  EXERCISES,
  getExerciseById,
} from '../lib/exercisesCatalog';
import {
  getCachedKidsProgress,
  loadKidsProgress,
  resolveExerciseKidsFlags,
  saveExerciseKidsOverride,
} from '../services/kidsService';
import {
  computePracticeStats,
  getCachedExerciseProgress,
  getCachedPracticeSessions,
  loadPracticeData,
} from '../services/practiceService';
import { getCachedSongs, listSongs } from '../services/songsService';
import type {
  ExerciseCategory,
  ExerciseDefinition,
  ExerciseProgressRecord,
  GuidedBlockConfig,
  PracticeSessionRecord,
} from '../types/exercise';
import type { Song } from '../types/song';

interface ExercisesPageProps {
  userId: string;
}

export function ExercisesPage({ userId }: ExercisesPageProps) {
  const { isKidsMode } = useTheme();
  const [activeTab, setActiveTab] = useState<'guided' | 'library'>('guided');
  const [categoryFilter, setCategoryFilter] = useState<ExerciseCategory | 'all'>(
    'all',
  );
  const [manageKidsMode, setManageKidsMode] = useState(false);

  const [sessions, setSessions] = useState<PracticeSessionRecord[]>(() =>
    getCachedPracticeSessions(userId),
  );
  const [progressMap, setProgressMap] = useState<
    Record<string, ExerciseProgressRecord>
  >(() => getCachedExerciseProgress(userId));
  const [kidsProgress, setKidsProgress] = useState(() =>
    getCachedKidsProgress(userId),
  );
  const [fromCache, setFromCache] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const [repertoireSongs, setRepertoireSongs] = useState<Song[]>(() =>
    getCachedSongs(userId),
  );

  const [guidedBlocks, setGuidedBlocks] = useState<GuidedBlockConfig[]>(
    DEFAULT_GUIDED_BLOCKS,
  );
  const [editingBlockIndex, setEditingBlockIndex] = useState<number | null>(
    null,
  );

  // Player ativo (null = lista)
  const [activePlayer, setActivePlayer] = useState<{
    mode: 'guided' | 'free';
    blocks: GuidedBlockConfig[];
  } | null>(null);

  const refreshAll = useCallback(async () => {
    const [practiceRes, songsRes, kidsRes] = await Promise.all([
      loadPracticeData(userId),
      listSongs(userId),
      loadKidsProgress(userId),
    ]);
    setSessions(practiceRes.sessions);
    setProgressMap(practiceRes.progressMap);
    setFromCache(practiceRes.fromCache);
    setRepertoireSongs(songsRes.songs);
    setKidsProgress(kidsRes.progress);
  }, [userId]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const stats = useMemo(() => computePracticeStats(sessions), [sessions]);

  const totalGuidedMinutes = useMemo(
    () => guidedBlocks.reduce((acc, b) => acc + b.minutes, 0),
    [guidedBlocks],
  );

  const filteredExercises = useMemo(() => {
    if (categoryFilter === 'all') return EXERCISES;
    return EXERCISES.filter((ex) => ex.category === categoryFilter);
  }, [categoryFilter]);

  const applyDurationPreset = (mins: [number, number, number, number]) => {
    setGuidedBlocks((prev) =>
      prev.map((block, idx) => ({
        ...block,
        minutes: mins[idx] ?? block.minutes,
      })),
    );
  };

  const adjustBlockMinutes = (idx: number, delta: number) => {
    setGuidedBlocks((prev) =>
      prev.map((b, i) =>
        i === idx
          ? { ...b, minutes: Math.max(1, Math.min(15, b.minutes + delta)) }
          : b,
      ),
    );
  };

  const handleReplaceBlockExercise = (exerciseId: string) => {
    if (editingBlockIndex === null) return;
    setGuidedBlocks((prev) =>
      prev.map((b, i) =>
        i === editingBlockIndex ? { ...b, exerciseId } : b,
      ),
    );
    setEditingBlockIndex(null);
  };

  const startGuidedSession = () => {
    setActivePlayer({
      mode: 'guided',
      blocks: guidedBlocks,
    });
  };

  const startFreeExercise = (ex: ExerciseDefinition) => {
    setActivePlayer({
      mode: 'free',
      blocks: [
        {
          blockId: ex.id,
          label: CATEGORY_LABELS[ex.category],
          exerciseId: ex.id,
          minutes: ex.defaultMinutes,
        },
      ],
    });
  };

  const editingBlock =
    editingBlockIndex !== null ? guidedBlocks[editingBlockIndex] : null;
  const swapOptionsForBlock = useMemo(() => {
    if (editingBlockIndex === null) return EXERCISES;
    if (editingBlockIndex === 0) {
      return EXERCISES.filter((e) => e.category === 'warmup');
    }
    if (editingBlockIndex === 1) {
      return EXERCISES.filter((e) => e.category === 'right_hand');
    }
    if (editingBlockIndex === 2) {
      return EXERCISES.filter((e) => e.category === 'chords');
    }
    return EXERCISES.filter(
      (e) => e.category === 'rhythm' || e.category === 'scales',
    );
  }, [editingBlockIndex]);

  if (activePlayer) {
    return (
      <ExercisePlayer
        userId={userId}
        mode={activePlayer.mode}
        initialBlocks={activePlayer.blocks}
        progressMap={progressMap}
        repertoireSongs={repertoireSongs}
        onClose={() => {
          setActivePlayer(null);
          setKidsProgress(getCachedKidsProgress(userId));
          void refreshAll();
        }}
        onSessionSaved={(updatedMap) => {
          setProgressMap(updatedMap);
          setSessions(getCachedPracticeSessions(userId));
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 pb-28 pt-safe">
      <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-zinc-950/95 px-4 pt-3.5 pb-3 backdrop-blur-md">
        <div className="mx-auto max-w-2xl space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-bold tracking-tight text-zinc-100">
                {isKidsMode ? 'Missões' : 'Exercícios'}
              </h1>
              <p className="text-xs text-zinc-400">
                {isKidsMode
                  ? 'Missão do Dia e treinos com o Flyn'
                  : 'Rotina diária e técnica progressiva'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {fromCache && (
                <span
                  title="Dados em cache local (offline)"
                  className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300"
                >
                  <WifiOff className="h-3 w-3" />
                  Local
                </span>
              )}
              <ThemeToggleButton />
            </div>
          </div>

          {/* Resumo de progresso (modo adulto) */}
          {!isKidsMode && (
            <>
              <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/60 px-3 py-2">
              <div className="flex items-center gap-1 text-[11px] text-zinc-400">
                <Flame className="h-3.5 w-3.5 text-amber-400" />
                Sequência
              </div>
              <p className="mt-0.5 font-mono text-base font-bold text-zinc-100">
                {stats.streakDays} {stats.streakDays === 1 ? 'dia' : 'dias'}
              </p>
            </div>

            <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/60 px-3 py-2">
              <div className="flex items-center gap-1 text-[11px] text-zinc-400">
                <Clock className="h-3.5 w-3.5 text-emerald-400" />
                Semana
              </div>
              <p className="mt-0.5 font-mono text-base font-bold text-zinc-100">
                {stats.weeklyMinutes} min
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowHistory((h) => !h)}
              className="rounded-xl border border-zinc-800/80 bg-zinc-900/60 px-3 py-2 text-left transition hover:border-zinc-700"
            >
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span className="inline-flex items-center gap-1">
                  <History className="h-3.5 w-3.5 text-sky-400" />
                  Treinos
                </span>
                {showHistory ? (
                  <ChevronUp className="h-3 w-3" />
                ) : (
                  <ChevronDown className="h-3 w-3" />
                )}
              </div>
              <p className="mt-0.5 font-mono text-base font-bold text-zinc-100">
                {stats.totalSessions}
              </p>
            </button>
          </div>

          {/* Abas principais */}
          <div className="grid grid-cols-2 rounded-xl border border-zinc-800 bg-zinc-900 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('guided')}
              className={[
                'rounded-lg py-1.5 text-xs font-semibold transition',
                activeTab === 'guided'
                  ? 'bg-amber-500 text-zinc-950'
                  : 'text-zinc-400 hover:text-zinc-200',
              ].join(' ')}
            >
              Sessão Guiada ({totalGuidedMinutes} min)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('library')}
              className={[
                'rounded-lg py-1.5 text-xs font-semibold transition',
                activeTab === 'library'
                  ? 'bg-amber-500 text-zinc-950'
                  : 'text-zinc-400 hover:text-zinc-200',
              ].join(' ')}
            >
                  Biblioteca Livre ({EXERCISES.length})
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 py-4">
        {isKidsMode ? (
          <KidsMissionPanel
            userId={userId}
            kidsProgress={kidsProgress}
            exerciseProgressMap={progressMap}
            repertoireSongs={repertoireSongs}
            onProgressUpdated={setKidsProgress}
            onStartExercise={startFreeExercise}
          />
        ) : (
          <>
        {/* Histórico recente expansível */}
        {showHistory && (
          <section className="space-y-2 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Últimas sessões
              </h2>
              <span className="text-[11px] text-zinc-500">
                {stats.recentSessions.length} registros
              </span>
            </div>
            {stats.recentSessions.length === 0 ? (
              <p className="py-2 text-xs text-zinc-500">
                Nenhum treino registrado ainda. Conclua seu primeiro bloco!
              </p>
            ) : (
              <ul className="space-y-1.5">
                {stats.recentSessions.map((s) => {
                  const dateLabel = new Date(s.practiced_at).toLocaleDateString(
                    'pt-BR',
                    { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' },
                  );
                  const mins = Math.max(1, Math.round(s.duration_seconds / 60));
                  return (
                    <li
                      key={s.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800/70 bg-zinc-950/70 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-zinc-200">
                          {s.mode === 'guided'
                            ? 'Sessão Guiada'
                            : s.exercises[0]?.title ?? 'Treino Livre'}
                        </p>
                        <p className="flex items-center gap-1 text-[11px] text-zinc-500">
                          <Calendar className="h-3 w-3" />
                          {dateLabel}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-md bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-300">
                        {mins} min
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}

        {/* ==================== ABA SESSÃO GUIADA ==================== */}
        {activeTab === 'guided' && (
          <div className="space-y-4">
            {/* Atalhos de duração total */}
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-zinc-800/80 bg-zinc-900/40 px-3.5 py-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                <SlidersHorizontal className="h-3.5 w-3.5 text-amber-400" />
                Duração:
              </span>
              <div className="flex gap-1.5">
                {DURATION_PRESETS.map((preset) => {
                  const active = totalGuidedMinutes === preset.totalMinutes;
                  return (
                    <button
                      key={preset.totalMinutes}
                      type="button"
                      onClick={() => applyDurationPreset(preset.blockMinutes)}
                      className={[
                        'rounded-lg border px-2.5 py-1 text-xs font-medium transition',
                        active
                          ? 'border-amber-500/60 bg-amber-500 text-zinc-950'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700',
                      ].join(' ')}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Os 4 blocos da rotina */}
            <div className="space-y-2.5">
              {guidedBlocks.map((block, idx) => {
                const ex = getExerciseById(block.exerciseId);
                if (!ex) return null;
                const prog = progressMap[ex.id];

                return (
                  <div
                    key={block.blockId}
                    className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                          {block.label}
                        </span>
                        <h2 className="truncate text-sm font-bold text-zinc-100">
                          {ex.title}
                        </h2>
                        <p className="truncate text-xs text-zinc-400">
                          {ex.subtitle}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setEditingBlockIndex(idx)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:border-amber-500/40 hover:text-amber-300"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Trocar
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-zinc-800/60 pt-2">
                      <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                        <span className="rounded bg-zinc-950 px-2 py-0.5 font-mono text-amber-300">
                          {prog?.last_bpm ?? ex.defaultBpm} BPM
                        </span>
                        {prog?.best_bpm && (
                          <span>Recorde: {prog.best_bpm} BPM</span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 p-0.5">
                        <button
                          type="button"
                          onClick={() => adjustBlockMinutes(idx, -1)}
                          disabled={block.minutes <= 1}
                          aria-label="Diminuir tempo do bloco"
                          className="flex h-6 w-6 items-center justify-center rounded text-zinc-300 hover:bg-zinc-800 disabled:opacity-35"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-[3.2rem] text-center font-mono text-xs font-semibold text-zinc-200">
                          {block.minutes} min
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustBlockMinutes(idx, 1)}
                          disabled={block.minutes >= 15}
                          aria-label="Aumentar tempo do bloco"
                          className="flex h-6 w-6 items-center justify-center rounded text-zinc-300 hover:bg-zinc-800 disabled:opacity-35"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={startGuidedSession}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 py-3.5 text-sm font-bold text-zinc-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 active:scale-[0.99]"
            >
              <Play className="h-4 w-4 fill-current" />
              Iniciar Sessão Guiada ({totalGuidedMinutes} min)
            </button>
          </div>
        )}

        {/* ==================== ABA BIBLIOTECA LIVRE ==================== */}
        {activeTab === 'library' && (
          <div className="space-y-4">
            {/* Filtros de categoria + botão para configurar Modo Kids */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setCategoryFilter('all')}
                  className={[
                    'shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition',
                    categoryFilter === 'all'
                      ? 'border-amber-500/60 bg-amber-500 text-zinc-950'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700',
                  ].join(' ')}
                >
                  Todos ({EXERCISES.length})
                </button>
                {CATEGORY_ORDER.map((cat) => {
                  const active = categoryFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={[
                        'shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition',
                        active
                          ? 'border-amber-500/60 bg-amber-500 text-zinc-950'
                          : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700',
                      ].join(' ')}
                    >
                      {CATEGORY_LABELS[cat]}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setManageKidsMode((v) => !v)}
                className={[
                  'shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition',
                  manageKidsMode
                    ? 'border-amber-500 bg-amber-500/15 text-amber-300'
                    : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200',
                ].join(' ')}
              >
                Config. Kids
              </button>
            </div>

            {/* Lista de exercícios */}
            <div className="space-y-2.5">
              {filteredExercises.map((ex) => {
                const prog = progressMap[ex.id];
                const flags = resolveExerciseKidsFlags(
                  ex,
                  kidsProgress.exercise_overrides,
                );

                return (
                  <div
                    key={ex.id}
                    className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-3.5 transition hover:border-amber-500/40 hover:bg-zinc-900"
                  >
                    <button
                      type="button"
                      onClick={() => startFreeExercise(ex)}
                      className="block w-full text-left"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-300">
                              {CATEGORY_LABELS[ex.category]}
                            </span>
                            <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                              Nível {ex.level}
                            </span>
                            {flags.oneString && (
                              <span className="rounded bg-[#087F9C] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                                1 Corda
                              </span>
                            )}
                          </div>
                          <h3 className="mt-1.5 text-sm font-bold text-zinc-100">
                            {ex.title}
                          </h3>
                          <p className="mt-0.5 text-xs text-zinc-400">
                            {ex.subtitle}
                          </p>
                        </div>

                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
                          <Play className="h-4 w-4 fill-current" />
                        </div>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
                        <span className="inline-flex items-center gap-1 font-mono text-zinc-300">
                          <Dumbbell className="h-3 w-3 text-amber-400" />
                          {prog?.last_bpm ?? ex.defaultBpm} BPM
                        </span>
                        <span>•</span>
                        <span>{ex.defaultMinutes} min</span>
                        {prog && (
                          <>
                            <span>•</span>
                            <span className="text-emerald-400">
                              {prog.practice_count}x praticado (máx {prog.best_bpm} BPM)
                            </span>
                          </>
                        )}
                      </div>
                    </button>

                    {manageKidsMode && (
                      <div className="mt-3 flex flex-wrap gap-4 border-t border-zinc-800/70 pt-2.5">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-zinc-200">
                          <input
                            type="checkbox"
                            checked={flags.isKids}
                            onChange={(e) => {
                              void saveExerciseKidsOverride(userId, ex.id, {
                                is_kids: e.target.checked,
                              }).then(setKidsProgress);
                            }}
                            className="h-3.5 w-3.5 rounded border-zinc-700 accent-amber-500"
                          />
                          Mostrar no Modo Kids
                        </label>
                        <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-zinc-200">
                          <input
                            type="checkbox"
                            checked={flags.oneString}
                            onChange={(e) => {
                              void saveExerciseKidsOverride(userId, ex.id, {
                                one_string: e.target.checked,
                              }).then(setKidsProgress);
                            }}
                            className="h-3.5 w-3.5 rounded border-zinc-700 accent-amber-500"
                          />
                          Exercício de 1 corda
                        </label>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
          </>
        )}
      </main>

      {/* Modal para trocar o exercício de um bloco da Sessão Guiada */}
      {editingBlock && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setEditingBlockIndex(null)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-4 backdrop-blur-sm sm:items-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[80vh] w-full max-w-md overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-950 p-4 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                  {editingBlock.label}
                </p>
                <h2 className="text-sm font-bold text-zinc-100">
                  Escolher exercício do bloco
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingBlockIndex(null)}
                aria-label="Fechar"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              {swapOptionsForBlock.map((opt) => {
                const selected = opt.id === editingBlock.exerciseId;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleReplaceBlockExercise(opt.id)}
                    className={[
                      'block w-full rounded-xl border p-3 text-left transition',
                      selected
                        ? 'border-amber-500/60 bg-amber-500/10'
                        : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-700',
                    ].join(' ')}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-zinc-100">
                        {opt.title}
                      </span>
                      <span className="shrink-0 rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300">
                        Nível {opt.level}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {opt.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <BottomNav />
    </div>
  );
}
