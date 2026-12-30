import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Bookmark,
  Download,
  ExternalLink,
  FileText,
  Search,
  WifiOff,
  X,
} from 'lucide-react';
import { BottomNav } from '../components/BottomNav';
import { ThemeToggleButton } from '../components/ThemeToggleButton';
import {
  MATERIAL_CATEGORY_LABELS,
  MATERIAL_CATEGORY_ORDER,
  MATERIALS,
} from '../lib/materialsCatalog';
import {
  getCachedMaterialProgress,
  listMaterialProgress,
} from '../services/materialsService';
import type {
  MaterialCategory,
  MaterialProgressRecord,
} from '../types/material';

interface MaterialsPageProps {
  userId: string;
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function MaterialsPage({ userId }: MaterialsPageProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<
    MaterialCategory | 'all'
  >('all');
  const [progressMap, setProgressMap] = useState<
    Record<string, MaterialProgressRecord>
  >(() => getCachedMaterialProgress(userId));
  const [fromCache, setFromCache] = useState(false);

  useEffect(() => {
    let active = true;
    void listMaterialProgress(userId).then((res) => {
      if (!active) return;
      setProgressMap(res.progressMap);
      setFromCache(res.fromCache);
    });
    return () => {
      active = false;
    };
  }, [userId]);

  const filteredMaterials = useMemo(() => {
    const q = normalizeText(query.trim());
    return MATERIALS.filter((m) => {
      if (categoryFilter !== 'all' && m.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = normalizeText(
        `${m.title} ${m.author} ${m.description} ${m.topics.join(' ')}`,
      );
      return haystack.includes(q);
    });
  }, [query, categoryFilter]);

  return (
    <div className="min-h-screen bg-zinc-950 pb-28 pt-safe">
      <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-zinc-950/95 px-4 pt-3.5 pb-3 backdrop-blur-md">
        <div className="mx-auto max-w-2xl space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-bold tracking-tight text-zinc-100">
                Materiais
              </h1>
              <p className="text-xs text-zinc-400">
                {MATERIALS.length} apostilas e manuais de apoio
              </p>
            </div>

            <div className="flex items-center gap-2">
              {fromCache && (
                <span
                  title="Marcadores em cache local"
                  className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300"
                >
                  <WifiOff className="h-3 w-3" />
                  Local
                </span>
              )}
              <ThemeToggleButton />
            </div>
          </div>

          {/* Busca instantânea */}
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar apostila, autor ou assunto (ex: CAGED, pestana)..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2.5 pr-9 pl-10 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Limpar busca"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-zinc-500 hover:text-zinc-300"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Filtros por categoria */}
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={[
                'shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition',
                categoryFilter === 'all'
                  ? 'border-amber-500/60 bg-amber-500 text-zinc-950'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200',
              ].join(' ')}
            >
              Todas ({MATERIALS.length})
            </button>
            {MATERIAL_CATEGORY_ORDER.map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={[
                    'shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition',
                    active
                      ? 'border-amber-500/60 bg-amber-500 text-zinc-950'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200',
                  ].join(' ')}
                >
                  {MATERIAL_CATEGORY_LABELS[cat]}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-3 px-4 py-4">
        {filteredMaterials.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 px-6 py-12 text-center space-y-2">
            <FileText className="mx-auto h-8 w-8 text-zinc-600" />
            <p className="text-sm font-medium text-zinc-300">
              Nenhuma apostila encontrada
            </p>
            <p className="text-xs text-zinc-500">
              Tente outro termo ou limpe o filtro de categoria.
            </p>
          </div>
        ) : (
          filteredMaterials.map((m) => {
            const prog = progressMap[m.id];
            const lastPage = prog?.last_page ?? 1;
            const bookmarksCount = prog?.bookmarks.length ?? 0;

            return (
              <article
                key={m.id}
                className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                    {MATERIAL_CATEGORY_LABELS[m.category]}
                  </span>
                  <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                    <span>{m.pages} págs</span>
                    <span>•</span>
                    <span>{m.fileSizeLabel}</span>
                    {m.isScanned && (
                      <>
                        <span>•</span>
                        <span className="rounded bg-zinc-800 px-1.5 py-px text-[10px] text-zinc-300">
                          Digitalizada
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div>
                  <h2 className="text-sm font-bold text-zinc-100">
                    {String(m.order).padStart(2, '0')}. {m.title}
                  </h2>
                  <p className="text-xs font-medium text-zinc-400">
                    {m.author}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
                    {m.description}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {m.topics.map((topic) => (
                    <span
                      key={topic}
                      className="rounded-md border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-[10px] text-zinc-400"
                    >
                      {topic}
                    </span>
                  ))}
                </div>

                {(lastPage > 1 || bookmarksCount > 0) && (
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    {lastPage > 1 && (
                      <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-medium text-emerald-300">
                        Parou na pág. {lastPage}
                      </span>
                    )}
                    {bookmarksCount > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-medium text-amber-300">
                        <Bookmark className="h-3 w-3" />
                        {bookmarksCount}{' '}
                        {bookmarksCount === 1 ? 'marcador' : 'marcadores'}
                      </span>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Link
                    to={`/materials/${m.id}`}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-zinc-950 transition hover:bg-amber-400"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    {lastPage > 1 ? `Continuar (p. ${lastPage})` : 'Abrir'}
                  </Link>

                  <a
                    href={m.filePath}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-zinc-100"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Nova aba
                  </a>

                  <a
                    href={m.filePath}
                    download={m.downloadFilename}
                    className="inline-flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-zinc-100"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Baixar
                  </a>
                </div>
              </article>
            );
          })
        )}
      </main>

      <BottomNav />
    </div>
  );
}
