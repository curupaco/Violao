import { useMemo, useState } from 'react';
import { BookOpen, Edit3, Sparkles } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import { getChordDiagram } from '../lib/chordDiagrams';
import { extractUniqueChords, parseChordPro } from '../lib/chordpro';
import type { Song } from '../types/song';
import { ChordDiagram, KidsFingerLegend } from './ChordDiagram';

type ChordSourceMode = 'preset' | 'repertoire' | 'manual';

interface ChordChangeGuideProps {
  presetChords: string[];
  activeChords: string[];
  onChangeChords: (chords: string[]) => void;
  barsPerChord: 1 | 2 | 4;
  onChangeBarsPerChord: (bars: 1 | 2 | 4) => void;
  barCount: number;
  beatInBar: number;
  beatsPerBar: number;
  isPlaying: boolean;
  repertoireSongs: Song[];
  defaultSourceMode?: ChordSourceMode;
}

export function ChordChangeGuide({
  presetChords,
  activeChords,
  onChangeChords,
  barsPerChord,
  onChangeBarsPerChord,
  barCount,
  beatInBar,
  beatsPerBar,
  isPlaying,
  repertoireSongs,
  defaultSourceMode = 'preset',
}: ChordChangeGuideProps) {
  const { isKidsMode } = useTheme();
  const [sourceMode, setSourceMode] = useState<ChordSourceMode>(defaultSourceMode);
  const [selectedSongId, setSelectedSongId] = useState<string>(
    repertoireSongs[0]?.id ?? '',
  );
  const [manualInput, setManualInput] = useState<string>(
    activeChords.join(', '),
  );

  const selectedSong = useMemo(
    () => repertoireSongs.find((s) => s.id === selectedSongId) ?? null,
    [repertoireSongs, selectedSongId],
  );

  const selectedSongChords = useMemo(() => {
    if (!selectedSong) return [];
    const lines = parseChordPro(
      selectedSong.content,
      selectedSong.transpose_steps ?? 0,
    );
    return extractUniqueChords(lines);
  }, [selectedSong]);

  const safeChords = activeChords.length > 0 ? activeChords : presetChords;
  const currentChordIdx = isPlaying
    ? Math.floor(barCount / barsPerChord) % safeChords.length
    : 0;
  const nextChordIdx = (currentChordIdx + 1) % safeChords.length;

  const currentBarWithinChord = barCount % barsPerChord;
  const totalBeatsPerChord = barsPerChord * beatsPerBar;
  const currentBeatWithinChord =
    currentBarWithinChord * beatsPerBar + beatInBar;

  const handleToggleRepertoireChord = (chord: string) => {
    const exists = activeChords.includes(chord);
    if (exists) {
      if (activeChords.length <= 2) return;
      onChangeChords(activeChords.filter((c) => c !== chord));
    } else {
      onChangeChords([...activeChords, chord]);
    }
  };

  const handleSelectSong = (songId: string) => {
    setSelectedSongId(songId);
    const song = repertoireSongs.find((s) => s.id === songId);
    if (!song) return;
    const chords = extractUniqueChords(
      parseChordPro(song.content, song.transpose_steps ?? 0),
    );
    if (chords.length >= 2) {
      onChangeChords(chords.slice(0, 3));
    } else if (chords.length === 1) {
      onChangeChords(chords);
    }
  };

  const handleApplyManual = () => {
    const parsed = manualInput
      .split(/[,;\s]+/)
      .map((c) => c.trim())
      .filter(Boolean);
    if (parsed.length > 0) {
      onChangeChords(parsed.slice(0, 6));
    }
  };

  return (
    <div className="space-y-3">
      {/* Controles de compassos por acorde e origem dos acordes */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 p-0.5">
          <span className="px-1.5 text-[10px] font-medium text-zinc-400">
            Troca:
          </span>
          {([1, 2, 4] as const).map((bars) => (
            <button
              key={bars}
              type="button"
              onClick={() => onChangeBarsPerChord(bars)}
              className={[
                'rounded-md px-2 py-0.5 text-[11px] font-medium transition',
                barsPerChord === bars
                  ? 'bg-amber-500 text-zinc-950'
                  : 'text-zinc-400 hover:text-zinc-200',
              ].join(' ')}
            >
              {bars} {bars === 1 ? 'comp.' : 'comp.'}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-900 p-0.5">
          <button
            type="button"
            onClick={() => {
              setSourceMode('preset');
              onChangeChords(presetChords);
            }}
            className={[
              'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium transition',
              sourceMode === 'preset'
                ? 'bg-zinc-800 text-zinc-100'
                : 'text-zinc-400 hover:text-zinc-200',
            ].join(' ')}
          >
            <Sparkles className="h-3 w-3" />
            Preset
          </button>
          <button
            type="button"
            onClick={() => setSourceMode('repertoire')}
            className={[
              'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium transition',
              sourceMode === 'repertoire'
                ? 'bg-zinc-800 text-zinc-100'
                : 'text-zinc-400 hover:text-zinc-200',
            ].join(' ')}
          >
            <BookOpen className="h-3 w-3" />
            Repertório
          </button>
          <button
            type="button"
            onClick={() => {
              setSourceMode('manual');
              setManualInput(safeChords.join(', '));
            }}
            className={[
              'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium transition',
              sourceMode === 'manual'
                ? 'bg-zinc-800 text-zinc-100'
                : 'text-zinc-400 hover:text-zinc-200',
            ].join(' ')}
          >
            <Edit3 className="h-3 w-3" />
            Manual
          </button>
        </div>
      </div>

      {/* Painel de seleção do Repertório */}
      {sourceMode === 'repertoire' && (
        <div className="space-y-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3">
          {repertoireSongs.length === 0 ? (
            <p className="text-xs text-zinc-400">
              Você ainda não tem músicas salvas no Repertório.
            </p>
          ) : (
            <>
              <select
                value={selectedSongId}
                onChange={(e) => handleSelectSong(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 focus:border-amber-500/60 focus:outline-none"
              >
                {repertoireSongs.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title} — {s.artist}
                  </option>
                ))}
              </select>

              {selectedSongChords.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-zinc-400">
                    Escolha 2 ou 3 acordes:
                  </span>
                  {selectedSongChords.map((ch) => {
                    const selected = activeChords.includes(ch);
                    return (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => handleToggleRepertoireChord(ch)}
                        className={[
                          'rounded-lg border px-2 py-0.5 font-mono text-xs font-semibold transition',
                          selected
                            ? 'border-amber-500/60 bg-amber-500 text-zinc-950'
                            : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700',
                        ].join(' ')}
                      >
                        {ch}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[11px] text-zinc-500">
                  Esta música não possui acordes reconhecidos.
                </p>
              )}
            </>
          )}
        </div>
      )}

      {/* Painel de entrada manual */}
      {sourceMode === 'manual' && (
        <div className="flex gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-2.5">
          <input
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder="Ex: Em, G, D, A"
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 font-mono text-xs text-zinc-100 focus:border-amber-500/60 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleApplyManual}
            className="shrink-0 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
          >
            Aplicar
          </button>
        </div>
      )}

      {/* Cards de acordes lado a lado com destaque sincronizado */}
      {isKidsMode && <KidsFingerLegend />}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {safeChords.map((chord, idx) => {
          const diagram = getChordDiagram(chord);
          const isCurrent = isPlaying && idx === currentChordIdx;
          const isNext =
            isPlaying && safeChords.length > 1 && idx === nextChordIdx;

          return (
            <div
              key={`${idx}-${chord}`}
              className={[
                'relative flex flex-col items-center rounded-2xl border p-2.5 transition-all',
                isCurrent
                  ? 'border-amber-400 bg-amber-500/10 shadow-lg shadow-amber-500/10'
                  : isNext
                    ? 'border-zinc-700 bg-zinc-900/80'
                    : 'border-zinc-800/80 bg-zinc-950/80 opacity-75',
              ].join(' ')}
            >
              <div className="mb-1 flex items-center gap-1.5">
                <span
                  className={[
                    'font-mono text-base font-extrabold',
                    isCurrent ? 'text-amber-400' : 'text-zinc-200',
                  ].join(' ')}
                >
                  {chord}
                </span>
                {isCurrent && (
                  <span className="rounded bg-amber-500 px-1.5 py-px text-[9px] font-bold uppercase text-zinc-950">
                    Agora
                  </span>
                )}
                {isNext && (
                  <span className="rounded bg-zinc-800 px-1.5 py-px text-[9px] font-semibold uppercase text-zinc-300">
                    Próximo
                  </span>
                )}
              </div>

              {diagram ? (
                <ChordDiagram diagram={diagram} size="sm" />
              ) : (
                <div className="flex h-[116px] w-[100px] items-center justify-center rounded-lg border border-dashed border-zinc-800 text-[10px] text-zinc-500">
                  Sem diagrama
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Progresso visual de tempos até a próxima troca */}
      {isPlaying && (
        <div className="flex items-center justify-center gap-1.5">
          {Array.from({ length: totalBeatsPerChord }, (_, i) => {
            const passed = i <= currentBeatWithinChord;
            const isBarStart = i % beatsPerBar === 0;
            return (
              <span
                key={i}
                className={[
                  'h-1.5 rounded-full transition-all',
                  isBarStart ? 'w-4' : 'w-2.5',
                  passed ? 'bg-amber-400' : 'bg-zinc-800',
                ].join(' ')}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
