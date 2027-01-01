import { useState } from 'react';
import { Download, LogOut, Minus, Moon, Plus, Sparkles, Sun, Type, User } from 'lucide-react';
import { BottomNav } from '../components/BottomNav';
import { ChordSheetRenderer } from '../components/ChordSheetRenderer';
import { FlynMascot } from '../components/FlynMascot';
import { ThemeToggleButton } from '../components/ThemeToggleButton';
import {
  MAX_FONT_SIZE,
  MIN_FONT_SIZE,
  useDefaultFontSize,
} from '../hooks/usePreferences';
import { useTheme } from '../hooks/useTheme';
import { saveKidsModePreference } from '../services/kidsService';
import {
  exportSongsAsJson,
  getCachedSongs,
  listSongs,
} from '../services/songsService';

interface SettingsPageProps {
  userId: string;
  userEmail: string | undefined;
  onSignOut: () => Promise<void>;
}

const PREVIEW_SNIPPET = '[Em]Todos os [C]dias quando [G]acordo [D]';

export function SettingsPage({
  userId,
  userEmail,
  onSignOut,
}: SettingsPageProps) {
  const { defaultFontSize, updateDefaultFontSize } = useDefaultFontSize();
  const { theme, isKidsMode, setTheme } = useTheme();
  const [exporting, setExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [savingKids, setSavingKids] = useState(false);

  const handleToggleKidsMode = async () => {
    setSavingKids(true);
    try {
      await saveKidsModePreference(userId, !isKidsMode);
    } finally {
      setSavingKids(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    setExportMessage(null);
    try {
      const result = await listSongs(userId);
      const songs = result.songs.length > 0 ? result.songs : getCachedSongs(userId);
      exportSongsAsJson(songs);
      setExportMessage(
        `Backup exportado (${songs.length} ${songs.length === 1 ? 'música' : 'músicas'}).`,
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 pb-28 pt-safe">
      <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-zinc-950/95 px-4 py-3.5 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <h1 className="text-lg font-bold tracking-tight text-zinc-100">
            Configurações
          </h1>
          <ThemeToggleButton />
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 py-5">
        {/* Conta */}
        <section className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <User className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-zinc-400">Conectado como</p>
              <p className="truncate text-sm font-medium text-zinc-100">
                {userEmail ?? 'Usuário'}
              </p>
            </div>
          </div>
        </section>

        {/* Modo Kids (com o Flyn) */}
        <section className="rounded-2xl border border-amber-500/35 bg-zinc-900/60 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <FlynMascot mood={isKidsMode ? 'happy' : 'idle'} size="sm" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                  <h2 className="text-sm font-bold text-zinc-100">
                    Modo Kids (com o Flyn)
                  </h2>
                </div>
                <p className="mt-0.5 text-xs text-zinc-400">
                  {isKidsMode
                    ? 'Ativo: cores do Flyn, dedos coloridos e Missão do Dia.'
                    : 'Interface lúdica para crianças com o mascote Flyn.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={isKidsMode}
              aria-label="Alternar Modo Kids"
              disabled={savingKids}
              onClick={() => void handleToggleKidsMode()}
              className={[
                'relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors',
                isKidsMode
                  ? 'border-amber-500 bg-amber-500'
                  : 'border-zinc-700 bg-zinc-800',
              ].join(' ')}
            >
              <span
                className={[
                  'inline-block h-5 w-5 rounded-full bg-white shadow transition-transform',
                  isKidsMode ? 'translate-x-6' : 'translate-x-1',
                ].join(' ')}
              />
            </button>
          </div>
        </section>

        {/* Aparência (modo adulto) */}
        {!isKidsMode && (
          <section className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-4">
            <div className="flex items-center gap-2">
              {theme === 'dark' ? (
                <Moon className="h-4 w-4 text-amber-400" />
              ) : (
                <Sun className="h-4 w-4 text-amber-400" />
              )}
              <h2 className="text-sm font-semibold text-zinc-100">
                Aparência
              </h2>
            </div>

            <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-950 p-1">
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={[
                  'rounded-lg px-3 py-1 text-xs font-medium transition',
                  theme === 'dark'
                    ? 'bg-amber-500 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-200',
                ].join(' ')}
              >
                Escuro
              </button>
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={[
                  'rounded-lg px-3 py-1 text-xs font-medium transition',
                  theme === 'light'
                    ? 'bg-amber-500 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-200',
                ].join(' ')}
              >
                Claro
              </button>
            </div>
          </section>
        )}

        {/* Tamanho padrão da fonte */}
        <section className="space-y-3 rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Type className="h-4 w-4 text-amber-400" />
              <h2 className="text-sm font-semibold text-zinc-100">
                Tamanho padrão da fonte
              </h2>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => updateDefaultFontSize(defaultFontSize - 1)}
                disabled={defaultFontSize <= MIN_FONT_SIZE}
                aria-label="Diminuir fonte padrão"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-200 hover:bg-zinc-800 disabled:opacity-40"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[3rem] text-center font-mono text-xs font-semibold text-amber-300">
                {defaultFontSize}px
              </span>
              <button
                type="button"
                onClick={() => updateDefaultFontSize(defaultFontSize + 1)}
                disabled={defaultFontSize >= MAX_FONT_SIZE}
                aria-label="Aumentar fonte padrão"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-200 hover:bg-zinc-800 disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5">
            <ChordSheetRenderer
              content={PREVIEW_SNIPPET}
              fontSize={defaultFontSize}
            />
          </div>
        </section>

        {/* Backup JSON */}
        <section className="space-y-3 rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-4">
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              Backup local do repertório
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Exporta todas as suas cifras e metadados em um arquivo{' '}
              <code className="text-zinc-300">.json</code>.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleExport()}
            disabled={exporting}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800 py-2.5 text-sm font-medium text-zinc-100 transition hover:bg-zinc-700 disabled:opacity-60"
          >
            <Download className="h-4 w-4 text-amber-400" />
            {exporting ? 'Exportando...' : 'Exportar repertório (.json)'}
          </button>

          {exportMessage && (
            <p className="text-center text-xs text-emerald-400">
              {exportMessage}
            </p>
          )}
        </section>

        {/* Logout */}
        <button
          type="button"
          onClick={() => void onSignOut()}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-red-500/30 bg-red-500/10 py-3 text-sm font-semibold text-red-300 transition hover:bg-red-500/15"
        >
          <LogOut className="h-4 w-4" />
          Sair da conta
        </button>
      </main>

      <BottomNav />
    </div>
  );
}
