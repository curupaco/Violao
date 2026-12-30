import { supabase } from '../lib/supabase';
import type {
  MaterialBookmark,
  MaterialProgressRecord,
} from '../types/material';

const CACHE_PREFIX = 'violao:material_progress:';

function getCacheKey(userId: string): string {
  return `${CACHE_PREFIX}${userId}`;
}

function normalizeBookmarks(raw: unknown): MaterialBookmark[] {
  if (!Array.isArray(raw)) return [];
  const result: MaterialBookmark[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const page = Number(obj.page);
    const label = typeof obj.label === 'string' ? obj.label.trim() : '';
    const id = typeof obj.id === 'string' && obj.id ? obj.id : `${page}-${label}`;
    const created_at =
      typeof obj.created_at === 'string'
        ? obj.created_at
        : new Date().toISOString();
    if (Number.isInteger(page) && page >= 1 && label) {
      result.push({ id, page, label, created_at });
    }
  }
  return result.sort((a, b) => a.page - b.page);
}

export function getCachedMaterialProgress(
  userId: string,
): Record<string, MaterialProgressRecord> {
  try {
    const raw = localStorage.getItem(getCacheKey(userId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};

    const normalized: Record<string, MaterialProgressRecord> = {};
    for (const [key, val] of Object.entries(
      parsed as Record<string, unknown>,
    )) {
      if (!val || typeof val !== 'object') continue;
      const rec = val as Record<string, unknown>;
      const lastPage = Math.max(1, Math.round(Number(rec.last_page) || 1));
      normalized[key] = {
        material_id:
          typeof rec.material_id === 'string' ? rec.material_id : key,
        last_page: lastPage,
        bookmarks: normalizeBookmarks(rec.bookmarks),
        updated_at:
          typeof rec.updated_at === 'string'
            ? rec.updated_at
            : new Date().toISOString(),
      };
    }
    return normalized;
  } catch {
    return {};
  }
}

function saveCachedMaterialProgress(
  userId: string,
  map: Record<string, MaterialProgressRecord>,
): void {
  try {
    localStorage.setItem(getCacheKey(userId), JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export async function listMaterialProgress(userId: string): Promise<{
  progressMap: Record<string, MaterialProgressRecord>;
  fromCache: boolean;
}> {
  const cached = getCachedMaterialProgress(userId);
  if (!supabase) {
    return { progressMap: cached, fromCache: true };
  }

  try {
    const { data, error } = await supabase
      .from('material_progress')
      .select('material_id, last_page, bookmarks, updated_at')
      .eq('user_id', userId);

    if (error || !data) {
      return { progressMap: cached, fromCache: true };
    }

    const merged: Record<string, MaterialProgressRecord> = { ...cached };
    for (const row of data) {
      const materialId = String(row.material_id);
      merged[materialId] = {
        material_id: materialId,
        last_page: Math.max(1, Math.round(Number(row.last_page) || 1)),
        bookmarks: normalizeBookmarks(row.bookmarks),
        updated_at: String(row.updated_at ?? new Date().toISOString()),
      };
    }
    saveCachedMaterialProgress(userId, merged);
    return { progressMap: merged, fromCache: false };
  } catch {
    return { progressMap: cached, fromCache: true };
  }
}

async function upsertMaterialProgress(
  userId: string,
  record: MaterialProgressRecord,
): Promise<Record<string, MaterialProgressRecord>> {
  const map = getCachedMaterialProgress(userId);
  map[record.material_id] = record;
  saveCachedMaterialProgress(userId, map);

  if (supabase) {
    try {
      await supabase.from('material_progress').upsert(
        {
          user_id: userId,
          material_id: record.material_id,
          last_page: record.last_page,
          bookmarks: record.bookmarks,
          updated_at: record.updated_at,
        },
        { onConflict: 'user_id,material_id' },
      );
    } catch {
      // Cache local já atualizado; ignora falha offline
    }
  }

  return map;
}

export async function saveMaterialLastPage(
  userId: string,
  materialId: string,
  page: number,
): Promise<Record<string, MaterialProgressRecord>> {
  const map = getCachedMaterialProgress(userId);
  const prev = map[materialId];
  const clampedPage = Math.max(1, Math.round(page));

  const next: MaterialProgressRecord = {
    material_id: materialId,
    last_page: clampedPage,
    bookmarks: prev?.bookmarks ?? [],
    updated_at: new Date().toISOString(),
  };

  return upsertMaterialProgress(userId, next);
}

export async function addMaterialBookmark(
  userId: string,
  materialId: string,
  page: number,
  label: string,
): Promise<Record<string, MaterialProgressRecord>> {
  const trimmed = label.trim();
  if (!trimmed) {
    return getCachedMaterialProgress(userId);
  }

  const map = getCachedMaterialProgress(userId);
  const prev = map[materialId];
  const clampedPage = Math.max(1, Math.round(page));

  const bookmark: MaterialBookmark = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    page: clampedPage,
    label: trimmed,
    created_at: new Date().toISOString(),
  };

  const nextBookmarks = [...(prev?.bookmarks ?? []), bookmark].sort(
    (a, b) => a.page - b.page,
  );

  const next: MaterialProgressRecord = {
    material_id: materialId,
    last_page: prev?.last_page ?? clampedPage,
    bookmarks: nextBookmarks,
    updated_at: new Date().toISOString(),
  };

  return upsertMaterialProgress(userId, next);
}

export async function removeMaterialBookmark(
  userId: string,
  materialId: string,
  bookmarkId: string,
): Promise<Record<string, MaterialProgressRecord>> {
  const map = getCachedMaterialProgress(userId);
  const prev = map[materialId];
  if (!prev) return map;

  const next: MaterialProgressRecord = {
    material_id: materialId,
    last_page: prev.last_page,
    bookmarks: prev.bookmarks.filter((b) => b.id !== bookmarkId),
    updated_at: new Date().toISOString(),
  };

  return upsertMaterialProgress(userId, next);
}
