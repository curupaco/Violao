import { useMemo } from 'react';
import { useTheme } from '../hooks/useTheme';
import type { FretboardStep } from '../types/exercise';
import { KIDS_FINGER_COLORS } from './ChordDiagram';

interface FretboardGuideProps {
  steps: FretboardStep[];
  activeStepIndex: number;
  startFretOptions?: number[];
  selectedStartFret?: number;
  onChangeStartFret?: (fret: number) => void;
}

const STRING_LABELS: Record<1 | 2 | 3 | 4 | 5 | 6, string> = {
  1: 'e',
  2: 'B',
  3: 'G',
  4: 'D',
  5: 'A',
  6: 'E',
};

const STRING_NAMES_PT: Record<1 | 2 | 3 | 4 | 5 | 6, string> = {
  1: '1ª (mi)',
  2: '2ª (si)',
  3: '3ª (sol)',
  4: '4ª (ré)',
  5: '5ª (lá)',
  6: '6ª (Mi)',
};

export function FretboardGuide({
  steps,
  activeStepIndex,
  startFretOptions,
  selectedStartFret,
  onChangeStartFret,
}: FretboardGuideProps) {
  const { isKidsMode } = useTheme();
  const safeIdx = steps.length > 0 ? activeStepIndex % steps.length : 0;
  const activeStep = steps[safeIdx];

  const { minFret, maxFret } = useMemo(() => {
    const positive = steps.map((s) => s.fret).filter((f) => f > 0);
    if (positive.length === 0) {
      return { minFret: 1, maxFret: 5 };
    }
    const min = Math.min(...positive);
    const max = Math.max(...positive);
    const span = Math.max(4, max - min + 1);
    if (span <= 6) {
      return { minFret: min === 2 ? 1 : min, maxFret: Math.max(min + 4, max) };
    }
    // Para exercícios de mudança de posição longa, acompanha a janela da nota atual
    const activeFret = activeStep?.fret && activeStep.fret > 0 ? activeStep.fret : min;
    const windowMin = Math.max(1, activeFret - 1);
    return { minFret: windowMin, maxFret: windowMin + 5 };
  }, [steps, activeStep]);

  const fretCount = maxFret - minFret + 1;
  const leftPad = 34;
  const rightPad = 14;
  const topPad = 14;
  const bottomPad = 24;
  const stringGap = 20;
  const fretWidth = 46;
  const viewWidth = leftPad + fretCount * fretWidth + rightPad;
  const viewHeight = topPad + 5 * stringGap + bottomPad;

  const stringY = (s: 1 | 2 | 3 | 4 | 5 | 6) => topPad + (s - 1) * stringGap;
  const fretCenterX = (fret: number) =>
    leftPad + (fret - minFret + 0.5) * fretWidth;

  // Notas distintas presentes na janela visível para mostrar o mapa suave no fundo
  const backgroundDots = useMemo(() => {
    const map = new Map<string, FretboardStep>();
    for (const s of steps) {
      if (s.fret >= minFret && s.fret <= maxFret) {
        map.set(`${s.string}:${s.fret}`, s);
      }
    }
    return Array.from(map.values());
  }, [steps, minFret, maxFret]);

  if (!activeStep) return null;

  return (
    <div className="space-y-2.5">
      {/* Cabeçalho do passo atual + seletor opcional de casa inicial */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs">
          <span className="font-semibold text-amber-300">
            {STRING_NAMES_PT[activeStep.string]}
          </span>
          <span className="text-zinc-500">•</span>
          <span className="font-mono font-bold text-zinc-100">
            {activeStep.fret === 0 ? 'Corda solta' : `Casa ${activeStep.fret}`}
          </span>
          {activeStep.finger > 0 && (
            <>
              <span className="text-zinc-500">•</span>
              <span className="text-zinc-200">Dedo {activeStep.finger}</span>
            </>
          )}
          {activeStep.label && (
            <>
              <span className="text-zinc-500">•</span>
              <span className="rounded bg-amber-500 px-1.5 py-0.5 font-bold text-white">
                {activeStep.label}
              </span>
            </>
          )}
          {activeStep.rightHand && (
            <>
              <span className="text-zinc-500">•</span>
              <span className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-300">
                Mão dir: {activeStep.rightHand}
              </span>
            </>
          )}
          {activeStep.technique && (
            <>
              <span className="text-zinc-500">•</span>
              <span className="text-emerald-300">{activeStep.technique}</span>
            </>
          )}
        </div>

        {startFretOptions && startFretOptions.length > 0 && onChangeStartFret && (
          <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-900 p-0.5">
            {startFretOptions.map((opt) => {
              const active = (selectedStartFret ?? startFretOptions[0]) === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => onChangeStartFret(opt)}
                  className={[
                    'rounded-md px-2 py-0.5 text-[11px] font-medium transition',
                    active
                      ? 'bg-amber-500 text-zinc-950'
                      : 'text-zinc-400 hover:text-zinc-200',
                  ].join(' ')}
                >
                  {opt}ª casa
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Braço horizontal SVG */}
      <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-950 p-2.5">
        <svg
          viewBox={`0 0 ${viewWidth} ${viewHeight}`}
          className="mx-auto w-full max-w-md h-auto select-none"
          role="img"
          aria-label="Guia visual do braço do violão"
        >
          {/* Pestana (nut) ou traste inicial */}
          <line
            x1={leftPad}
            y1={topPad}
            x2={leftPad}
            y2={topPad + 5 * stringGap}
            stroke={minFret === 1 ? 'var(--svg-nut)' : 'var(--svg-string)'}
            strokeWidth={minFret === 1 ? 4 : 1.5}
          />

          {/* Trastes verticais e numeração das casas */}
          {Array.from({ length: fretCount }, (_, i) => minFret + i).map(
            (fret, idx) => {
              const xRight = leftPad + (idx + 1) * fretWidth;
              return (
                <g key={`fret-${fret}`}>
                  <line
                    x1={xRight}
                    y1={topPad}
                    x2={xRight}
                    y2={topPad + 5 * stringGap}
                    stroke="var(--svg-fret)"
                    strokeWidth="1.5"
                  />
                  <text
                    x={fretCenterX(fret)}
                    y={topPad + 5 * stringGap + 17}
                    textAnchor="middle"
                    fill={
                      activeStep.fret === fret ? 'var(--svg-accent)' : 'var(--svg-muted)'
                    }
                    fontSize="10"
                    fontWeight={activeStep.fret === fret ? '700' : '500'}
                    fontFamily="ui-monospace, SFMono-Regular, monospace"
                  >
                    {fret}ª
                  </text>
                </g>
              );
            },
          )}

          {/* 6 cordas horizontais */}
          {([1, 2, 3, 4, 5, 6] as const).map((s) => {
            const y = stringY(s);
            const isActiveString = activeStep.string === s;
            return (
              <g key={`string-${s}`}>
                <text
                  x={12}
                  y={y + 3.5}
                  textAnchor="middle"
                  fill={isActiveString ? 'var(--svg-accent)' : 'var(--svg-muted)'}
                  fontSize="10.5"
                  fontWeight={isActiveString ? '700' : '500'}
                  fontFamily="ui-monospace, SFMono-Regular, monospace"
                >
                  {STRING_LABELS[s]}
                </text>
                <line
                  x1={leftPad}
                  y1={y}
                  x2={leftPad + fretCount * fretWidth}
                  y2={y}
                  stroke={isActiveString ? 'var(--svg-string-active)' : 'var(--svg-fret)'}
                  strokeWidth={0.9 + s * 0.16}
                />
              </g>
            );
          })}

          {/* Semi-pestana se existir */}
          {activeStep.barreStrings && activeStep.barreStrings.length >= 2 && (
            <rect
              x={fretCenterX(activeStep.fret) - 7}
              y={stringY(Math.min(...activeStep.barreStrings) as 1 | 2 | 3 | 4 | 5 | 6) - 6}
              width={14}
              height={
                (Math.max(...activeStep.barreStrings) -
                  Math.min(...activeStep.barreStrings)) *
                  stringGap +
                12
              }
              rx={7}
              fill="var(--svg-accent-strong)"
              fillOpacity={0.28}
              stroke="var(--svg-accent-strong)"
              strokeOpacity={0.65}
              strokeWidth={1.2}
            />
          )}

          {/* Pontos de fundo do padrão */}
          {backgroundDots.map((dot) => {
            const isCurrent =
              dot.string === activeStep.string && dot.fret === activeStep.fret;
            if (isCurrent) return null;
            return (
              <circle
                key={`bg-${dot.string}-${dot.fret}`}
                cx={fretCenterX(dot.fret)}
                cy={stringY(dot.string)}
                r={5.5}
                fill="var(--svg-dot-bg)"
                stroke="var(--svg-dot-stroke)"
                strokeWidth="1"
              />
            );
          })}

          {/* Ponto ativo em destaque */}
          {activeStep.fret === 0 ? (
            <circle
              cx={leftPad - 10}
              cy={stringY(activeStep.string)}
              r={6.5}
              fill="var(--bg-page)"
              stroke="var(--svg-accent)"
              strokeWidth="2.5"
            />
          ) : (
            <g>
              <circle
                cx={fretCenterX(activeStep.fret)}
                cy={stringY(activeStep.string)}
                r={9}
                fill={
                  isKidsMode && activeStep.finger > 0
                    ? (KIDS_FINGER_COLORS[activeStep.finger] ??
                      'var(--svg-accent)')
                    : 'var(--svg-accent)'
                }
              />
              <text
                x={fretCenterX(activeStep.fret)}
                y={stringY(activeStep.string) + 3.5}
                textAnchor="middle"
                fill={
                  isKidsMode && activeStep.finger > 0
                    ? '#FFFFFF'
                    : 'var(--svg-on-accent)'
                }
                fontSize="10.5"
                fontWeight="800"
                fontFamily="ui-sans-serif, system-ui, sans-serif"
              >
                {activeStep.finger > 0 ? activeStep.finger : '0'}
              </text>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
