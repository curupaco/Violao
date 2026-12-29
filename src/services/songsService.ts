import { supabase } from '../lib/supabase';
import type { Song, SongInput, SongPatch } from '../types/song';

const CACHE_PREFIX = 'violao:songs_cache:';

function getCacheKey(userId: string): string {
  return `${CACHE_PREFIX}${userId}`;
}

export function getCachedSongs(userId: string): Song[] {
  try {
    const raw = localStorage.getItem(getCacheKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Song[]) : [];
  } catch {
    return [];
  }
}

export function saveCachedSongs(userId: string, songs: Song[]): void {
  try {
    localStorage.setItem(getCacheKey(userId), JSON.stringify(songs));
  } catch {
    // Ignora caso localStorage esteja cheio ou indisponível
  }
}

export function getCachedSongById(userId: string, id: string): Song | null {
  return getCachedSongs(userId).find((s) => s.id === id) ?? null;
}

function upsertSongInCache(userId: string, song: Song): Song[] {
  const existing = getCachedSongs(userId);
  const filtered = existing.filter((s) => s.id !== song.id);
  const next = [song, ...filtered].sort(
    (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
  );
  saveCachedSongs(userId, next);
  return next;
}

function removeSongFromCache(userId: string, id: string): Song[] {
  const next = getCachedSongs(userId).filter((s) => s.id !== id);
  saveCachedSongs(userId, next);
  return next;
}

export interface ListSongsResult {
  songs: Song[];
  fromCache: boolean;
  error: string | null;
}

export async function listSongs(userId: string): Promise<ListSongsResult> {
  if (!supabase) {
    return {
      songs: getCachedSongs(userId),
      fromCache: true,
      error: 'Supabase não configurado.',
    };
  }

  try {
    const { data, error } = await supabase
      .from('songs')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });

    if (error) {
      throw error;
    }

    const songs = (data ?? []) as Song[];
    saveCachedSongs(userId, songs);
    return { songs, fromCache: false, error: null };
  } catch (err) {
    const cached = getCachedSongs(userId);
    return {
      songs: cached,
      fromCache: true,
      error:
        err instanceof Error
          ? err.message
          : 'Sem conexão. Exibindo repertório salvo offline.',
    };
  }
}

export interface GetSongResult {
  song: Song | null;
  fromCache: boolean;
  error: string | null;
}

export async function getSong(
  userId: string,
  id: string,
): Promise<GetSongResult> {
  if (!supabase) {
    return {
      song: getCachedSongById(userId, id),
      fromCache: true,
      error: 'Supabase não configurado.',
    };
  }

  try {
    const { data, error } = await supabase
      .from('songs')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (error) {
      throw error;
    }

    const song = data as Song;
    upsertSongInCache(userId, song);
    return { song, fromCache: false, error: null };
  } catch (err) {
    const cached = getCachedSongById(userId, id);
    return {
      song: cached,
      fromCache: true,
      error: cached
        ? null
        : err instanceof Error
          ? err.message
          : 'Não foi possível carregar a cifra.',
    };
  }
}

export async function createSong(
  userId: string,
  input: SongInput,
): Promise<Song> {
  if (!supabase) {
    throw new Error('Supabase não configurado.');
  }

  const payload = {
    ...input,
    user_id: userId,
    title: input.title.trim(),
    artist: input.artist.trim(),
    original_key: input.original_key?.trim() || null,
    strumming_pattern: input.strumming_pattern?.trim() || null,
    tags: input.tags.map((t) => t.trim()).filter(Boolean),
  };

  const { data, error } = await supabase
    .from('songs')
    .insert(payload)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  const created = data as Song;
  upsertSongInCache(userId, created);
  return created;
}

export async function updateSong(
  userId: string,
  id: string,
  patch: SongPatch,
): Promise<Song> {
  // Atualiza cache local imediatamente para manter fluidez e suporte offline
  const cached = getCachedSongById(userId, id);
  if (cached) {
    upsertSongInCache(userId, {
      ...cached,
      ...patch,
      updated_at: new Date().toISOString(),
    });
  }

  if (!supabase) {
    throw new Error('Supabase não configurado.');
  }

  const cleanPatch: SongPatch = { ...patch };
  if (cleanPatch.title !== undefined) {
    cleanPatch.title = cleanPatch.title.trim();
  }
  if (cleanPatch.artist !== undefined) {
    cleanPatch.artist = cleanPatch.artist.trim();
  }
  if (cleanPatch.original_key !== undefined) {
    cleanPatch.original_key = cleanPatch.original_key?.trim() || null;
  }
  if (cleanPatch.strumming_pattern !== undefined) {
    cleanPatch.strumming_pattern = cleanPatch.strumming_pattern?.trim() || null;
  }
  if (cleanPatch.tags !== undefined) {
    cleanPatch.tags = cleanPatch.tags.map((t) => t.trim()).filter(Boolean);
  }

  const { data, error } = await supabase
    .from('songs')
    .update(cleanPatch)
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  const updated = data as Song;
  upsertSongInCache(userId, updated);
  return updated;
}

export async function deleteSong(userId: string, id: string): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase não configurado.');
  }

  const { error } = await supabase
    .from('songs')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);

  if (error) {
    throw new Error(error.message);
  }

  removeSongFromCache(userId, id);
}

export function exportSongsAsJson(songs: Song[]): void {
  const payload = {
    exported_at: new Date().toISOString(),
    app: 'Violão — Cifras & Estudos',
    count: songs.length,
    songs,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const dateStr = new Date().toISOString().slice(0, 10);

  const link = document.createElement('a');
  link.href = url;
  link.download = `violao-repertorio-${dateStr}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
