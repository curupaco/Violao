import { supabase } from '../lib/supabase';
import type {
  ExerciseProgressRecord,
  PracticeSessionExerciseItem,
  PracticeSessionRecord,
} from '../types/exercise';

const SESSIONS_CACHE_PREFIX = 'violao:practice_sessions:';
const PROGRESS_CACHE_PREFIX = 'violao:exercise_progress:';

function getSessionsCacheKey(userId: string): string {
  return `${SESSIONS_CACHE_PREFIX}${userId}`;
}

function getProgressCacheKey(userId: string): string {
  return `${PROGRESS_CACHE_PREFIX}${userId}`;
}

export function getCachedPracticeSessions(userId: string): PracticeSessionRecord[] {
  try {
    const raw = localStorage.getItem(getSessionsCacheKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PracticeSessionRecord[]) : [];
  } catch {
    return [];
  }
}

function saveCachedPracticeSessions(
  userId: string,
  sessions: PracticeSessionRecord[],
): void {
  try {
    localStorage.setItem(
      getSessionsCacheKey(userId),
      JSON.stringify(sessions.slice(0, 60)),
    );
  } catch {
    // ignore storage errors
  }
}

export function getCachedExerciseProgress(
  userId: string,
): Record<string, ExerciseProgressRecord> {
  try {
    const raw = localStorage.getItem(getProgressCacheKey(userId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, ExerciseProgressRecord>)
      : {};
  } catch {
    return {};
  }
}

function saveCachedExerciseProgress(
  userId: string,
  progressMap: Record<string, ExerciseProgressRecord>,
): void {
  try {
    localStorage.setItem(getProgressCacheKey(userId), JSON.stringify(progressMap));
  } catch {
    // ignore storage errors
  }
}

export interface LoadPracticeDataResult {
  sessions: PracticeSessionRecord[];
  progressMap: Record<string, ExerciseProgressRecord>;
  fromCache: boolean;
}

export async function loadPracticeData(
  userId: string,
): Promise<LoadPracticeDataResult> {
  if (!supabase) {
    return {
      sessions: getCachedPracticeSessions(userId),
      progressMap: getCachedExerciseProgress(userId),
      fromCache: true,
    };
  }

  try {
    const [sessionsRes, progressRes] = await Promise.all([
      supabase
        .from('practice_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('practiced_at', { ascending: false })
        .limit(60),
      supabase
        .from('exercise_progress')
        .select('*')
        .eq('user_id', userId),
    ]);

    if (sessionsRes.error) throw sessionsRes.error;
    if (progressRes.error) throw progressRes.error;

    const sessions = (sessionsRes.data ?? []) as PracticeSessionRecord[];
    const progressMap: Record<string, ExerciseProgressRecord> = {};
    for (const row of (progressRes.data ?? []) as ExerciseProgressRecord[]) {
      progressMap[row.exercise_id] = row;
    }

    saveCachedPracticeSessions(userId, sessions);
    saveCachedExerciseProgress(userId, progressMap);

    return { sessions, progressMap, fromCache: false };
  } catch {
    return {
      sessions: getCachedPracticeSessions(userId),
      progressMap: getCachedExerciseProgress(userId),
      fromCache: true,
    };
  }
}

export async function recordPracticeSession(
  userId: string,
  input: {
    mode: 'guided' | 'free';
    durationSeconds: number;
    exercises: PracticeSessionExerciseItem[];
  },
): Promise<{
  session: PracticeSessionRecord;
  progressMap: Record<string, ExerciseProgressRecord>;
  synced: boolean;
}> {
  const nowIso = new Date().toISOString();
  const localSession: PracticeSessionRecord = {
    id: crypto.randomUUID(),
    user_id: userId,
    mode: input.mode,
    duration_seconds: Math.max(1, Math.round(input.durationSeconds)),
    exercises: input.exercises,
    practiced_at: nowIso,
  };

  // Atualiza cache local imediatamente
  const existingSessions = getCachedPracticeSessions(userId);
  saveCachedPracticeSessions(userId, [localSession, ...existingSessions]);

  const progressMap = getCachedExerciseProgress(userId);
  const progressRowsToUpsert: ExerciseProgressRecord[] = [];

  for (const item of input.exercises) {
    const prev = progressMap[item.exercise_id];
    const nextRow: ExerciseProgressRecord = {
      user_id: userId,
      exercise_id: item.exercise_id,
      last_bpm: item.bpm,
      best_bpm: prev ? Math.max(prev.best_bpm, item.bpm) : item.bpm,
      practice_count: (prev?.practice_count ?? 0) + 1,
      total_seconds: (prev?.total_seconds ?? 0) + Math.max(0, Math.round(item.seconds)),
      last_practiced_at: nowIso,
    };
    progressMap[item.exercise_id] = nextRow;
    progressRowsToUpsert.push(nextRow);
  }
  saveCachedExerciseProgress(userId, progressMap);

  if (!supabase) {
    return { session: localSession, progressMap, synced: false };
  }

  try {
    const { data, error } = await supabase
      .from('practice_sessions')
      .insert({
        user_id: userId,
        mode: localSession.mode,
        duration_seconds: localSession.duration_seconds,
        exercises: localSession.exercises,
        practiced_at: nowIso,
      })
      .select('*')
      .single();

    if (error) throw error;

    if (progressRowsToUpsert.length > 0) {
      const { error: progressErr } = await supabase
        .from('exercise_progress')
        .upsert(progressRowsToUpsert, { onConflict: 'user_id,exercise_id' });
      if (progressErr) throw progressErr;
    }

    const syncedSession = data as PracticeSessionRecord;
    const updatedSessions = [
      syncedSession,
      ...existingSessions,
    ];
    saveCachedPracticeSessions(userId, updatedSessions);

    return { session: syncedSession, progressMap, synced: true };
  } catch {
    return { session: localSession, progressMap, synced: false };
  }
}

export async function updateExerciseBpm(
  userId: string,
  exerciseId: string,
  nextBpm: number,
): Promise<Record<string, ExerciseProgressRecord>> {
  const clamped = Math.max(30, Math.min(240, Math.round(nextBpm)));
  const progressMap = getCachedExerciseProgress(userId);
  const prev = progressMap[exerciseId];
  const nowIso = new Date().toISOString();

  const updatedRow: ExerciseProgressRecord = {
    user_id: userId,
    exercise_id: exerciseId,
    last_bpm: clamped,
    best_bpm: prev ? Math.max(prev.best_bpm, clamped) : clamped,
    practice_count: prev?.practice_count ?? 1,
    total_seconds: prev?.total_seconds ?? 0,
    last_practiced_at: prev?.last_practiced_at ?? nowIso,
  };

  progressMap[exerciseId] = updatedRow;
  saveCachedExerciseProgress(userId, progressMap);

  if (supabase) {
    try {
      await supabase
        .from('exercise_progress')
        .upsert(updatedRow, { onConflict: 'user_id,exercise_id' });
    } catch {
      // Mantém no cache local
    }
  }

  return progressMap;
}

function toLocalDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface PracticeStats {
  streakDays: number;
  weeklyMinutes: number;
  totalSessions: number;
  recentSessions: PracticeSessionRecord[];
}

export function computePracticeStats(
  sessions: PracticeSessionRecord[],
): PracticeStats {
  const now = new Date();
  const sevenDaysAgoMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;

  let weeklySeconds = 0;
  const practicedDays = new Set<string>();

  for (const s of sessions) {
    const dt = new Date(s.practiced_at);
    if (Number.isNaN(dt.getTime())) continue;
    practicedDays.add(toLocalDayKey(dt));
    if (dt.getTime() >= sevenDaysAgoMs) {
      weeklySeconds += s.duration_seconds;
    }
  }

  // Calcula sequência de dias (aceitando hoje ou ontem como início ativo)
  let streakDays = 0;
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!practicedDays.has(toLocalDayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (practicedDays.has(toLocalDayKey(cursor))) {
    streakDays++;
    cursor.setDate(cursor.getDate() - 1);
  }

  return {
    streakDays,
    weeklyMinutes: Math.round(weeklySeconds / 60),
    totalSessions: sessions.length,
    recentSessions: sessions.slice(0, 10),
  };
}
