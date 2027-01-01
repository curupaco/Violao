import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Music,
  Plus,
  RefreshCw,
  Search,
  Tag,
  WifiOff,
  X,
} from 'lucide-react';
import { BottomNav } from '../components/BottomNav';
import { FLYN_SPEECHES, FlynMascot } from '../components/FlynMascot';
import { ThemeToggleButton } from '../components/ThemeToggleButton';
import { useTheme } from '../hooks/useTheme';
import { transposeKey } from '../lib/chordpro';
import {
  getCachedKidsProgress,
  hasCompletedMissionToday,
  loadKidsProgress,
} from '../services/kidsService';
import { getCachedSongs, listSongs } from '../services/songsService';
import {
  SONG_STATUS_LABELS,
  SONG_STATUS_STYLES,
  type Song,
  type SongStatus,
} from '../types/song';

interface RepertoirePageProps {
  userId: string;
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

const STATUS_FILTERS: Array<{ value: SongStatus | 'all'; label: string }> = [
  { value: 'all', label: 'Todas' },
  { value: 'learning', label: 'Aprendendo' },
  { value: 'mastered', label: 'Dominada' },
  { value: 'queue', label: 'Fila' },
];

export function RepertoirePage({ userId }: RepertoirePageProps) {
  const { isKidsMode } = useTheme();
  // Hidratação instantânea do cache local para abertura imediata e uso offline
  const [songs, setSongs] = useState<Song[]>(() => getCachedSongs(userId));
  const [kidsProgress, setKidsProgress] = useState(() =>
    getCachedKidsProgress(userId),
  );
  const [syncing, setSyncing] = useState(true);
  const [isOfflineCache, setIsOfflineCache] = useState(false);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<SongStatus | 'all'>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const fetchSongs = async () => {
    setSyncing(true);
    const result = await listSongs(userId);
    setSongs(result.songs);
    setIsOfflineCache(result.fromCache);
    setSyncing(false);
  };

  useEffect(() => {
    void fetchSongs();
    void loadKidsProgress(userId).then(({ progress }) => {
      setKidsProgress(progress);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const baseSongs = useMemo(() => {
    if (!isKidsMode) return songs;
    return songs.filter((s) => Boolean(s.is_kids));
  }, [songs, isKidsMode]);

  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    for (const song of baseSongs) {
      for (const tag of song.tags ?? []) {
        if (tag.trim()) tagSet.add(tag.trim());
      }
    }
    return Array.from(tagSet).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [baseSongs]);

  const filteredSongs = useMemo(() => {
    const q = normalizeText(query.trim());
    return baseSongs.filter((song) => {
      if (statusFilter !== 'all' && song.status !== statusFilter) {
        return false;
      }
      if (selectedTag && !(song.tags ?? []).includes(selectedTag)) {
        return false;
      }
      if (!q) return true;

      const haystack = normalizeText(
        `${song.title} ${song.artist} ${(song.tags ?? []).join(' ')}`,
      );
      return haystack.includes(q);
    });
  }, [baseSongs, query, statusFilter, selectedTag]);

  return (
    <div className="min-h-screen bg-zinc-950 pb-28 pt-safe">
      <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-zinc-950/95 px-4 pt-3.5 pb-3 backdrop-blur-md">
        <div className="mx-auto max-w-2xl space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-bold tracking-tight text-zinc-100">
                Repertório
              </h1>
              <p className="text-xs text-zinc-400">
                {baseSongs.length}{' '}
                {baseSongs.length === 1 ? 'música salva' : 'músicas salvas'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {isOfflineCache && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300">
                  <WifiOff className="h-3 w-3" />
                  Offline
                </span>
              )}
              <button
                type="button"
                onClick={() => void fetchSongs()}
                disabled={syncing}
                aria-label="Sincronizar repertório"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-300 transition hover:border-zinc-700 hover:text-zinc-100 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`}
                />
              </button>
              <ThemeToggleButton />
            </div>
          </div>

          {/* Busca instantânea */}
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por título, artista ou tag..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900/90 py-2.5 pr-9 pl-9 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Limpar busca"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-zinc-400 hover:text-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Filtros de status */}
          <div className="flex gap-2 overflow-x-auto pb-0.5">
            {STATUS_FILTERS.map((item) => {
              const active = statusFilter === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setStatusFilter(item.value)}
                  className={[
                    'shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition',
                    active
                      ? 'border-amber-500/60 bg-amber-500 text-zinc-950'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700',
                  ].join(' ')}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Filtros rápidos de tags */}
          {allTags.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <Tag className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
              {allTags.map((tag) => {
                const active = selectedTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSelectedTag(active ? null : tag)}
                    className={[
                      'shrink-0 rounded-lg border px-2.5 py-0.5 text-[11px] font-medium transition',
                      active
                        ? 'border-amber-500/50 bg-amber-500/20 text-amber-300'
                        : 'border-zinc-800/90 bg-zinc-900/60 text-zinc-400 hover:text-zinc-200',
                    ].join(' ')}
                  >
                    #{tag}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 py-4">
        {isKidsMode && baseSongs.length > 0 && (
          <FlynMascot
            mood={hasCompletedMissionToday(kidsProgress) ? 'idle' : 'sleepy'}
            size="sm"
            speech={
              hasCompletedMissionToday(kidsProgress)
                ? 'Qual música vamos tocar agora?'
                : FLYN_SPEECHES.sleepy
            }
          />
        )}

        {filteredSongs.length === 0 ? (
          isKidsMode && baseSongs.length === 0 ? (
            <FlynMascot
              mood="confused"
              size="md"
              speech={FLYN_SPEECHES.emptyKidsList}
            />
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 px-6 py-16 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-900 text-zinc-500">
                <Music className="h-6 w-6" />
              </div>
              {songs.length === 0 ? (
                <>
                  <h2 className="text-sm font-semibold text-zinc-200">
                    Seu repertório está vazio
                  </h2>
                  <p className="mt-1 max-w-xs text-xs text-zinc-400">
                    Toque no botão <strong>+</strong> abaixo para cadastrar ou
                    importar sua primeira cifra em ChordPro.
                  </p>
                </>
              ) : (
                <>
                  <h2 className="text-sm font-semibold text-zinc-200">
                    Nenhuma música encontrada
                  </h2>
                  <p className="mt-1 text-xs text-zinc-400">
                    Tente ajustar a busca ou limpar os filtros ativos.
                  </p>
                </>
              )}
            </div>
          )
        ) : (
          <ul className="space-y-2.5">
            {filteredSongs.map((song) => {
              const currentKey = transposeKey(
                song.original_key,
                song.transpose_steps,
              );

              return (
                <li key={song.id}>
                  <Link
                    to={`/songs/${song.id}`}
                    className="block rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-3.5 transition hover:border-zinc-700 hover:bg-zinc-900 active:scale-[0.995]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="truncate text-base font-semibold text-zinc-100">
                          {song.title}
                        </h2>
                        <p className="truncate text-xs text-zinc-400">
                          {song.artist}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${SONG_STATUS_STYLES[song.status]}`}
                      >
                        {SONG_STATUS_LABELS[song.status]}
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                      {song.one_string && (
                        <span className="rounded-md bg-[#087F9C] px-2 py-0.5 font-semibold text-white">
                          1 Corda
                        </span>
                      )}
                      {currentKey && (
                        <span className="rounded-md bg-amber-500/15 px-2 py-0.5 font-mono font-semibold text-amber-300">
                          Tom: {currentKey}
                        </span>
                      )}
                      {song.capo > 0 && (
                        <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-zinc-300">
                          Capo {song.capo}ª
                        </span>
                      )}
                      {song.bpm && (
                        <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-zinc-300">
                          {isKidsMode ? `Velocidade ${song.bpm}` : `${song.bpm} BPM`}
                        </span>
                      )}
                      {(song.tags ?? []).slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-zinc-800/60 px-2 py-0.5 text-zinc-400"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </main>

      {/* Botão flutuante (+) para nova música */}
      <Link
        to="/songs/new"
        aria-label="Adicionar nova música"
        className="fixed right-4 bottom-20 z-30 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500 text-zinc-950 shadow-lg shadow-amber-500/25 transition hover:bg-amber-400 active:scale-95"
      >
        <Plus className="h-6 w-6 stroke-[2.5]" />
      </Link>

      <BottomNav />
    </div>
  );
}
