import { useMemo } from 'react';
import { parseChordPro } from '../lib/chordpro';

interface ChordSheetRendererProps {
  content: string;
  transposeSteps?: number;
  fontSize?: number;
  onChordClick?: (chord: string) => void;
}

export function ChordSheetRenderer({
  content,
  transposeSteps = 0,
  fontSize = 16,
  onChordClick,
}: ChordSheetRendererProps) {
  const lines = useMemo(
    () => parseChordPro(content, transposeSteps),
    [content, transposeSteps],
  );

  if (lines.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-800 p-6 text-center text-sm text-zinc-500">
        Nenhuma cifra para exibir ainda.
      </div>
    );
  }

  return (
    <div
      className="font-mono select-text space-y-2"
      style={{ fontSize: `${fontSize}px` }}
    >
      {lines.map((line, lineIdx) => {
        if (line.type === 'empty') {
          return <div key={lineIdx} className="h-3" aria-hidden="true" />;
        }

        if (line.type === 'section') {
          return (
            <div key={lineIdx} className="pt-3 pb-1">
              <span className="inline-block rounded-md border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 font-sans text-xs font-semibold uppercase tracking-wider text-amber-300">
                {line.label}
              </span>
            </div>
          );
        }

        if (!line.hasChords) {
          const plainLyrics = line.pairs.map((p) => p.lyrics).join('');
          return (
            <div key={lineIdx} className="chord-lyrics">
              {plainLyrics}
            </div>
          );
        }

        const lineHasLyrics = line.pairs.some((p) => p.lyrics.trim().length > 0);

        return (
          <div
            key={lineIdx}
            className={`chord-sheet-line ${lineHasLyrics ? '' : 'gap-x-3'}`}
          >
            {line.pairs.map((pair, pairIdx) => (
              <span key={pairIdx} className="chord-pair">
                {pair.chord && onChordClick ? (
                  <button
                    type="button"
                    onClick={() => onChordClick(pair.chord)}
                    className="chord-symbol cursor-pointer text-left hover:text-amber-300 focus:outline-none"
                  >
                    {pair.chord}
                  </button>
                ) : (
                  <span className="chord-symbol">
                    {pair.chord ? pair.chord : '\u00A0'}
                  </span>
                )}
                {lineHasLyrics && (
                  <span className="chord-lyrics">
                    {pair.lyrics ? pair.lyrics : '\u00A0'}
                  </span>
                )}
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
}
