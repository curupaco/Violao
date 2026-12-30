import type { PatternStep } from '../types/exercise';

interface PatternGuideProps {
  steps: PatternStep[];
  activeStepIndex: number;
  isPlaying: boolean;
}

export function PatternGuide({
  steps,
  activeStepIndex,
  isPlaying,
}: PatternGuideProps) {
  if (steps.length === 0) return null;

  const currentIdx = isPlaying ? activeStepIndex % steps.length : -1;

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-3.5">
      <div className="flex flex-wrap items-center justify-center gap-2">
        {steps.map((step, idx) => {
          const isActive = idx === currentIdx;
          const isGhost = step.symbol === '·';

          return (
            <div
              key={`${idx}-${step.symbol}`}
              className={[
                'flex min-w-[3.1rem] flex-col items-center justify-center rounded-xl border px-2.5 py-2 transition-all',
                isActive
                  ? 'scale-105 border-amber-400 bg-amber-500 text-zinc-950 shadow-lg shadow-amber-500/20'
                  : isGhost
                    ? 'border-zinc-800/60 bg-zinc-900/30 text-zinc-500'
                    : step.accent
                      ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                      : 'border-zinc-800 bg-zinc-900/80 text-zinc-200',
              ].join(' ')}
            >
              <span className="font-mono text-lg font-extrabold leading-none">
                {step.symbol}
              </span>
              {step.sublabel && (
                <span
                  className={[
                    'mt-1 text-[10px] font-medium leading-none',
                    isActive
                      ? 'text-zinc-900'
                      : isGhost
                        ? 'text-zinc-600'
                        : 'text-zinc-400',
                  ].join(' ')}
                >
                  {step.sublabel}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
