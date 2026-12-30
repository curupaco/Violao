import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import * as pdfjsLib from 'pdfjs-dist';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ArrowLeft,
  Bookmark,
  BookmarkPlus,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Loader2,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ThemeToggleButton } from '../components/ThemeToggleButton';
import { useWakeLock } from '../hooks/useWakeLock';
import { getMaterialById } from '../lib/materialsCatalog';
import {
  addMaterialBookmark,
  getCachedMaterialProgress,
  listMaterialProgress,
  removeMaterialBookmark,
  saveMaterialLastPage,
} from '../services/materialsService';
import type { MaterialBookmark } from '../types/material';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface MaterialReaderPageProps {
  userId: string;
}

const MIN_ZOOM = 0.75;
const MAX_ZOOM = 2.5;
const ZOOM_STEP = 0.25;

export function MaterialReaderPage({ userId }: MaterialReaderPageProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const material = id ? getMaterialById(id) : undefined;
  const cachedRecord = id ? getCachedMaterialProgress(userId)[id] : undefined;

  const [currentPage, setCurrentPage] = useState<number>(
    () => cachedRecord?.last_page ?? 1,
  );
  const [pageInput, setPageInput] = useState<string>(() =>
    String(cachedRecord?.last_page ?? 1),
  );
  const [numPages, setNumPages] = useState<number>(material?.pages ?? 1);
  const [zoom, setZoom] = useState<number>(1);
  const [containerWidth, setContainerWidth] = useState<number>(0);

  const [loadingPdf, setLoadingPdf] = useState<boolean>(Boolean(material));
  const [renderingPage, setRenderingPage] = useState<boolean>(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const [bookmarks, setBookmarks] = useState<MaterialBookmark[]>(
    () => cachedRecord?.bookmarks ?? [],
  );
  const [showBookmarks, setShowBookmarks] = useState<boolean>(false);
  const [bookmarkLabel, setBookmarkLabel] = useState<string>('');
  const [savingBookmark, setSavingBookmark] = useState<boolean>(false);

  const pdfDocRef = useRef<PDFDocumentProxy | null>(null);
  const renderTaskRef = useRef<RenderTask | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  // Mantém a tela acesa enquanto estuda a apostila
  useWakeLock(Boolean(material));

  // Sincroniza progresso e marcadores do Supabase em segundo plano
  useEffect(() => {
    if (!id) return;
    let active = true;

    void listMaterialProgress(userId).then(({ progressMap }) => {
      if (!active) return;
      const rec = progressMap[id];
      if (!rec) return;
      setBookmarks(rec.bookmarks);
      if (rec.last_page > 1) {
        setCurrentPage((prev) => (prev === 1 ? rec.last_page : prev));
      }
    });

    return () => {
      active = false;
    };
  }, [id, userId]);

  // Observa largura disponível para ajustar escala do PDF
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const next = Math.max(260, el.clientWidth - 16);
      setContainerWidth(next);
    };
    updateWidth();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Carrega documento PDF sob demanda
  useEffect(() => {
    if (!material) return;
    let cancelled = false;
    setLoadingPdf(true);
    setPdfError(null);

    const loadingTask = pdfjsLib.getDocument({
      url: material.filePath,
      disableAutoFetch: true,
      disableStream: false,
    });

    loadingTask.promise
      .then((doc) => {
        if (cancelled) {
          void loadingTask.destroy();
          return;
        }
        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
        setCurrentPage((prev) => Math.min(Math.max(1, prev), doc.numPages));
        setLoadingPdf(false);
      })
      .catch(() => {
        if (cancelled) return;
        setPdfError(
          'Não foi possível carregar este PDF no leitor embutido. Use "Abrir em nova aba" ou "Baixar".',
        );
        setLoadingPdf(false);
      });

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
        renderTaskRef.current = null;
      }
      if (pdfDocRef.current) {
        pdfDocRef.current = null;
      }
      void loadingTask.destroy();
    };
  }, [material]);

  // Renderiza a página atual no canvas
  useEffect(() => {
    const doc = pdfDocRef.current;
    const canvas = canvasRef.current;
    if (!doc || !canvas || loadingPdf || containerWidth <= 0) return;

    let cancelled = false;
    setRenderingPage(true);

    if (renderTaskRef.current) {
      renderTaskRef.current.cancel();
      renderTaskRef.current = null;
    }

    const safePage = Math.min(Math.max(1, currentPage), doc.numPages);

    doc
      .getPage(safePage)
      .then((page) => {
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const fitScale = Math.min(containerWidth, 860) / baseViewport.width;
        const cssScale = fitScale * zoom;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        const cssViewport = page.getViewport({ scale: cssScale });
        const renderViewport = page.getViewport({ scale: cssScale * dpr });

        canvas.width = Math.floor(renderViewport.width);
        canvas.height = Math.floor(renderViewport.height);
        canvas.style.width = `${Math.floor(cssViewport.width)}px`;
        canvas.style.height = `${Math.floor(cssViewport.height)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const task = page.render({
          canvas,
          canvasContext: ctx,
          viewport: renderViewport,
        });
        renderTaskRef.current = task;

        return task.promise;
      })
      .then(() => {
        if (!cancelled) {
          setRenderingPage(false);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const name =
          err && typeof err === 'object' && 'name' in err
            ? String((err as { name: unknown }).name)
            : '';
        if (name !== 'RenderingCancelledException') {
          setRenderingPage(false);
        }
      });

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
        renderTaskRef.current = null;
      }
    };
  }, [currentPage, zoom, containerWidth, loadingPdf]);

  // Mantém input de página sincronizado e salva última página com debounce
  useEffect(() => {
    setPageInput(String(currentPage));
    if (!id || !material) return;

    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      void saveMaterialLastPage(userId, id, currentPage);
    }, 600);

    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [currentPage, id, material, userId]);

  const goToPage = useCallback(
    (target: number) => {
      const clamped = Math.min(Math.max(1, Math.round(target)), numPages);
      setCurrentPage(clamped);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [numPages],
  );

  // Atalhos de teclado (setas esquerda/direita) no desktop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') {
        goToPage(currentPage - 1);
      } else if (e.key === 'ArrowRight') {
        goToPage(currentPage + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentPage, goToPage]);

  const handlePageInputSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number(pageInput);
    if (Number.isFinite(parsed)) {
      goToPage(parsed);
    } else {
      setPageInput(String(currentPage));
    }
  };

  const handleAddBookmark = async (e: FormEvent) => {
    e.preventDefault();
    if (!id || !bookmarkLabel.trim()) return;
    setSavingBookmark(true);
    try {
      const updatedMap = await addMaterialBookmark(
        userId,
        id,
        currentPage,
        bookmarkLabel,
      );
      setBookmarks(updatedMap[id]?.bookmarks ?? []);
      setBookmarkLabel('');
    } finally {
      setSavingBookmark(false);
    }
  };

  const handleRemoveBookmark = async (bookmarkId: string) => {
    if (!id) return;
    const updatedMap = await removeMaterialBookmark(userId, id, bookmarkId);
    setBookmarks(updatedMap[id]?.bookmarks ?? []);
  };

  if (!material) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-zinc-950 px-6 text-center">
        <p className="text-sm text-zinc-400">Apostila não encontrada.</p>
        <button
          type="button"
          onClick={() => navigate('/materials')}
          className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950"
        >
          Voltar para Materiais
        </button>
      </div>
    );
  }

  const currentPageHasBookmark = bookmarks.some((b) => b.page === currentPage);

  return (
    <div className="min-h-screen bg-zinc-950 pb-24 pt-safe">
      {/* Cabeçalho fixo */}
      <header className="sticky top-0 z-20 border-b border-zinc-800/90 bg-zinc-950/95 px-3 py-2.5 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/materials')}
              aria-label="Voltar para Materiais"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-200 transition hover:bg-zinc-800"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold text-zinc-100">
                {material.title}
              </h1>
              <p className="truncate text-[11px] text-zinc-400">
                {material.author} • p. {currentPage} / {numPages}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowBookmarks(true)}
              aria-label="Marcadores de página"
              title="Marcadores de página"
              className="relative flex h-9 items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 text-xs font-medium text-zinc-200 transition hover:border-amber-500/40 hover:text-amber-300"
            >
              <Bookmark
                className={`h-4 w-4 ${currentPageHasBookmark ? 'fill-amber-400 text-amber-400' : 'text-amber-400'}`}
              />
              {bookmarks.length > 0 && (
                <span className="font-mono text-[11px]">{bookmarks.length}</span>
              )}
            </button>

            <a
              href={material.filePath}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Abrir PDF em nova aba"
              title="Abrir em nova aba"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-200 transition hover:border-amber-500/40 hover:text-amber-300"
            >
              <ExternalLink className="h-4 w-4" />
            </a>

            <a
              href={material.filePath}
              download={material.downloadFilename}
              aria-label="Baixar PDF"
              title="Baixar PDF"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-200 transition hover:border-amber-500/40 hover:text-amber-300"
            >
              <Download className="h-4 w-4" />
            </a>

            <ThemeToggleButton />
          </div>
        </div>
      </header>

      {/* Área de renderização da página */}
      <main
        ref={containerRef}
        className="mx-auto flex max-w-4xl flex-col items-center px-2 py-4"
      >
        {loadingPdf ? (
          <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3 text-zinc-400">
            <Loader2 className="h-7 w-7 animate-spin text-amber-400" />
            <p className="text-xs">Carregando apostila...</p>
          </div>
        ) : pdfError ? (
          <div className="my-10 max-w-md space-y-4 rounded-2xl border border-red-500/30 bg-red-500/10 p-5 text-center">
            <p className="text-sm text-red-300">{pdfError}</p>
            <div className="flex justify-center gap-2">
              <a
                href={material.filePath}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-zinc-950"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Abrir em nova aba
              </a>
              <a
                href={material.filePath}
                download={material.downloadFilename}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-200"
              >
                <Download className="h-3.5 w-3.5" />
                Baixar PDF
              </a>
            </div>
          </div>
        ) : (
          <div className="relative w-full overflow-x-auto">
            <div className="mx-auto flex w-fit justify-center rounded-xl border border-zinc-800/90 bg-white shadow-xl">
              <canvas ref={canvasRef} className="block rounded-xl" />
            </div>
            {renderingPage && (
              <div className="pointer-events-none fixed top-16 right-4 z-20 flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/90 px-2.5 py-1 text-[11px] text-zinc-300 shadow">
                <Loader2 className="h-3 w-3 animate-spin text-amber-400" />
                Página {currentPage}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Barra inferior de navegação e zoom */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-800/90 bg-zinc-950/95 px-3 py-2.5 backdrop-blur-md pb-safe">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2">
          {/* Anterior / Página / Próxima */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage <= 1 || loadingPdf}
              aria-label="Página anterior"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-200 hover:bg-zinc-800 disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <form
              onSubmit={handlePageInputSubmit}
              className="flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 px-2 py-1"
            >
              <input
                type="number"
                min={1}
                max={numPages}
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value)}
                onBlur={() => {
                  const parsed = Number(pageInput);
                  if (Number.isFinite(parsed) && parsed !== currentPage) {
                    goToPage(parsed);
                  } else {
                    setPageInput(String(currentPage));
                  }
                }}
                aria-label="Número da página"
                className="w-12 bg-transparent text-center font-mono text-xs font-semibold text-zinc-100 focus:outline-none"
              />
              <span className="font-mono text-[11px] text-zinc-400">
                / {numPages}
              </span>
            </form>

            <button
              type="button"
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage >= numPages || loadingPdf}
              aria-label="Próxima página"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-200 hover:bg-zinc-800 disabled:opacity-35"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Marcador rápido + Zoom */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowBookmarks(true)}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-amber-500/40 bg-amber-500/10 px-2.5 text-xs font-medium text-amber-300 hover:bg-amber-500/20"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Marcar p. {currentPage}</span>
            </button>

            <div className="flex items-center rounded-xl border border-zinc-800 bg-zinc-900 p-0.5">
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Math.max(MIN_ZOOM, +(z - ZOOM_STEP).toFixed(2)))
                }
                disabled={zoom <= MIN_ZOOM}
                aria-label="Diminuir zoom"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-200 hover:bg-zinc-800 disabled:opacity-35"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[3rem] text-center font-mono text-[11px] font-semibold text-zinc-300">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Math.min(MAX_ZOOM, +(z + ZOOM_STEP).toFixed(2)))
                }
                disabled={zoom >= MAX_ZOOM}
                aria-label="Aumentar zoom"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-200 hover:bg-zinc-800 disabled:opacity-35"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal de marcadores */}
      {showBookmarks && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setShowBookmarks(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-4 backdrop-blur-sm sm:items-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[80vh] w-full max-w-md overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-950 p-4 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-zinc-100">
                  Marcadores da apostila
                </h2>
                <p className="text-[11px] text-zinc-400">
                  Página atual: {currentPage} de {numPages}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBookmarks(false)}
                aria-label="Fechar"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddBookmark} className="flex gap-2">
              <input
                type="text"
                value={bookmarkLabel}
                onChange={(e) => setBookmarkLabel(e.target.value)}
                placeholder={`Ex: Campo Harmônico (p. ${currentPage})`}
                className="flex-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
              />
              <button
                type="submit"
                disabled={savingBookmark || !bookmarkLabel.trim()}
                className="shrink-0 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-45"
              >
                Salvar
              </button>
            </form>

            {bookmarks.length === 0 ? (
              <p className="py-3 text-center text-xs text-zinc-500">
                Nenhum marcador salvo nesta apostila ainda.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {bookmarks.map((b) => (
                  <li
                    key={b.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        goToPage(b.page);
                        setShowBookmarks(false);
                      }}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <span className="shrink-0 rounded-md bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-300">
                        p. {b.page}
                      </span>
                      <span className="truncate text-xs font-medium text-zinc-100">
                        {b.label}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRemoveBookmark(b.id)}
                      aria-label="Remover marcador"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-500 hover:bg-red-500/10 hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
