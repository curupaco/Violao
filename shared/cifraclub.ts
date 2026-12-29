export interface CifraClubImportResult {
  title: string;
  artist: string;
  originalKey: string | null;
  capo: number;
  chordPro: string;
  isSimplified: boolean;
  isBarreFree: boolean;
  suggestedTags: string[];
  resolvedUrl: string;
}

const ALLOWED_HOSTS = new Set([
  'cifraclub.com.br',
  'www.cifraclub.com.br',
  'm.cifraclub.com.br',
]);

const IGNORED_TAIL_SEGMENTS = new Set([
  'simplificada.html',
  'imprimir.html',
  'tabs.html',
]);

const RESERVED_ROOT_SLUGS = new Set([
  'estilos',
  'mais-acessadas',
  'musicas',
  'artistas',
  'blog',
  'enviar-cifra',
  'afinador',
  'cursos',
]);

const DESKTOP_USER_AGENT =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36';

export function parseCifraClubSongUrl(rawInput: string): {
  artistSlug: string;
  songSlug: string;
  simplifiedUrl: string;
  originalUrl: string;
} {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error('Cole o link de uma música do Cifra Club.');
  }

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    throw new Error('URL inválida. Verifique o link colado.');
  }

  const hostname = parsed.hostname.toLowerCase();
  if (!ALLOWED_HOSTS.has(hostname)) {
    throw new Error(
      'Domínio não permitido. Informe um link oficial do cifraclub.com.br.',
    );
  }

  const segments = parsed.pathname
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean);

  while (
    segments.length > 0 &&
    IGNORED_TAIL_SEGMENTS.has(segments[segments.length - 1].toLowerCase())
  ) {
    segments.pop();
  }

  if (
    segments.length < 2 ||
    RESERVED_ROOT_SLUGS.has(segments[0].toLowerCase())
  ) {
    throw new Error(
      'Informe o link direto de uma música (ex: cifraclub.com.br/artista/musica/).',
    );
  }

  const artistSlug = segments[0];
  const songSlug = segments[1];

  return {
    artistSlug,
    songSlug,
    simplifiedUrl: `https://www.cifraclub.com.br/${artistSlug}/${songSlug}/simplificada.html`,
    originalUrl: `https://www.cifraclub.com.br/${artistSlug}/${songSlug}/`,
  };
}

export function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    });
}

function stripTags(html: string): string {
  return html.replace(/<[^>]*>/g, '');
}

function looksLikeChordSymbol(token: string): boolean {
  const clean = token.trim();
  if (!clean) return false;
  return /^[A-G](#|b)?(m|maj|min|dim|aug|sus|add|M|[0-9()+\-°/])*$/.test(
    clean,
  );
}

interface ChordToken {
  chord: string;
  col: number;
}

type ProcessedLine =
  | { kind: 'empty' }
  | { kind: 'section'; label: string }
  | { kind: 'chords'; tokens: ChordToken[]; suffix: string }
  | { kind: 'lyrics'; text: string };

const ASCII_TAB_LINE_REGEX =
  /^\s*[eEbBgGdDaA]\|[-0-9hHpPsSbBrRxX~/\\|()\s]+$/;

function extractChordTokensFromHtmlLine(rawLine: string): {
  tokens: ChordToken[];
  nonChordText: string;
} {
  const tokens: ChordToken[] = [];
  let plainCol = 0;
  let nonChordText = '';

  const tagOrTextRegex = /<b(?:\s[^>]*)?>([\s\S]*?)<\/b>|<[^>]*>|([^<]+)/gi;
  let match: RegExpExecArray | null;

  while ((match = tagOrTextRegex.exec(rawLine)) !== null) {
    if (match[1] !== undefined) {
      const chordText = decodeHtmlEntities(stripTags(match[1])).trim();
      const chordChars = Array.from(chordText);
      if (chordText) {
        tokens.push({ chord: chordText, col: plainCol });
      }
      plainCol += chordChars.length;
    } else if (match[2] !== undefined) {
      const plainSegment = decodeHtmlEntities(match[2]);
      nonChordText += plainSegment;
      plainCol += Array.from(plainSegment).length;
    }
  }

  return { tokens, nonChordText };
}

function isPurelyChordAnnotationText(text: string): boolean {
  const stripped = text.replace(/\(\s*\d+\s*x\s*\)/gi, '').trim();
  if (!stripped) return true;
  return /^[\s/|,\-().xX0-9]+$/.test(stripped);
}

function extractAnnotationSuffix(text: string): string {
  const repMatches = text.match(/\(\s*\d+\s*x\s*\)/gi);
  return repMatches ? repMatches.join(' ').trim() : '';
}

function mergeChordsIntoLyrics(
  tokens: ChordToken[],
  lyrics: string,
  suffix: string,
): string {
  const chars = Array.from(lyrics);
  const sorted = [...tokens].sort((a, b) => b.col - a.col);

  for (const token of sorted) {
    const tag = `[${token.chord}]`;
    if (token.col <= chars.length) {
      chars.splice(token.col, 0, tag);
    } else {
      const pad = ' '.repeat(token.col - chars.length);
      chars.push(pad + tag);
    }
  }

  const merged = chars.join('').replace(/\s+$/g, '');
  return suffix ? `${merged} ${suffix}` : merged;
}

export function convertCifraClubPreToChordPro(preHtml: string): {
  chordPro: string;
  chords: string[];
} {
  const normalized = preHtml
    .replace(/\r\n/g, '\n')
    .replace(/<span[^>]*class="[^"]*\btablatura\b[^"]*"[^>]*>[\s\S]*?<\/span>/gi, '');

  const rawLines = normalized.split('\n');
  const processed: ProcessedLine[] = [];
  const allChords: string[] = [];

  for (const rawLine of rawLines) {
    const plainLine = decodeHtmlEntities(stripTags(rawLine));
    const trimmedPlain = plainLine.trim();

    if (!trimmedPlain) {
      processed.push({ kind: 'empty' });
      continue;
    }

    if (ASCII_TAB_LINE_REGEX.test(plainLine)) {
      continue;
    }

    // Caso 1: Cabeçalho de seção puro entre colchetes, ex: [Refrão], [Primeira Parte]
    const pureBracketSection = trimmedPlain.match(/^\[([^\]]+)\]$/);
    if (pureBracketSection && !looksLikeChordSymbol(pureBracketSection[1])) {
      processed.push({
        kind: 'section',
        label: pureBracketSection[1].trim(),
      });
      continue;
    }

    // Caso 2: Cabeçalho de seção + acordes na mesma linha, ex: [Intro] <b>Em</b> <b>C</b> ou Intro: <b>Em</b>
    const inlineSectionMatch = rawLine.match(
      /^\s*(?:\[([^\]]+)\]|([A-Za-zÀ-ÿ0-9\s]{2,24}):)\s*(.*)$/i,
    );
    if (inlineSectionMatch && /<b(?:\s[^>]*)?>/i.test(inlineSectionMatch[3])) {
      const label = (inlineSectionMatch[1] ?? inlineSectionMatch[2] ?? '').trim();
      if (label && !looksLikeChordSymbol(label)) {
        processed.push({ kind: 'section', label });
        const { tokens, nonChordText } = extractChordTokensFromHtmlLine(
          inlineSectionMatch[3],
        );
        if (tokens.length > 0 && isPurelyChordAnnotationText(nonChordText)) {
          for (const t of tokens) allChords.push(t.chord);
          processed.push({
            kind: 'chords',
            tokens,
            suffix: extractAnnotationSuffix(nonChordText),
          });
          continue;
        }
      }
    }

    const { tokens, nonChordText } = extractChordTokensFromHtmlLine(rawLine);

    if (tokens.length > 0 && isPurelyChordAnnotationText(nonChordText)) {
      for (const t of tokens) allChords.push(t.chord);
      processed.push({
        kind: 'chords',
        tokens,
        suffix: extractAnnotationSuffix(nonChordText),
      });
    } else {
      processed.push({
        kind: 'lyrics',
        text: plainLine.replace(/\s+$/g, ''),
      });
    }
  }

  const outputLines: string[] = [];

  for (let i = 0; i < processed.length; i++) {
    const current = processed[i];

    if (current.kind === 'empty') {
      outputLines.push('');
      continue;
    }

    if (current.kind === 'section') {
      outputLines.push(`{c: ${current.label}}`);
      continue;
    }

    if (current.kind === 'lyrics') {
      outputLines.push(current.text);
      continue;
    }

    // current.kind === 'chords'
    const next = processed[i + 1];
    if (next && next.kind === 'lyrics') {
      outputLines.push(
        mergeChordsIntoLyrics(current.tokens, next.text, current.suffix),
      );
      i++; // consome a linha de letra pareada
    } else {
      const chordOnly = current.tokens.map((t) => `[${t.chord}]`).join(' ');
      outputLines.push(
        current.suffix ? `${chordOnly} ${current.suffix}` : chordOnly,
      );
    }
  }

  // Colapsa sequências longas de linhas vazias em no máximo 1 linha em branco
  const collapsed: string[] = [];
  let consecutiveEmpty = 0;
  for (const line of outputLines) {
    if (line === '') {
      consecutiveEmpty++;
      if (consecutiveEmpty <= 1) {
        collapsed.push(line);
      }
    } else {
      consecutiveEmpty = 0;
      collapsed.push(line);
    }
  }

  return {
    chordPro: collapsed.join('\n').trim(),
    chords: allChords,
  };
}

export function isChordBarreFree(chordSymbol: string): boolean {
  const mainPart = chordSymbol.split('/')[0]?.trim() ?? '';
  const match = mainPart.match(/^([A-G])([#b]?)(.*)$/);
  if (!match) return true;

  const [, root, accidental, suffix] = match;
  if (accidental === '#' || accidental === 'b') {
    return false;
  }

  if (root === 'F') {
    return /^(7M|maj7)/i.test(suffix);
  }

  if (root === 'B') {
    return suffix === '7';
  }

  if ((root === 'C' || root === 'G') && /^m(?!aj)/i.test(suffix)) {
    return false;
  }

  return true;
}

export function areAllChordsBarreFree(chords: string[]): boolean {
  return chords.length > 0 && chords.every(isChordBarreFree);
}

function slugToTitle(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function extractCifraClubFromHtml(
  html: string,
  meta: {
    isSimplified: boolean;
    resolvedUrl: string;
    artistSlug: string;
    songSlug: string;
  },
): CifraClubImportResult {
  const preMatch = html.match(/<pre[^>]*>([\s\S]*?)<\/pre>/i);
  if (!preMatch) {
    throw new Error(
      'Não foi possível encontrar a cifra nesta página do Cifra Club.',
    );
  }

  const ogTitleMatch = html.match(
    /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i,
  );
  const ogTitle = ogTitleMatch ? decodeHtmlEntities(ogTitleMatch[1]) : '';
  const ogParts = ogTitle.split(' - ').map((p) => p.trim());

  const t1Match = html.match(
    /<h1[^>]*class=["'][^"']*\bt1\b[^"']*["'][^>]*>([\s\S]*?)<\/h1>/i,
  );
  const title =
    (t1Match ? decodeHtmlEntities(stripTags(t1Match[1])).trim() : '') ||
    ogParts[0] ||
    slugToTitle(meta.songSlug);

  const t3Match = html.match(
    /<h[23][^>]*class=["'][^"']*\bt3\b[^"']*["'][^>]*>([\s\S]*?)<\/h[23]>/i,
  );
  const artist =
    (t3Match ? decodeHtmlEntities(stripTags(t3Match[1])).trim() : '') ||
    (ogParts.length >= 2 ? ogParts[1] : '') ||
    slugToTitle(meta.artistSlug);

  const tomAnchorMatch =
    html.match(/id=["']cifra_tom["'][\s\S]*?<a[^>]*>([^<]+)<\/a>/i) ??
    html.match(/Tom:\s*(?:<[^>]+>)*\s*([A-G][#b]?m?(?:7M|7)?)/i);
  const originalKey = tomAnchorMatch
    ? decodeHtmlEntities(tomAnchorMatch[1]).trim() || null
    : null;

  const capoMatch =
    html.match(/id=["']cifra_capo["'][\s\S]*?(\d+)\s*ª?\s*casa/i) ??
    html.match(/Capotraste[\s\S]{0,80}?(\d+)\s*ª?\s*casa/i);
  const rawCapo = capoMatch ? Number(capoMatch[1]) : 0;
  const capo =
    Number.isInteger(rawCapo) && rawCapo >= 0 && rawCapo <= 12 ? rawCapo : 0;

  const { chordPro, chords } = convertCifraClubPreToChordPro(preMatch[1]);
  const isBarreFree = areAllChordsBarreFree(chords);

  const suggestedTags: string[] = [];
  if (meta.isSimplified) {
    suggestedTags.push('simplificada');
  }
  if (isBarreFree) {
    suggestedTags.push('sem pestana');
  }

  return {
    title,
    artist,
    originalKey,
    capo,
    chordPro,
    isSimplified: meta.isSimplified,
    isBarreFree,
    suggestedTags,
    resolvedUrl: meta.resolvedUrl,
  };
}

export async function fetchAndExtractCifraClub(
  rawUrl: string,
): Promise<CifraClubImportResult> {
  const { artistSlug, songSlug, simplifiedUrl, originalUrl } =
    parseCifraClubSongUrl(rawUrl);

  const headers: Record<string, string> = {
    'User-Agent': DESKTOP_USER_AGENT,
    Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
  };

  try {
    const simplifiedRes = await fetch(simplifiedUrl, {
      redirect: 'follow',
      headers,
    });

    if (simplifiedRes.ok) {
      const html = await simplifiedRes.text();
      if (/<pre[\s>]/i.test(html)) {
        const resolvedUrl = simplifiedRes.url || simplifiedUrl;
        const stillSimplified = resolvedUrl
          .toLowerCase()
          .includes('simplificada');
        return extractCifraClubFromHtml(html, {
          isSimplified: stillSimplified,
          resolvedUrl,
          artistSlug,
          songSlug,
        });
      }
    }
  } catch {
    // Tenta a URL original abaixo caso a requisição simplificada falhe
  }

  const origRes = await fetch(originalUrl, {
    redirect: 'follow',
    headers,
  });

  if (!origRes.ok) {
    throw new Error(
      'Página não encontrada no Cifra Club (verifique o link colado).',
    );
  }

  const origHtml = await origRes.text();
  return extractCifraClubFromHtml(origHtml, {
    isSimplified: false,
    resolvedUrl: origRes.url || originalUrl,
    artistSlug,
    songSlug,
  });
}

export async function verifySupabaseToken(
  authHeader: string | null | undefined,
  supabaseUrl: string | undefined,
  supabaseAnonKey: string | undefined,
): Promise<boolean> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return false;
  }
  if (!supabaseUrl || !supabaseAnonKey) {
    return false;
  }

  try {
    const res = await fetch(`${supabaseUrl.replace(/\/$/, '')}/auth/v1/user`, {
      method: 'GET',
      headers: {
        Authorization: authHeader,
        apikey: supabaseAnonKey,
      },
    });
    return res.ok;
  } catch {
    return false;
  }
}
