import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  Award,
  CheckCircle2,
  Dumbbell,
  Lock,
  Music,
  Play,
  Radio,
  Sparkles,
  Star,
} from 'lucide-react';
import { CATEGORY_LABELS, EXERCISES } from '../lib/exercisesCatalog';
import { playKidsVictoryArpeggio } from '../lib/metronome';
import {
  getTodayCompletedSteps,
  hasCompletedMissionToday,
  markDailyMissionStep,
  resolveExerciseKidsFlags,
} from '../services/kidsService';
import type {
  ExerciseDefinition,
  ExerciseProgressRecord,
} from '../types/exercise';
import {
  KIDS_STICKERS,
  type DailyMissionStepId,
  type FlynMood,
  type KidsProgressRecord,
} from '../types/kids';
import type { Song } from '../types/song';
import { FLYN_SPEECHES, FlynMascot } from './FlynMascot';

interface KidsMissionPanelProps {
  userId: string;
  kidsProgress: KidsProgressRecord;
  exerciseProgressMap: Record<string, ExerciseProgressRecord>;
  repertoireSongs: Song[];
  onProgressUpdated: (next: KidsProgressRecord) => void;
  onStartExercise: (ex: ExerciseDefinition) => void;
}

export function KidsMissionPanel({
  userId,
  kidsProgress,
  exerciseProgressMap,
  repertoireSongs,
  onProgressUpdated,
  onStartExercise,
}: KidsMissionPanelProps) {
  const [celebrationSpeech, setCelebrationSpeech] = useState<string | null>(
    null,
  );
  const [justUnlockedSticker, setJustUnlockedSticker] = useState(false);

  const completedSteps = useMemo(
    () => getTodayCompletedSteps(kidsProgress),
    [kidsProgress],
  );
  const missionDoneToday = hasCompletedMissionToday(kidsProgress);

  const kidsExercises = useMemo(
    () =>
      EXERCISES.filter(
        (ex) =>
          resolveExerciseKidsFlags(ex, kidsProgress.exercise_overrides).isKids,
      ).sort((a, b) => {
        const aOne = resolveExerciseKidsFlags(
          a,
          kidsProgress.exercise_overrides,
        ).oneString
          ? 1
          : 0;
        const bOne = resolveExerciseKidsFlags(
          b,
          kidsProgress.exercise_overrides,
        ).oneString
          ? 1
          : 0;
        return bOne - aOne;
      }),
    [kidsProgress.exercise_overrides],
  );

  const kidsSongs = useMemo(
    () => repertoireSongs.filter((s) => Boolean(s.is_kids)),
    [repertoireSongs],
  );

  const firstKidsExercise = kidsExercises[0] ?? EXERCISES[0];
  const firstKidsSong = kidsSongs[0];

  const flynMood: FlynMood = useMemo(() => {
    if (justUnlockedSticker) return 'thumbsup';
    if (missionDoneToday) return 'happy';
    if (completedSteps.length === 0) return 'sleepy';
    return 'idle';
  }, [completedSteps.length, justUnlockedSticker, missionDoneToday]);

  const flynSpeech = useMemo(() => {
    if (celebrationSpeech) return celebrationSpeech;
    if (missionDoneToday) return FLYN_SPEECHES.missionComplete;
    if (completedSteps.length === 0) return FLYN_SPEECHES.sleepy;
    return `Boa! Já fizemos ${completedSteps.length} de 3 passos hoje. Bora continuar?`;
  }, [celebrationSpeech, completedSteps.length, missionDoneToday]);

  const handleMarkStep = async (step: DailyMissionStepId) => {
    const res = await markDailyMissionStep(userId, step);
    onProgressUpdated(res.progress);

    if (res.missionJustCompleted) {
      playKidsVictoryArpeggio();
      void confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.65 },
        colors: ['#F47B20', '#087F9C', '#22C55E', '#A855F7', '#FACC15'],
      });
      if (res.newlyUnlockedStickers.length > 0) {
        setJustUnlockedSticker(true);
        setCelebrationSpeech(FLYN_SPEECHES.stickerUnlocked);
      } else {
        setCelebrationSpeech(FLYN_SPEECHES.missionComplete);
      }
    }
  };

  const weeklyGoal = kidsProgress.weekly_goal || 5;
  const weeklyDone = Math.min(weeklyGoal, kidsProgress.weekly_sessions);

  return (
    <div className="space-y-5">
      {/* 1. Missão do Dia com o Flyn */}
      <section className="rounded-3xl border-2 border-amber-500/40 bg-zinc-900 p-4 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-400" />
            <h2 className="text-base font-extrabold text-zinc-100">
              Missão do Dia com o Flyn
            </h2>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-3 py-1 font-mono text-xs font-bold text-white">
            <Star className="h-3.5 w-3.5 fill-current" />
            {kidsProgress.stars_total} estrelas
          </span>
        </div>

        <FlynMascot mood={flynMood} size="md" speech={flynSpeech} />

        {/* Trilha de 3 passos */}
        <div className="space-y-2.5">
          {/* Passo 1: Acordar o Violão */}
          <div
            className={[
              'flex items-center justify-between gap-2 rounded-2xl border p-3 transition',
              completedSteps.includes('tune')
                ? 'border-emerald-500/40 bg-emerald-500/10'
                : 'border-zinc-800 bg-zinc-950/60',
            ].join(' ')}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className={[
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-bold text-xs',
                  completedSteps.includes('tune')
                    ? 'bg-emerald-500 text-white'
                    : 'bg-[#087F9C] text-white',
                ].join(' ')}
              >
                {completedSteps.includes('tune') ? '✓' : '1'}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-zinc-100">
                  Acordar o Violão
                </p>
                <p className="text-xs text-zinc-400">
                  Conferir as cordas no afinador
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <Link
                to="/tools?tab=tuner"
                className="inline-flex items-center gap-1 rounded-xl border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-zinc-200 hover:border-amber-500/50"
              >
                <Radio className="h-3.5 w-3.5 text-amber-400" />
                Abrir
              </Link>
              {!completedSteps.includes('tune') && (
                <button
                  type="button"
                  onClick={() => void handleMarkStep('tune')}
                  className="rounded-xl bg-[#087F9C] px-2.5 py-1.5 text-xs font-bold text-white"
                >
                  Já fiz!
                </button>
              )}
            </div>
          </div>

          {/* Passo 2: Treino Rápido */}
          <div
            className={[
              'flex items-center justify-between gap-2 rounded-2xl border p-3 transition',
              completedSteps.includes('exercise')
                ? 'border-emerald-500/40 bg-emerald-500/10'
                : 'border-zinc-800 bg-zinc-950/60',
            ].join(' ')}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className={[
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-bold text-xs',
                  completedSteps.includes('exercise')
                    ? 'bg-emerald-500 text-white'
                    : 'bg-[#F47B20] text-white',
                ].join(' ')}
              >
                {completedSteps.includes('exercise') ? '✓' : '2'}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-zinc-100">Treino Rápido</p>
                <p className="truncate text-xs text-zinc-400">
                  {firstKidsExercise.title}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => onStartExercise(firstKidsExercise)}
                className="inline-flex items-center gap-1 rounded-xl border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-zinc-200 hover:border-amber-500/50"
              >
                <Play className="h-3.5 w-3.5 text-amber-400 fill-current" />
                Tocar
              </button>
              {!completedSteps.includes('exercise') && (
                <button
                  type="button"
                  onClick={() => void handleMarkStep('exercise')}
                  className="rounded-xl bg-[#087F9C] px-2.5 py-1.5 text-xs font-bold text-white"
                >
                  Já fiz!
                </button>
              )}
            </div>
          </div>

          {/* Passo 3: Tocar 1 Música */}
          <div
            className={[
              'flex items-center justify-between gap-2 rounded-2xl border p-3 transition',
              completedSteps.includes('song')
                ? 'border-emerald-500/40 bg-emerald-500/10'
                : 'border-zinc-800 bg-zinc-950/60',
            ].join(' ')}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className={[
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-bold text-xs',
                  completedSteps.includes('song')
                    ? 'bg-emerald-500 text-white'
                    : 'bg-[#A855F7] text-white',
                ].join(' ')}
              >
                {completedSteps.includes('song') ? '✓' : '3'}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-zinc-100">
                  Tocar 1 Música
                </p>
                <p className="truncate text-xs text-zinc-400">
                  {firstKidsSong
                    ? firstKidsSong.title
                    : 'Escolha uma música no Repertório'}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <Link
                to={firstKidsSong ? `/songs/${firstKidsSong.id}` : '/'}
                className="inline-flex items-center gap-1 rounded-xl border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-zinc-200 hover:border-amber-500/50"
              >
                <Music className="h-3.5 w-3.5 text-amber-400" />
                Abrir
              </Link>
              {!completedSteps.includes('song') && (
                <button
                  type="button"
                  onClick={() => void handleMarkStep('song')}
                  className="rounded-xl bg-[#087F9C] px-2.5 py-1.5 text-xs font-bold text-white"
                >
                  Já fiz!
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Barra Treinos da Semana (sem punição) */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-3 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-zinc-200">
            <span>Treinos da Semana</span>
            <span className="font-mono text-amber-300">
              {weeklyDone}/{weeklyGoal} estrelinhas
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            {Array.from({ length: weeklyGoal }, (_, idx) => {
              const lit = idx < weeklyDone;
              return (
                <div
                  key={idx}
                  className={[
                    'flex h-9 flex-1 items-center justify-center rounded-xl border transition',
                    lit
                      ? 'border-amber-500 bg-amber-500 text-white shadow-sm'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-500',
                  ].join(' ')}
                >
                  <Star className={`h-4 w-4 ${lit ? 'fill-current' : ''}`} />
                </div>
              );
            })}
          </div>
          {missionDoneToday && (
            <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              Missão de hoje concluída! (+3 estrelas ganhas)
            </p>
          )}
        </div>
      </section>

      {/* 2. Treinos do Flyn */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-zinc-200">
            Treinos do Flyn ({kidsExercises.length})
          </h2>
        </div>

        {kidsExercises.length === 0 ? (
          <FlynMascot
            mood="confused"
            size="sm"
            speech="Ainda não temos treinos Kids marcados. Peça para um adulto escolher alguns na Biblioteca!"
          />
        ) : (
          <div className="space-y-2.5">
            {kidsExercises.map((ex) => {
              const flags = resolveExerciseKidsFlags(
                ex,
                kidsProgress.exercise_overrides,
              );
              const prog = exerciseProgressMap[ex.id];

              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => onStartExercise(ex)}
                  className="block w-full rounded-2xl border-2 border-zinc-800 bg-zinc-900 p-4 text-left transition hover:border-amber-500/60 active:scale-[0.995]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-[10px] font-bold text-zinc-300">
                          {CATEGORY_LABELS[ex.category]}
                        </span>
                        {flags.oneString && (
                          <span className="rounded-md bg-[#087F9C] px-2 py-0.5 text-[10px] font-bold text-white">
                            1 Corda
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1.5 text-base font-bold text-zinc-100">
                        {ex.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-zinc-400">
                        {ex.subtitle}
                      </p>
                    </div>

                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-sm">
                      <Play className="h-5 w-5 fill-current" />
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-zinc-200">
                      <Dumbbell className="h-3.5 w-3.5 text-amber-400" />
                      Velocidade: {prog?.last_bpm ?? ex.defaultBpm}
                    </span>
                    <span>•</span>
                    <span>{ex.defaultMinutes} min</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Álbum de Adesivos do Flyn */}
      <section className="rounded-3xl border-2 border-zinc-800 bg-zinc-900 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-zinc-100">
              Álbum de Adesivos do Flyn
            </h2>
          </div>
          <span className="font-mono text-xs font-bold text-amber-300">
            {
              KIDS_STICKERS.filter(
                (s) =>
                  kidsProgress.stickers_unlocked.includes(s.id) ||
                  kidsProgress.stars_total >= s.requiredStars,
              ).length
            }
            /{KIDS_STICKERS.length}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {KIDS_STICKERS.map((sticker) => {
            const unlocked =
              kidsProgress.stickers_unlocked.includes(sticker.id) ||
              kidsProgress.stars_total >= sticker.requiredStars;
            const remaining = Math.max(
              0,
              sticker.requiredStars - kidsProgress.stars_total,
            );

            return (
              <div
                key={sticker.id}
                className={[
                  'flex flex-col items-center rounded-2xl border p-3 text-center transition',
                  unlocked
                    ? 'border-amber-500/45 bg-zinc-950/70 shadow-sm'
                    : 'border-zinc-800 bg-zinc-950/30 opacity-65',
                ].join(' ')}
              >
                <div
                  className="mb-1.5 flex h-11 w-11 items-center justify-center rounded-2xl text-xl"
                  style={{
                    backgroundColor: unlocked ? sticker.accent : undefined,
                  }}
                >
                  {unlocked ? sticker.emoji : <Lock className="h-4 w-4 text-zinc-500" />}
                </div>
                <p className="text-xs font-bold text-zinc-100 leading-tight">
                  {sticker.title}
                </p>
                <p className="mt-1 font-mono text-[10px] font-semibold text-amber-300">
                  {unlocked
                    ? `Desbloqueado (${sticker.requiredStars}★)`
                    : `Faltam ${remaining}★`}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
