import { getStoredKidsMode, setStoredKidsMode } from '../hooks/useTheme';
import { supabase } from '../lib/supabase';
import type { ExerciseDefinition } from '../types/exercise';
import {
  KIDS_STICKERS,
  type CompleteMissionResult,
  type DailyMissionStepId,
  type ExerciseKidsOverride,
  type KidsProgressRecord,
  type KidsStickerDefinition,
} from '../types/kids';

const CACHE_PREFIX = 'violao:kids_progress:';
const ALL_MISSION_STEPS: DailyMissionStepId[] = ['tune', 'exercise', 'song'];

function getCacheKey(userId: string): string {
  return `${CACHE_PREFIX}${userId}`;
}

export function getLocalTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getIsoWeekKey(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayNum = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(
    ((dt.getTime() - yearStart.getTime()) / 86400000 + 1) / 7,
  );
  return `${dt.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function createDefaultKidsProgress(userId: string): KidsProgressRecord {
  return {
    user_id: userId,
    kids_mode_enabled: getStoredKidsMode(),
    stars_total: 0,
    weekly_sessions: 0,
    weekly_goal: 5,
    stickers_unlocked: [],
    last_session_date: null,
    daily_mission_date: null,
    daily_mission_steps: [],
    exercise_overrides: {},
    updated_at: new Date().toISOString(),
  };
}

function normalizeSteps(raw: unknown): DailyMissionStepId[] {
  if (!Array.isArray(raw)) return [];
  const valid = new Set<DailyMissionStepId>(ALL_MISSION_STEPS);
  const out: DailyMissionStepId[] = [];
  for (const item of raw) {
    if (
      typeof item === 'string' &&
      valid.has(item as DailyMissionStepId) &&
      !out.includes(item as DailyMissionStepId)
    ) {
      out.push(item as DailyMissionStepId);
    }
  }
  return out;
}

function normalizeOverrides(
  raw: unknown,
): Record<string, ExerciseKidsOverride> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, ExerciseKidsOverride> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!val || typeof val !== 'object') continue;
    const obj = val as Record<string, unknown>;
    const entry: ExerciseKidsOverride = {};
    if (typeof obj.is_kids === 'boolean') entry.is_kids = obj.is_kids;
    if (typeof obj.one_string === 'boolean') entry.one_string = obj.one_string;
    if (entry.is_kids !== undefined || entry.one_string !== undefined) {
      result[key] = entry;
    }
  }
  return result;
}

function normalizeRecord(
  userId: string,
  raw: Partial<KidsProgressRecord>,
): KidsProgressRecord {
  const base = createDefaultKidsProgress(userId);
  const today = getLocalTodayIso();
  const lastDate =
    typeof raw.last_session_date === 'string' ? raw.last_session_date : null;
  const rawWeekly = Math.max(0, Math.round(Number(raw.weekly_sessions) || 0));

  // Só inicia nova contagem semanal quando vira a semana do calendário (sem punição por faltar dia)
  const sameWeek =
    lastDate !== null && getIsoWeekKey(lastDate) === getIsoWeekKey(today);

  return {
    user_id: userId,
    kids_mode_enabled:
      typeof raw.kids_mode_enabled === 'boolean'
        ? raw.kids_mode_enabled
        : base.kids_mode_enabled,
    stars_total: Math.max(0, Math.round(Number(raw.stars_total) || 0)),
    weekly_sessions: sameWeek || lastDate === null ? rawWeekly : 0,
    weekly_goal: Math.max(1, Math.min(14, Math.round(Number(raw.weekly_goal) || 5))),
    stickers_unlocked: Array.isArray(raw.stickers_unlocked)
      ? raw.stickers_unlocked.filter((s): s is string => typeof s === 'string')
      : [],
    last_session_date: lastDate,
    daily_mission_date:
      typeof raw.daily_mission_date === 'string' ? raw.daily_mission_date : null,
    daily_mission_steps: normalizeSteps(raw.daily_mission_steps),
    exercise_overrides: normalizeOverrides(raw.exercise_overrides),
    updated_at:
      typeof raw.updated_at === 'string' ? raw.updated_at : base.updated_at,
  };
}

export function getCachedKidsProgress(userId: string): KidsProgressRecord {
  try {
    const raw = localStorage.getItem(getCacheKey(userId));
    if (!raw) return createDefaultKidsProgress(userId);
    const parsed = JSON.parse(raw) as Partial<KidsProgressRecord>;
    return normalizeRecord(userId, parsed);
  } catch {
    return createDefaultKidsProgress(userId);
  }
}

function saveCachedKidsProgress(record: KidsProgressRecord): void {
  try {
    localStorage.setItem(getCacheKey(record.user_id), JSON.stringify(record));
  } catch {
    // ignore storage errors
  }
}

async function persistKidsProgress(
  record: KidsProgressRecord,
): Promise<KidsProgressRecord> {
  saveCachedKidsProgress(record);

  if (supabase) {
    try {
      await supabase.from('kids_progress').upsert(
        {
          user_id: record.user_id,
          kids_mode_enabled: record.kids_mode_enabled,
          stars_total: record.stars_total,
          weekly_sessions: record.weekly_sessions,
          weekly_goal: record.weekly_goal,
          stickers_unlocked: record.stickers_unlocked,
          last_session_date: record.last_session_date,
          daily_mission_date: record.daily_mission_date,
          daily_mission_steps: record.daily_mission_steps,
          exercise_overrides: record.exercise_overrides,
          updated_at: record.updated_at,
        },
        { onConflict: 'user_id' },
      );
    } catch {
      // Cache local atualizado; ignora falha offline
    }
  }

  return record;
}

function hasCachedKidsProgress(userId: string): boolean {
  try {
    return localStorage.getItem(getCacheKey(userId)) !== null;
  } catch {
    return false;
  }
}

export async function loadKidsProgress(
  userId: string,
): Promise<{ progress: KidsProgressRecord; fromCache: boolean }> {
  const hasLocal = hasCachedKidsProgress(userId);
  const cached = getCachedKidsProgress(userId);
  if (!supabase) {
    return { progress: cached, fromCache: true };
  }

  try {
    const { data, error } = await supabase
      .from('kids_progress')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      return { progress: cached, fromCache: true };
    }

    if (!data) {
      if (hasLocal) {
        await persistKidsProgress(cached);
      }
      return { progress: cached, fromCache: false };
    }

    const remote = normalizeRecord(userId, data as Partial<KidsProgressRecord>);

    if (hasLocal) {
      const cachedTime = Date.parse(cached.updated_at) || 0;
      const remoteTime = Date.parse(remote.updated_at) || 0;

      if (cachedTime > remoteTime || cached.stars_total > remote.stars_total) {
        const mergedStickers = Array.from(
          new Set([...remote.stickers_unlocked, ...cached.stickers_unlocked]),
        );
        const merged: KidsProgressRecord = {
          ...cached,
          stars_total: Math.max(remote.stars_total, cached.stars_total),
          stickers_unlocked: mergedStickers,
        };
        await persistKidsProgress(merged);
        if (merged.kids_mode_enabled !== getStoredKidsMode()) {
          setStoredKidsMode(merged.kids_mode_enabled);
        }
        return { progress: merged, fromCache: false };
      }
    }

    saveCachedKidsProgress(remote);
    if (remote.kids_mode_enabled !== getStoredKidsMode()) {
      setStoredKidsMode(remote.kids_mode_enabled);
    }
    return { progress: remote, fromCache: false };
  } catch {
    return { progress: cached, fromCache: true };
  }
}

export async function saveKidsModePreference(
  userId: string,
  enabled: boolean,
): Promise<KidsProgressRecord> {
  setStoredKidsMode(enabled);
  const current = getCachedKidsProgress(userId);
  const next: KidsProgressRecord = {
    ...current,
    kids_mode_enabled: enabled,
    updated_at: new Date().toISOString(),
  };
  return persistKidsProgress(next);
}

export async function saveExerciseKidsOverride(
  userId: string,
  exerciseId: string,
  patch: ExerciseKidsOverride,
): Promise<KidsProgressRecord> {
  const current = getCachedKidsProgress(userId);
  const prevEntry = current.exercise_overrides[exerciseId] ?? {};
  const nextEntry: ExerciseKidsOverride = {
    ...prevEntry,
    ...patch,
  };

  const next: KidsProgressRecord = {
    ...current,
    exercise_overrides: {
      ...current.exercise_overrides,
      [exerciseId]: nextEntry,
    },
    updated_at: new Date().toISOString(),
  };
  return persistKidsProgress(next);
}

export function resolveExerciseKidsFlags(
  exercise: ExerciseDefinition,
  overrides: Record<string, ExerciseKidsOverride>,
): { isKids: boolean; oneString: boolean } {
  const ov = overrides[exercise.id];
  return {
    isKids: ov?.is_kids ?? Boolean(exercise.is_kids),
    oneString: ov?.one_string ?? Boolean(exercise.one_string),
  };
}

export function getTodayCompletedSteps(
  progress: KidsProgressRecord,
): DailyMissionStepId[] {
  const today = getLocalTodayIso();
  if (progress.daily_mission_date !== today) {
    return [];
  }
  return progress.daily_mission_steps;
}

export function hasCompletedMissionToday(
  progress: KidsProgressRecord,
): boolean {
  return progress.last_session_date === getLocalTodayIso();
}

export async function markDailyMissionStep(
  userId: string,
  step: DailyMissionStepId,
): Promise<CompleteMissionResult> {
  const current = getCachedKidsProgress(userId);
  const today = getLocalTodayIso();
  const currentSteps = getTodayCompletedSteps(current);

  const nextSteps = currentSteps.includes(step)
    ? currentSteps
    : [...currentSteps, step];

  const allThreeDone = ALL_MISSION_STEPS.every((s) => nextSteps.includes(s));
  const alreadyRewardedToday = current.last_session_date === today;

  let nextStars = current.stars_total;
  let nextWeekly = current.weekly_sessions;
  let nextLastSessionDate = current.last_session_date;
  let nextStickers = [...current.stickers_unlocked];
  const newlyUnlockedStickers: KidsStickerDefinition[] = [];
  let missionJustCompleted = false;

  if (allThreeDone && !alreadyRewardedToday) {
    missionJustCompleted = true;
    nextStars += 3;
    nextWeekly += 1;
    nextLastSessionDate = today;

    for (const sticker of KIDS_STICKERS) {
      if (
        nextStars >= sticker.requiredStars &&
        !nextStickers.includes(sticker.id)
      ) {
        nextStickers.push(sticker.id);
        newlyUnlockedStickers.push(sticker);
      }
    }
  }

  const nextRecord: KidsProgressRecord = {
    ...current,
    stars_total: nextStars,
    weekly_sessions: nextWeekly,
    stickers_unlocked: nextStickers,
    last_session_date: nextLastSessionDate,
    daily_mission_date: today,
    daily_mission_steps: nextSteps,
    updated_at: new Date().toISOString(),
  };

  const saved = await persistKidsProgress(nextRecord);
  return {
    progress: saved,
    missionJustCompleted,
    newlyUnlockedStickers,
  };
}
