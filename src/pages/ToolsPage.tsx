import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Gauge, Radio } from 'lucide-react';
import { BottomNav } from '../components/BottomNav';
import { ThemeToggleButton } from '../components/ThemeToggleButton';
import { useTheme } from '../hooks/useTheme';
import { MetronomePage } from './MetronomePage';
import { TunerPage } from './TunerPage';

type ToolTab = 'tuner' | 'metronome';

const LAST_TOOL_KEY = 'violao:last_tool';

interface ToolsPageProps {
  userId?: string;
}

function getStoredTool(): ToolTab {
  try {
    const raw = localStorage.getItem(LAST_TOOL_KEY);
    if (raw === 'tuner' || raw === 'metronome') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'tuner';
}

export function ToolsPage({ userId }: ToolsPageProps = {}) {
  const { isKidsMode } = useTheme();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryTab = searchParams.get('tab');

  const [activeTool, setActiveTool] = useState<ToolTab>(() => {
    if (queryTab === 'tuner' || queryTab === 'metronome') {
      return queryTab;
    }
    return getStoredTool();
  });

  useEffect(() => {
    if (queryTab === 'tuner' || queryTab === 'metronome') {
      setActiveTool(queryTab);
    }
  }, [queryTab]);

  useEffect(() => {
    try {
      localStorage.setItem(LAST_TOOL_KEY, activeTool);
    } catch {
      // ignore storage errors
    }
  }, [activeTool]);

  const selectTool = (tool: ToolTab) => {
    setActiveTool(tool);
    if (searchParams.has('tab')) {
      setSearchParams({}, { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 pb-28 pt-safe">
      <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-zinc-950/95 px-4 pt-3.5 pb-3 backdrop-blur-md">
        <div className="mx-auto max-w-2xl space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="text-lg font-bold tracking-tight text-zinc-100">
                Ferramentas
              </h1>
              <p className="text-xs text-zinc-400">
                {activeTool === 'tuner'
                  ? isKidsMode
                    ? 'Vamos acordar e afinar o violão com o Flyn!'
                    : 'Afinador cromático e por corda'
                  : isKidsMode
                    ? 'Toque no ritmo junto com o Flyn!'
                    : 'Metrônomo com compasso e Tap Tempo'}
              </p>
            </div>

            <ThemeToggleButton />
          </div>

          <div className="grid grid-cols-2 rounded-xl border border-zinc-800 bg-zinc-900 p-1">
            <button
              type="button"
              onClick={() => selectTool('tuner')}
              className={[
                'inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition',
                activeTool === 'tuner'
                  ? 'bg-amber-500 text-zinc-950'
                  : 'text-zinc-400 hover:text-zinc-200',
              ].join(' ')}
            >
              <Radio className="h-3.5 w-3.5" />
              {isKidsMode ? 'Acordar o Violão' : 'Afinador'}
            </button>
            <button
              type="button"
              onClick={() => selectTool('metronome')}
              className={[
                'inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition',
                activeTool === 'metronome'
                  ? 'bg-amber-500 text-zinc-950'
                  : 'text-zinc-400 hover:text-zinc-200',
              ].join(' ')}
            >
              <Gauge className="h-3.5 w-3.5" />
              {isKidsMode ? 'Ritmo' : 'Metrônomo'}
            </button>
          </div>
        </div>
      </header>

      {activeTool === 'tuner' ? (
        <TunerPage embedded userId={userId} />
      ) : (
        <MetronomePage embedded />
      )}

      <BottomNav />
    </div>
  );
}
