import { useTheme } from '../hooks/useTheme';
import type { ChordDiagramData } from '../lib/chordDiagrams';

export const KIDS_FINGER_COLORS: Record<number, string> = {
  1: '#087F9C', // Azul petróleo
  2: '#22C55E', // Verde
  3: '#F47B20', // Laranja
  4: '#A855F7', // Roxo
};

export function KidsFingerLegend() {
  const items = [
    { finger: 1, color: KIDS_FINGER_COLORS[1] },
    { finger: 2, color: KIDS_FINGER_COLORS[2] },
    { finger: 3, color: KIDS_FINGER_COLORS[3] },
    { finger: 4, color: KIDS_FINGER_COLORS[4] },
  ];

  return (
    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
      <span className="text-zinc-400">Dedos:</span>
      {items.map((item) => (
        <span
          key={item.finger}
          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-white"
          style={{ backgroundColor: item.color }}
        >
          {item.finger}
        </span>
      ))}
    </div>
  );
}

interface ChordDiagramProps {
  diagram: ChordDiagramData;
  size?: 'xs' | 'sm' | 'lg';
  coloredFingers?: boolean;
}

const STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'e'];

export function ChordDiagram({
  diagram,
  size = 'sm',
  coloredFingers,
}: ChordDiagramProps) {
  const { isKidsMode } = useTheme();
  const useColoredFingers = coloredFingers ?? isKidsMode;
  const sizeClass =
    size === 'lg'
      ? 'w-52 h-auto select-none'
      : size === 'xs'
        ? 'w-[78px] sm:w-[86px] h-auto select-none'
        : 'w-[100px] h-auto select-none';

  // Coordenadas internas do SVG (escalam perfeitamente)
  const leftPad = 24;
  const rightPad = 14;
  const topPad = 22;
  const bottomPad = 18;
  const stringGap = 15;
  const fretGap = 19;
  const numFrets = 4;

  const gridWidth = stringGap * 5;
  const gridHeight = fretGap * numFrets;
  const viewWidth = leftPad + gridWidth + rightPad;
  const viewHeight = topPad + gridHeight + bottomPad;

  const stringX = (idx: number) => leftPad + idx * stringGap;
  const fretY = (relativeFret: number) => topPad + relativeFret * fretGap;

  const { frets, fingers, barres = [], baseFret } = diagram;

  // Mapa para ocultar bolinhas individuais que já fazem parte de uma pestana na mesma casa
  const barreCoverSet = new Set<string>();
  for (const b of barres) {
    for (let s = b.fromString; s <= b.toString; s++) {
      if (frets[s] === b.fret) {
        barreCoverSet.add(`${s}:${b.fret}`);
      }
    }
  }

  return (
    <svg
      viewBox={`0 0 ${viewWidth} ${viewHeight}`}
      className={sizeClass}
      role="img"
      aria-label={`Diagrama do acorde ${diagram.name}`}
    >
      {/* Indicador de casa inicial quando não é a 1ª casa */}
      {baseFret > 1 && (
        <text
          x={leftPad - 6}
          y={topPad + fretGap * 0.68}
          textAnchor="end"
          fill="var(--svg-accent)"
          fontSize="10"
          fontWeight="700"
          fontFamily="ui-monospace, SFMono-Regular, monospace"
        >
          {baseFret}ª
        </text>
      )}

      {/* Símbolos acima do braço: X (abafada) e O (solta) */}
      {frets.map((fret, idx) => {
        const cx = stringX(idx);
        const cy = topPad - 10;

        if (fret === -1) {
          return (
            <g key={`top-${idx}`} stroke="var(--svg-muted)" strokeWidth="1.6" strokeLinecap="round">
              <line x1={cx - 3.2} y1={cy - 3.2} x2={cx + 3.2} y2={cy + 3.2} />
              <line x1={cx + 3.2} y1={cy - 3.2} x2={cx - 3.2} y2={cy + 3.2} />
            </g>
          );
        }

        if (fret === 0) {
          return (
            <circle
              key={`top-${idx}`}
              cx={cx}
              cy={cy}
              r={3.5}
              fill="none"
              stroke="var(--svg-open)"
              strokeWidth="1.5"
            />
          );
        }

        return null;
      })}

      {/* Pestana superior (nut) ou linha da casa base */}
      <line
        x1={leftPad}
        y1={topPad}
        x2={leftPad + gridWidth}
        y2={topPad}
        stroke={baseFret === 1 ? 'var(--svg-nut)' : 'var(--svg-string)'}
        strokeWidth={baseFret === 1 ? 3.5 : 1.2}
        strokeLinecap="round"
      />

      {/* Linhas das casas (trastes) */}
      {Array.from({ length: numFrets }, (_, i) => i + 1).map((f) => (
        <line
          key={`fret-${f}`}
          x1={leftPad}
          y1={fretY(f)}
          x2={leftPad + gridWidth}
          y2={fretY(f)}
          stroke="var(--svg-fret)"
          strokeWidth="1.1"
        />
      ))}

      {/* Cordas (espessura sutilmente decrescente da 6ª para a 1ª) */}
      {STRING_NAMES.map((label, idx) => {
        const x = stringX(idx);
        const strokeWidth = 1.65 - idx * 0.14;
        return (
          <g key={`str-${idx}`}>
            <line
              x1={x}
              y1={topPad}
              x2={x}
              y2={topPad + gridHeight}
              stroke="var(--svg-string)"
              strokeWidth={strokeWidth}
            />
            <text
              x={x}
              y={topPad + gridHeight + 13}
              textAnchor="middle"
              fill="var(--svg-muted)"
              fontSize="8.5"
              fontFamily="ui-monospace, SFMono-Regular, monospace"
            >
              {label}
            </text>
          </g>
        );
      })}

      {/* Pestanas (barres) */}
      {barres.map((barre, bIdx) => {
        const relFret = barre.fret - baseFret + 1;
        if (relFret < 1 || relFret > numFrets) return null;

        const x1 = stringX(barre.fromString) - 5.5;
        const x2 = stringX(barre.toString) + 5.5;
        const cy = topPad + (relFret - 0.5) * fretGap;
        const height = 11.5;

        const barreColor =
          useColoredFingers && barre.finger
            ? (KIDS_FINGER_COLORS[barre.finger] ?? 'var(--svg-accent-strong)')
            : 'var(--svg-accent-strong)';
        const barreTextColor =
          useColoredFingers && barre.finger ? '#FFFFFF' : 'var(--svg-on-accent)';

        return (
          <g key={`barre-${bIdx}`}>
            <rect
              x={x1}
              y={cy - height / 2}
              width={x2 - x1}
              height={height}
              rx={height / 2}
              fill={barreColor}
            />
            {barre.finger && (
              <text
                x={(x1 + x2) / 2}
                y={cy + 3}
                textAnchor="middle"
                fill={barreTextColor}
                fontSize="8.5"
                fontWeight="800"
                fontFamily="ui-sans-serif, system-ui, sans-serif"
              >
                {barre.finger}
              </text>
            )}
          </g>
        );
      })}

      {/* Dedos individuais */}
      {frets.map((fret, idx) => {
        if (fret <= 0) return null;
        if (barreCoverSet.has(`${idx}:${fret}`)) return null;

        const relFret = fret - baseFret + 1;
        if (relFret < 1 || relFret > numFrets) return null;

        const cx = stringX(idx);
        const cy = topPad + (relFret - 0.5) * fretGap;
        const finger = fingers[idx];

        const dotColor =
          useColoredFingers && finger > 0
            ? (KIDS_FINGER_COLORS[finger] ?? 'var(--svg-accent)')
            : 'var(--svg-accent)';
        const dotTextColor =
          useColoredFingers && finger > 0 ? '#FFFFFF' : 'var(--svg-on-accent)';

        return (
          <g key={`dot-${idx}`}>
            <circle cx={cx} cy={cy} r={6} fill={dotColor} />
            {finger > 0 && (
              <text
                x={cx}
                y={cy + 3}
                textAnchor="middle"
                fill={dotTextColor}
                fontSize="8.5"
                fontWeight="800"
                fontFamily="ui-sans-serif, system-ui, sans-serif"
              >
                {finger}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
