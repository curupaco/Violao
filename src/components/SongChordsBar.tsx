import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Grid2X2, X } from 'lucide-react';
import { getChordDiagram } from '../lib/chordDiagrams';
import { ChordDiagram } from './ChordDiagram';

interface SongChordsBarProps {
  chords: string[];
  selectedChord: string | null;
  onSelectChord: (chord: string | null) => void;
}

export function SongChordsBar({
  chords,
  selectedChord,
  onSelectChord,
}: SongChordsBarProps) {
  const [collapsed, setCollapsed] = useState(false);

  const items = useMemo(
    () =>
      chords.map((name) => ({
        name,
        diagram: getChordDiagram(name),
      })),
    [chords],
  );

  const activeItem = useMemo(
    () => (selectedChord ? items.find((i) => i.name === selectedChord) ?? null : null),
    [items, selectedChord],
  );

  if (items.length === 0) {
    return null;
  }

  return (
    <>
      <section className="mb-5 rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-3">
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          className="flex w-full items-center justify-between gap-2 text-left"
        >
          <div className="flex items-center gap-2">
            <Grid2X2 className="h-4 w-4 text-amber-400" />
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
              Acordes da música ({items.length})
            </span>
          </div>
          <span className="flex items-center gap-1 text-[11px] text-zinc-400">
            {collapsed ? 'Mostrar' : 'Ocultar'}
            {collapsed ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronUp className="h-4 w-4" />
            )}
          </span>
        </button>

        {!collapsed && (
          <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {items.map(({ name, diagram }) => (
              <button
                key={name}
                type="button"
                onClick={() => onSelectChord(name)}
                className="flex shrink-0 flex-col items-center rounded-xl border border-zinc-800 bg-zinc-950/90 px-2.5 py-2 transition hover:border-amber-500/50 hover:bg-zinc-900 active:scale-[0.98]"
              >
                <span className="mb-1 font-mono text-sm font-bold text-amber-400">
                  {name}
                </span>
                {diagram ? (
                  <>
                    <ChordDiagram diagram={diagram} size="sm" />
                    {diagram.fallbackLabel && (
                      <span className="mt-0.5 text-[9px] text-zinc-500">
                        shape {diagram.fallbackLabel}
                      </span>
                    )}
                  </>
                ) : (
                  <div className="flex h-[116px] w-[104px] items-center justify-center rounded-lg border border-dashed border-zinc-800 px-2 text-center text-[10px] text-zinc-500">
                    Sem diagrama
                  </div>
                )}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Modal ampliado ao tocar em qualquer acorde */}
      {activeItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Diagrama do acorde ${activeItem.name}`}
          onClick={() => onSelectChord(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="font-mono text-2xl font-bold text-amber-400">
                  {activeItem.name}
                </h2>
                {activeItem.diagram?.fallbackLabel && (
                  <p className="text-xs text-zinc-400">
                    Posição base: {activeItem.diagram.fallbackLabel}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onSelectChord(null)}
                aria-label="Fechar diagrama"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex justify-center rounded-xl border border-zinc-800/80 bg-zinc-900/50 py-4">
              {activeItem.diagram ? (
                <ChordDiagram diagram={activeItem.diagram} size="lg" />
              ) : (
                <p className="px-4 py-10 text-center text-sm text-zinc-400">
                  Diagrama ainda não disponível para este acorde.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
