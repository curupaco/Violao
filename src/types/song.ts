export type SongStatus = 'queue' | 'learning' | 'mastered';

export interface Song {
  id: string;
  user_id: string;
  title: string;
  artist: string;
  content: string;
  original_key: string | null;
  transpose_steps: number;
  capo: number;
  bpm: number | null;
  strumming_pattern: string | null;
  scroll_speed: number;
  status: SongStatus;
  tags: string[];
  is_kids?: boolean;
  one_string?: boolean;
  updated_at: string;
}

export type SongInput = Omit<Song, 'id' | 'user_id' | 'updated_at'>;

export type SongPatch = Partial<
  Pick<
    Song,
    | 'title'
    | 'artist'
    | 'content'
    | 'original_key'
    | 'transpose_steps'
    | 'capo'
    | 'bpm'
    | 'strumming_pattern'
    | 'scroll_speed'
    | 'status'
    | 'tags'
    | 'is_kids'
    | 'one_string'
  >
>;

export const SONG_STATUS_LABELS: Record<SongStatus, string> = {
  learning: 'Aprendendo',
  mastered: 'Dominada',
  queue: 'Fila',
};

export const SONG_STATUS_STYLES: Record<SongStatus, string> = {
  learning: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  mastered: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  queue: 'bg-zinc-800 text-zinc-300 border-zinc-700',
};
