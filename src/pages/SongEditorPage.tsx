import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Download,
  Eye,
  FileCode2,
  Link2,
  Loader2,
  Save,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { ChordSheetRenderer } from '../components/ChordSheetRenderer';
import { getStoredDefaultFontSize } from '../hooks/usePreferences';
import { convertChordsOverWordsToChordPro } from '../lib/chordpro';
import { importFromCifraClub } from '../services/cifraclubService';
import {
  createSong,
  deleteSong,
  getCachedSongById,
  getCachedSongs,
  getSong,
  listSongs,
  updateSong,
} from '../services/songsService';
import type { Song, SongStatus } from '../types/song';

interface SongEditorPageProps {
  userId: string;
}

interface ImportBanner {
  tone: 'simplified' | 'original';
  text: string;
}

const SAMPLE_PLACEHOLDER = `{c: Intro}
[Em] [C] [G] [D]

{c: Estrofe}
[Em]Cole aqui sua cifra em [C]ChordPro
Ou cole acordes [G]acima da letra e toque em [D]"Converter cifra colada → ChordPro"`;

function normalizeForDuplicateCheck(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function SongEditorPage({ userId }: SongEditorPageProps) {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [convertedNotice, setConvertedNotice] = useState(false);

  const [importUrl, setImportUrl] = useState('');
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importBanner, setImportBanner] = useState<ImportBanner | null>(null);
  const [duplicateSong, setDuplicateSong] = useState<Song | null>(null);

  const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit');

  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [originalKey, setOriginalKey] = useState('');
  const [capo, setCapo] = useState(0);
  const [bpm, setBpm] = useState('');
  const [strummingPattern, setStrummingPattern] = useState('');
  const [status, setStatus] = useState<SongStatus>('learning');
  const [tagsInput, setTagsInput] = useState('');
  const [content, setContent] = useState('');

  useEffect(() => {
    if (!id) return;

    const hydrate = (song: ReturnType<typeof getCachedSongById>) => {
      if (!song) return;
      setTitle(song.title);
      setArtist(song.artist);
      setOriginalKey(song.original_key ?? '');
      setCapo(song.capo ?? 0);
      setBpm(song.bpm ? String(song.bpm) : '');
      setStrummingPattern(song.strumming_pattern ?? '');
      setStatus(song.status);
      setTagsInput((song.tags ?? []).join(', '));
      setContent(song.content);
    };

    const cached = getCachedSongById(userId, id);
    if (cached) {
      hydrate(cached);
      setLoading(false);
    }

    let active = true;
    getSong(userId, id).then((res) => {
      if (!active) return;
      if (res.song) {
        hydrate(res.song);
      } else if (!cached) {
        setError(res.error ?? 'Música não encontrada.');
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [id, userId]);

  const checkDuplicateInRepertoire = async (
    importedTitle: string,
    importedArtist: string,
  ) => {
    let songs = getCachedSongs(userId);
    if (songs.length === 0) {
      const res = await listSongs(userId);
      songs = res.songs;
    }

    const normTitle = normalizeForDuplicateCheck(importedTitle);
    const normArtist = normalizeForDuplicateCheck(importedArtist);

    const found = songs.find(
      (s) =>
        s.id !== id &&
        normalizeForDuplicateCheck(s.title) === normTitle &&
        normalizeForDuplicateCheck(s.artist) === normArtist,
    );

    setDuplicateSong(found ?? null);
  };

  const handleImportCifraClub = async (e: FormEvent) => {
    e.preventDefault();
    if (!importUrl.trim()) {
      setImportError('Cole o link de uma música do Cifra Club.');
      return;
    }

    setImporting(true);
    setImportError(null);
    setImportBanner(null);
    setDuplicateSong(null);
    setError(null);

    try {
      const result = await importFromCifraClub(importUrl);

      setTitle(result.title);
      setArtist(result.artist);
      setOriginalKey(result.originalKey ?? '');
      setCapo(result.capo);
      setContent(result.chordPro);

      // Mescla tags sugeridas com as existentes sem duplicar
      const existingTags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const mergedTags = Array.from(
        new Set([...existingTags, ...result.suggestedTags]),
      );
      setTagsInput(mergedTags.join(', '));

      setImportBanner(
        result.isSimplified
          ? {
              tone: 'simplified',
              text: 'Versão simplificada importada do Cifra Club.',
            }
          : {
              tone: 'original',
              text: 'Versão original importada (esta música não possui versão simplificada no Cifra Club).',
            },
      );

      setActiveTab('preview');
      void checkDuplicateInRepertoire(result.title, result.artist);
    } catch (err) {
      setImportError(
        err instanceof Error
          ? err.message
          : 'Não foi possível importar a cifra do Cifra Club.',
      );
    } finally {
      setImporting(false);
    }
  };

  const handleConvert = () => {
    if (!content.trim()) return;
    try {
      const converted = convertChordsOverWordsToChordPro(content);
      setContent(converted);
      setConvertedNotice(true);
      setError(null);
      window.setTimeout(() => setConvertedNotice(false), 3000);
    } catch {
      setError('Não foi possível converter o texto. Verifique o formato colado.');
    }
  };

  const appendStrumSymbol = (symbol: string) => {
    setStrummingPattern((prev) =>
      prev.trim() ? `${prev.trim()} ${symbol}` : symbol,
    );
  };

  const parsedTags = tagsInput
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !artist.trim() || !content.trim()) {
      setError('Preencha pelo menos título, artista e a cifra.');
      return;
    }

    setSaving(true);
    setError(null);

    const parsedBpm = bpm.trim() ? Number(bpm) : null;
    if (
      parsedBpm !== null &&
      (!Number.isInteger(parsedBpm) || parsedBpm < 20 || parsedBpm > 300)
    ) {
      setError('BPM deve ser um número inteiro entre 20 e 300.');
      setSaving(false);
      return;
    }

    try {
      if (isEditing && id) {
        await updateSong(userId, id, {
          title,
          artist,
          content,
          original_key: originalKey || null,
          capo,
          bpm: parsedBpm,
          strumming_pattern: strummingPattern || null,
          status,
          tags: parsedTags,
        });
        navigate(`/songs/${id}`, { replace: true });
      } else {
        const created = await createSong(userId, {
          title,
          artist,
          content,
          original_key: originalKey || null,
          transpose_steps: 0,
          capo,
          bpm: parsedBpm,
          strumming_pattern: strummingPattern || null,
          scroll_speed: 2,
          status,
          tags: parsedTags,
        });
        navigate(`/songs/${created.id}`, { replace: true });
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao salvar a cifra.',
      );
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    setDeleting(true);
    try {
      await deleteSong(userId, id);
      navigate('/', { replace: true });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao excluir a música.',
      );
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-400">
        <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 pb-12 pt-safe">
      <header className="sticky top-0 z-20 border-b border-zinc-800/90 bg-zinc-950/95 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Voltar"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <h1 className="text-base font-bold text-zinc-100">
              {isEditing ? 'Editar cifra' : 'Nova cifra'}
            </h1>
          </div>

          <button
            type="submit"
            form="song-editor-form"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-amber-400 disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Salvar
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-5">
        {/* Card de Importação do Cifra Club (formulário independente) */}
        <section className="space-y-3 rounded-2xl border border-amber-500/25 bg-zinc-900/60 p-4">
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-amber-400" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              Importar do Cifra Club
            </h2>
          </div>

          <form
            onSubmit={handleImportCifraClub}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <input
              type="url"
              value={importUrl}
              onChange={(e) => setImportUrl(e.target.value)}
              placeholder="Cole o link da música (ex: cifraclub.com.br/artista/musica/)"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500/60 focus:outline-none"
            />
            <button
              type="submit"
              disabled={importing || !importUrl.trim()}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/25 disabled:opacity-50"
            >
              {importing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Buscando...
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" />
                  Importar
                </>
              )}
            </button>
          </form>

          {importError && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300"
            >
              {importError}
            </div>
          )}

          {importBanner && (
            <div
              className={[
                'flex items-center gap-2 rounded-xl border px-3 py-2 text-xs',
                importBanner.tone === 'simplified'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-zinc-700 bg-zinc-800/70 text-zinc-300',
              ].join(' ')}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>{importBanner.text}</span>
            </div>
          )}

          {duplicateSong && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-200">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                <span>
                  Esta música já está no seu repertório (
                  <strong>
                    {duplicateSong.title} — {duplicateSong.artist}
                  </strong>
                  ).
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  to={`/songs/${duplicateSong.id}`}
                  className="rounded-lg border border-amber-500/30 bg-zinc-950/60 px-2.5 py-1 font-medium text-amber-300 hover:bg-zinc-900"
                >
                  Abrir cifra
                </Link>
                <Link
                  to={`/songs/${duplicateSong.id}/edit`}
                  className="rounded-lg border border-amber-500/30 bg-zinc-950/60 px-2.5 py-1 font-medium text-amber-300 hover:bg-zinc-900"
                >
                  Editar existente
                </Link>
              </div>
            </div>
          )}
        </section>

        <form id="song-editor-form" onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300"
            >
              {error}
            </div>
          )}

          {/* Metadados principais */}
          <section className="space-y-3 rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label
                  htmlFor="song-title"
                  className="block text-xs font-medium text-zinc-300"
                >
                  Título *
                </label>
                <input
                  id="song-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Tempo Perdido"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500/60 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="song-artist"
                  className="block text-xs font-medium text-zinc-300"
                >
                  Artista *
                </label>
                <input
                  id="song-artist"
                  type="text"
                  required
                  value={artist}
                  onChange={(e) => setArtist(e.target.value)}
                  placeholder="Ex: Legião Urbana"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500/60 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="song-key"
                  className="block text-xs font-medium text-zinc-300"
                >
                  Tom original
                </label>
                <input
                  id="song-key"
                  type="text"
                  value={originalKey}
                  onChange={(e) => setOriginalKey(e.target.value)}
                  placeholder="Em"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500/60 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="song-capo"
                  className="block text-xs font-medium text-zinc-300"
                >
                  Capotraste
                </label>
                <input
                  id="song-capo"
                  type="number"
                  min={0}
                  max={12}
                  value={capo}
                  onChange={(e) =>
                    setCapo(Math.max(0, Math.min(12, Number(e.target.value) || 0)))
                  }
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500/60 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="song-bpm"
                  className="block text-xs font-medium text-zinc-300"
                >
                  BPM
                </label>
                <input
                  id="song-bpm"
                  type="number"
                  min={20}
                  max={300}
                  value={bpm}
                  onChange={(e) => setBpm(e.target.value)}
                  placeholder="120"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500/60 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="song-strumming"
                  className="block text-xs font-medium text-zinc-300"
                >
                  Padrão de batida
                </label>
                <div className="flex gap-1">
                  {['↓', '↑', 'x'].map((sym) => (
                    <button
                      key={sym}
                      type="button"
                      onClick={() => appendStrumSymbol(sym)}
                      className="rounded-md border border-zinc-800 bg-zinc-950 px-2 py-0.5 font-mono text-xs text-amber-300 hover:border-amber-500/40"
                    >
                      {sym}
                    </button>
                  ))}
                </div>
              </div>
              <input
                id="song-strumming"
                type="text"
                value={strummingPattern}
                onChange={(e) => setStrummingPattern(e.target.value)}
                placeholder="↓ ↓ ↑ ↑ ↓ ↑"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500/60 focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label
                  htmlFor="song-status"
                  className="block text-xs font-medium text-zinc-300"
                >
                  Status
                </label>
                <select
                  id="song-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as SongStatus)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500/60 focus:outline-none"
                >
                  <option value="learning">Aprendendo</option>
                  <option value="mastered">Dominada</option>
                  <option value="queue">Fila</option>
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="song-tags"
                  className="block text-xs font-medium text-zinc-300"
                >
                  Tags (separadas por vírgula)
                </label>
                <input
                  id="song-tags"
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="sem pestana, iniciante, mpb"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500/60 focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Editor / Preview da Cifra */}
          <section className="space-y-3 rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-950 p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('edit')}
                  className={[
                    'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition',
                    activeTab === 'edit'
                      ? 'bg-zinc-800 text-zinc-100'
                      : 'text-zinc-400 hover:text-zinc-200',
                  ].join(' ')}
                >
                  <FileCode2 className="h-3.5 w-3.5" />
                  Editor
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('preview')}
                  className={[
                    'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition',
                    activeTab === 'preview'
                      ? 'bg-amber-500 text-zinc-950'
                      : 'text-zinc-400 hover:text-zinc-200',
                  ].join(' ')}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Preview
                </button>
              </div>

              {activeTab === 'edit' && (
                <button
                  type="button"
                  onClick={handleConvert}
                  disabled={!content.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-300 transition hover:bg-amber-500/20 disabled:opacity-40"
                >
                  {convertedNotice ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Convertido!
                    </>
                  ) : (
                    <>
                      <Wand2 className="h-3.5 w-3.5" />
                      Converter cifra colada → ChordPro
                    </>
                  )}
                </button>
              )}
            </div>

            {activeTab === 'edit' ? (
              <textarea
                rows={16}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={SAMPLE_PLACEHOLDER}
                spellCheck={false}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3.5 font-mono text-sm leading-relaxed text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500/60 focus:outline-none"
              />
            ) : (
              <div className="min-h-[20rem] rounded-xl border border-zinc-800 bg-zinc-950 p-4">
                <ChordSheetRenderer
                  content={content}
                  transposeSteps={0}
                  fontSize={getStoredDefaultFontSize()}
                />
              </div>
            )}
          </section>

          {/* Zona de exclusão (apenas edição) */}
          {isEditing && (
            <div className="flex items-center justify-between rounded-2xl border border-red-500/20 bg-red-500/5 p-4">
              <div className="text-xs text-zinc-400">
                Remover esta cifra permanentemente do repertório
              </div>
              {confirmDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete()}
                    disabled={deleting}
                    className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-60"
                  >
                    {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Confirmar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Excluir
                </button>
              )}
            </div>
          )}
        </form>
      </main>
    </div>
  );
}
