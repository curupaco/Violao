import { useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDownToLine,
  ArrowUpToLine,
  Grid2X2,
  X,
} from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import type {
  ChordsDockPosition,
  ChordsViewMode,
} from '../hooks/usePreferences';
import { getChordDiagram } from '../lib/chordDiagrams';
import { ChordDiagram, KidsFingerLegend } from './ChordDiagram';

interface SongChordsBarProps {
  chords: string[];
  viewMode: ChordsViewMode;
  dockPosition: ChordsDockPosition;
  onChangeViewMode: (mode: ChordsViewMode) => void;
  onToggleDockPosition: () => void;
  selectedChord: string | null;
  onSelectChord: (chord: string | null) => void;
}

const VIEW_MODES: Array<{ value: ChordsViewMode; label: string }> = [
  { value: 'all', label: 'Todos' },
  { value: 'row', label: '1 linha' },
  { value: 'hidden', label: 'Ocultar' },
];

export function SongChordsBar({
  chords,
  viewMode,
  dockPosition,
  onChangeViewMode,
  onToggleDockPosition,
  selectedChord,
  onSelectChord,
}: SongChordsBarProps) {
  const { isKidsMode } = useTheme();
  const items = useMemo(
    () =>
      chords.map((name) => ({
        name,
        diagram: getChordDiagram(name),
      })),
    [chords],
  );

  const activeItem = useMemo(
    () =>
      selectedChord ? items.find((i) => i.name === selectedChord) ?? null : null,
    [items, selectedChord],
  );

  if (items.length === 0) {
    return null;
  }

  return (
    <>
      <section aria-label="Acordes da música">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Grid2X2 className="h-3.5 w-3.5 text-amber-400" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
              Acordes ({items.length})
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Controle segmentado: Todos / 1 linha / Ocultar */}
            <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-900 p-0.5">
              {VIEW_MODES.map((mode) => {
                const active = viewMode === mode.value;
                return (
                  <button
                    key={mode.value}
                    type="button"
                    onClick={() => onChangeViewMode(mode.value)}
                    className={[
                      'rounded-md px-2 py-0.5 text-[11px] font-medium transition',
                      active
                        ? 'bg-amber-500 text-zinc-950'
                        : 'text-zinc-400 hover:text-zinc-200',
                    ].join(' ')}
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>

            {/* Alternar fixação: Topo / Baixo */}
            <button
              type="button"
              onClick={onToggleDockPosition}
              aria-label={
                dockPosition === 'top'
                  ? 'Fixar acordes embaixo'
                  : 'Fixar acordes no topo'
              }
              title={
                dockPosition === 'top'
                  ? 'Fixar acordes embaixo'
                  : 'Fixar acordes no topo'
              }
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 text-[11px] font-medium text-zinc-300 transition hover:border-amber-500/40 hover:text-amber-300"
            >
              {dockPosition === 'top' ? (
                <>
                  <ArrowDownToLine className="h-3 w-3" />
                  <span>Baixo</span>
                </>
              ) : (
                <>
                  <ArrowUpToLine className="h-3 w-3" />
                  <span>Topo</span>
                </>
              )}
            </button>
          </div>
        </div>

        {viewMode !== 'hidden' && isKidsMode && (
          <div className="mt-2">
            <KidsFingerLegend />
          </div>
        )}

        {viewMode !== 'hidden' && (
          <div
            className={
              viewMode === 'row'
                ? 'mt-2 flex flex-nowrap gap-2 overflow-x-auto pb-1'
                : 'mt-2 flex max-h-[36vh] flex-wrap gap-2 overflow-y-auto pr-0.5'
            }
          >
            {items.map(({ name, diagram }) => (
              <button
                key={name}
                type="button"
                onClick={() => onSelectChord(name)}
                className="flex shrink-0 flex-col items-center rounded-xl border border-zinc-800 bg-zinc-950/90 px-2 py-1.5 transition hover:border-amber-500/50 hover:bg-zinc-900 active:scale-[0.98]"
              >
                <span className="mb-0.5 font-mono text-xs font-bold text-amber-400">
                  {name}
                </span>
                {diagram ? (
                  <>
                    <ChordDiagram diagram={diagram} size="xs" />
                    {diagram.fallbackLabel && (
                      <span className="mt-0.5 text-[9px] text-zinc-500">
                        {diagram.fallbackLabel}
                      </span>
                    )}
                  </>
                ) : (
                  <div className="flex h-[90px] w-[78px] items-center justify-center rounded-lg border border-dashed border-zinc-800 px-1 text-center text-[10px] text-zinc-500">
                    Sem diagrama
                  </div>
                )}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Modal ampliado via portal para escapar de backdrop-blur dos containers fixos */}
      {activeItem &&
        createPortal(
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

              <div className="flex flex-col items-center gap-3 rounded-xl border border-zinc-800/80 bg-zinc-900/50 py-4">
                {isKidsMode && <KidsFingerLegend />}
                {activeItem.diagram ? (
                  <ChordDiagram diagram={activeItem.diagram} size="lg" />
                ) : (
                  <p className="px-4 py-10 text-center text-sm text-zinc-400">
                    Diagrama ainda não disponível para este acorde.
                  </p>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
