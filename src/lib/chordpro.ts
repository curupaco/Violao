import ChordSheetJS from 'chordsheetjs';

export interface ParsedChordPair {
  chord: string;
  lyrics: string;
}

export type ParsedLine =
  | { type: 'empty' }
  | { type: 'section'; label: string }
  | { type: 'chords'; pairs: ParsedChordPair[]; hasChords: boolean };

export interface ExtractedCifraData {
  title: string | null;
  artist: string | null;
  originalKey: string | null;
  capo: number | null;
  bpm: number | null;
  strummingPattern: string | null;
  chordPro: string;
}

export const DEFAULT_STRUMMING_PATTERN = '↓ ↓ ↑ ↑ ↓ ↑';

const IGNORED_TAGS = new Set([
  'title',
  't',
  'subtitle',
  'st',
  'artist',
  'key',
  'capo',
  'tempo',
  'time',
  'end_of_chorus',
  'eoc',
  'end_of_verse',
  'eov',
  'end_of_bridge',
  'eob',
  'end_of_tab',
  'eot',
]);

const SECTION_TAG_DEFAULTS: Record<string, string> = {
  start_of_chorus: 'Refrão',
  soc: 'Refrão',
  start_of_verse: 'Estrofe',
  sov: 'Estrofe',
  start_of_bridge: 'Ponte',
  sob: 'Ponte',
  start_of_tab: 'Tablatura',
  sot: 'Tablatura',
};

const CHORD_TOKEN_REGEX =
  /^[A-G][#b♯♭]?(?:maj|min|dim|aug|sus|add|m|M|°|º|ø|\+|-)?(?:[0-9]{1,2}(?:\/[0-9]{1,2})?)?(?:maj|min|dim|aug|sus|add|m|M|°|º|ø|\+|-|[#b♯♭][0-9]{1,2}|[0-9]{1,2}|\([#b♯♭+\-0-9a-zA-Z/°º]+\))*(?:\/[A-G][#b♯♭]?)?$/;

const CHORD_LINE_AUX_REGEX = /^(?:\||\/|-|,|~|\(|\)|\.{2,}|\(?\d+x\)?|x\d+)$/i;
const ASCII_TAB_LINE_REGEX = /^\s*[eEbBgGdDaA]\|/;

const UI_NOISE_LINES = new Set([
  'principal',
  'simplificada',
  'letra',
  'tabs pro',
  'mais',
  'rolagem',
  'dividir em colunas',
  'diagramas',
]);

function sanitizeRawText(text: string): string {
  return text
    .replace(/\r\n|\r|\u000B|\u000C|\u2028|\u2029/g, '\n')
    .replace(/[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g, ' ')
    .replace(/[\u200B-\u200F\u2060\uFEFF\u00AD\u034F]/g, '');
}

/**
 * Remove blocos de CSS inline colados ao copiar cifras de páginas web/impressão,
 * preservando diretivas ChordPro como {c: Refrão}.
 */
export function stripInlineCssJunk(text: string): string {
  const sanitized = sanitizeRawText(text);
  const cleaned = sanitized.replace(
    /(?:^|\s)[a-zA-Z0-9_.,#*:>\s-]+\{[^{}]*(?:!important|color:|background:|margin:|padding:|font-weight:|text-decoration:|mso-)[^{}]*\}/gi,
    '\n',
  );
  return cleaned
    .split('\n')
    .map((line) => line.replace(/^\s+/, (ws) => (line.trim() ? ws : '')))
    .join('\n')
    .replace(/^\n+/, '');
}

/**
 * Valida se um token é um acorde musical real (ex: Em, G, Dsus4, A7/C#, F#m7(b5)),
 * evitando confundir cabeçalhos de seção como [Intro], [Refrão] ou [Primeira Parte].
 */
export function isValidChordToken(token: string): boolean {
  const clean = token.trim();
  if (!clean) return false;
  return CHORD_TOKEN_REGEX.test(clean);
}

function stripOuterParens(token: string): string {
  return token.replace(/^\(+/, '').replace(/\)+$/, '');
}

function isBracketContentChordList(content: string): boolean {
  const tokens = content.trim().split(/\s+/).filter(Boolean);
  return tokens.length > 0 && tokens.every((t) => isValidChordToken(t));
}

function convertBracketSectionsToComments(text: string): string {
  const lines = text.split('\n');
  const out: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();

    // Linha inteira entre colchetes: [Intro], [Primeira Parte], [Refrão], etc.
    const fullMatch = trimmed.match(/^\[([^\]]+)\]$/);
    if (fullMatch) {
      const inner = fullMatch[1].trim();
      if (inner && !isBracketContentChordList(inner)) {
        out.push(`{c: ${inner}}`);
        continue;
      }
    }

    // Cabeçalho no início seguido de acordes/conteúdo na mesma linha: [Intro] Em G D A
    const prefixMatch = line.match(/^\s*\[([^\]]+)\]\s+(.+)$/);
    if (prefixMatch) {
      const inner = prefixMatch[1].trim();
      const rest = prefixMatch[2];
      if (inner && !isBracketContentChordList(inner)) {
        out.push(`{c: ${inner}}`);
        out.push(rest);
        continue;
      }
    }

    out.push(line);
  }

  return out.join('\n');
}

function isChordOnlyLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) return false;
  if (ASCII_TAB_LINE_REGEX.test(line)) return false;

  const tokens = trimmed.split(/\s+/);
  let chordCount = 0;

  for (const token of tokens) {
    const core = stripOuterParens(token);
    if (core && isValidChordToken(core)) {
      chordCount++;
    } else if (!CHORD_LINE_AUX_REGEX.test(token)) {
      return false;
    }
  }

  return chordCount > 0;
}

function mergeChordLineIntoLyrics(chordLine: string, lyricsLine: string): string {
  const expandedChordLine = chordLine.replace(/\t/g, '    ');
  const chordTokens: Array<{ chord: string; col: number }> = [];
  const regex = /\S+/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(expandedChordLine)) !== null) {
    const core = stripOuterParens(match[0]);
    if (core && isValidChordToken(core)) {
      let col = match.index;
      // Evita que um espaço inicial antes do primeiro acorde quebre a 1ª palavra (ex: " Em" + "De repente")
      if (
        col === 1 &&
        chordTokens.length === 0 &&
        lyricsLine.length >= 2 &&
        /\S/.test(lyricsLine[0]) &&
        /\S/.test(lyricsLine[1])
      ) {
        col = 0;
      }
      chordTokens.push({ chord: core, col });
    }
  }

  const chars = Array.from(lyricsLine);
  for (let i = chordTokens.length - 1; i >= 0; i--) {
    const { chord, col } = chordTokens[i];
    const tag = `[${chord}]`;
    if (col <= chars.length) {
      chars.splice(col, 0, tag);
    } else {
      chars.push(' '.repeat(col - chars.length) + tag);
    }
  }

  const trailingAux: string[] = [];
  for (const token of chordLine.trim().split(/\s+/)) {
    const core = stripOuterParens(token);
    if (
      (!core || !isValidChordToken(core)) &&
      CHORD_LINE_AUX_REGEX.test(token) &&
      /^\(?\d+x\)?$/i.test(token)
    ) {
      trailingAux.push(token);
    }
  }

  const merged = chars.join('').replace(/\s+$/g, '');
  return trailingAux.length > 0 ? `${merged} ${trailingAux.join(' ')}` : merged;
}

function formatChordOnlyLine(chordLine: string): string {
  const trimmed = chordLine.trim();
  const inner =
    trimmed.startsWith('(') && trimmed.endsWith(')')
      ? trimmed.slice(1, -1).trim()
      : trimmed;

  const tokens = inner.split(/\s+/).filter(Boolean);
  return tokens
    .map((token) => {
      const core = stripOuterParens(token);
      return core && isValidChordToken(core) ? `[${core}]` : token;
    })
    .join(' ');
}

function lineHasValidChordProTag(line: string): boolean {
  const regex = /\[([^\]]+)\]/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(line)) !== null) {
    if (isValidChordToken(match[1])) {
      return true;
    }
  }
  return false;
}

function cleanMetadataText(value: string): string {
  return value
    .replace(/\(\s*cifra\s+verificada\s*\)/gi, ' ')
    .replace(/\bcifra\s+verificada\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitGluedTitleAndArtist(rawTitle: string): {
  title: string;
  artist: string | null;
} {
  // Caso 1: marcador "(Cifra verificada)" separando título e artista
  if (/\bcifra\s+verificada\b/i.test(rawTitle)) {
    const parts = rawTitle
      .split(/\s*\(?\s*cifra\s+verificada\s*\)?\s*/i)
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length >= 2) {
      return {
        title: parts[0],
        artist: parts.slice(1).join(' '),
      };
    }
    if (parts.length === 1) {
      return { title: parts[0], artist: null };
    }
  }

  // Caso 2: título e artista grudados sem espaço (ex: "HeroesDavid Bowie")
  const cleaned = cleanMetadataText(rawTitle);
  const boundaryRegex = /([\p{Ll}0-9)!?])(\p{Lu})/gu;
  let match: RegExpExecArray | null;
  while ((match = boundaryRegex.exec(cleaned)) !== null) {
    const splitIdx = match.index + 1;
    const left = cleaned.slice(0, splitIdx);
    const right = cleaned.slice(splitIdx);
    if (
      left.length >= 2 &&
      right.length >= 2 &&
      !/\b(?:Mc|Mac|O'|De|Di|Da|La|Le)$/i.test(left)
    ) {
      return {
        title: left.trim(),
        artist: right.trim(),
      };
    }
  }

  return { title: cleaned, artist: null };
}

/**
 * Extrai metadados (título, artista, tom, capotraste, BPM e batida) de uma cifra
 * colada (ex: Cifra Club com CSS, link de artista e "Tom: Em"), limpa o cabeçalho
 * e converte o corpo para ChordPro.
 */
export function extractMetadataAndCleanCifra(rawText: string): ExtractedCifraData {
  const normalized = stripInlineCssJunk(rawText.replace(/\r\n/g, '\n'));
  const lines = normalized.split('\n');

  let title: string | null = null;
  let artist: string | null = null;
  let originalKey: string | null = null;
  let capo: number | null = null;
  let bpm: number | null = null;
  let strummingPattern: string | null = null;

  const bodyLines: string[] = [];
  let inHeader = true;
  let skipNextCountLine = false;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (skipNextCountLine) {
      skipNextCountLine = false;
      if (/^[0-9eE\s|.,-]+$/.test(trimmed)) {
        continue;
      }
    }

    if (!trimmed) {
      if (!inHeader) {
        bodyLines.push(rawLine);
      }
      continue;
    }

    // Artista em link Markdown: [Tim Maia](https://www.cifraclub.com.br/tim-maia/)
    const mdArtistMatch = trimmed.match(/^\[([^\]]+)\]\(https?:\/\/[^)]+\)$/);
    if (mdArtistMatch && inHeader) {
      if (!artist) {
        artist = cleanMetadataText(mdArtistMatch[1]);
      }
      continue;
    }

    // Selo isolado "(Cifra verificada)"
    if (inHeader && /^\(?\s*cifra\s+verificada\s*\)?$/i.test(trimmed)) {
      continue;
    }

    // Tom: Em
    const keyMatch = trimmed.match(
      /^Tom:\s*([A-G][#b♯♭]?m?(?:7M|maj7|7|dim|°|º|sus[24]?|add9)?)\b/i,
    );
    if (keyMatch && inHeader) {
      if (!originalKey) {
        originalKey = keyMatch[1].trim();
      }
      continue;
    }

    // Capotraste: 2ª casa / Capotraste: Sem capotraste
    if (/^Capotraste\s*:\s*Sem capotraste/i.test(trimmed) && inHeader) {
      capo = 0;
      continue;
    }
    const capoMatch = trimmed.match(
      /^(?:Capotraste(?:\s+na|\s*:)?|Capo(?:\s*:)?)\s*(\d{1,2})\s*ª?\s*(?:casa)?/i,
    );
    if (capoMatch && inHeader) {
      const val = Number(capoMatch[1]);
      if (Number.isInteger(val) && val >= 0 && val <= 12) {
        capo = val;
      }
      continue;
    }

    // BPM: [Ritmo Padrão] 87 bpm ou BPM: 120
    const bpmMatch =
      trimmed.match(/^(?:\[[^\]]*\]\s*)?(\d{2,3})\s*bpm\b/i) ??
      trimmed.match(/^BPM:\s*(\d{2,3})\b/i);
    if (bpmMatch && inHeader) {
      const val = Number(bpmMatch[1]);
      if (Number.isInteger(val) && val >= 20 && val <= 300) {
        bpm = val;
      }
      continue;
    }

    // Batida explícita: "Batida: ↓ ↓ ↑ ↑ ↓ ↑" ou linha só de setas "↓ ↓ ↑ ↑ ↓ ↑"
    const explicitStrumMatch = trimmed.match(/^(?:Batida|Ritmo)\s*:\s*(.+)$/i);
    if (explicitStrumMatch && inHeader) {
      strummingPattern = explicitStrumMatch[1].trim();
      continue;
    }
    if (
      inHeader &&
      (trimmed.match(/[↓↑]/g)?.length ?? 0) >= 2 &&
      /^[↓↑xX\s/|.-]+$/.test(trimmed)
    ) {
      strummingPattern = trimmed.replace(/\s+/g, ' ');
      skipNextCountLine = true;
      continue;
    }

    // Ruídos comuns de UI do Cifra Club no cabeçalho
    if (
      inHeader &&
      (UI_NOISE_LINES.has(trimmed.toLowerCase()) || /^Afinação:/i.test(trimmed))
    ) {
      continue;
    }

    // Chegamos a uma seção, diretiva ChordPro ou linha de acordes -> fim do cabeçalho
    const isSectionHeader =
      /^\[([^\]]+)\]$/.test(trimmed) ||
      /^\s*\[([^\]]+)\]\s+(.+)$/.test(rawLine) ||
      (trimmed.startsWith('{') && trimmed.endsWith('}'));

    if (
      inHeader &&
      (isSectionHeader ||
        isChordOnlyLine(rawLine) ||
        lineHasValidChordProTag(rawLine) ||
        ASCII_TAB_LINE_REGEX.test(rawLine))
    ) {
      inHeader = false;
      bodyLines.push(rawLine);
      continue;
    }

    // Linhas curtas de texto antes da música começam como Título / Artista
    if (inHeader) {
      if (!title && trimmed.length <= 120) {
        if (/\bcifra\s+verificada\b/i.test(trimmed)) {
          const split = splitGluedTitleAndArtist(trimmed);
          title = split.title;
          if (!artist && split.artist) {
            artist = split.artist;
          }
        } else {
          title = cleanMetadataText(trimmed);
        }
        continue;
      }
      if (!artist && trimmed.length <= 80) {
        artist = cleanMetadataText(trimmed);
        continue;
      }
      inHeader = false;
    }

    bodyLines.push(rawLine);
  }

  if (title && !artist) {
    const split = splitGluedTitleAndArtist(title);
    if (split.artist) {
      title = split.title;
      artist = split.artist;
    }
  }

  return {
    title,
    artist,
    originalKey,
    capo,
    bpm,
    strummingPattern,
    chordPro: convertChordsOverWordsToChordPro(bodyLines.join('\n')),
  };
}

function serializeHtmlPreservingLines(root: Element): string {
  const BLOCK_TAGS = new Set([
    'P',
    'DIV',
    'PRE',
    'H1',
    'H2',
    'H3',
    'H4',
    'H5',
    'H6',
    'LI',
    'TR',
    'SECTION',
    'HEADER',
    'ARTICLE',
  ]);
  const parts: string[] = [];

  const walk = (node: Node) => {
    if (node.nodeType === 3) {
      parts.push(node.textContent ?? '');
      return;
    }
    if (node.nodeType !== 1) return;
    const el = node as Element;
    const tag = el.tagName.toUpperCase();
    if (tag === 'BR') {
      parts.push('\n');
      return;
    }
    const isBlock = BLOCK_TAGS.has(tag);
    if (isBlock && parts.length > 0 && !parts[parts.length - 1].endsWith('\n')) {
      parts.push('\n');
    }
    for (const child of Array.from(el.childNodes)) {
      walk(child);
    }
    if (isBlock && parts.length > 0 && !parts[parts.length - 1].endsWith('\n')) {
      parts.push('\n');
    }
  };

  walk(root);
  return parts.join('');
}

/**
 * Extrai metadados preferencialmente via HTML da área de transferência
 * (evitando que <h1> e <h2>/<a> se fundam em "HeroesDavid Bowie"),
 * com fallback para texto puro.
 */
export function extractMetadataFromClipboard(
  plainText: string,
  htmlText?: string,
): ExtractedCifraData {
  if (
    htmlText &&
    /<[a-z][\s\S]*>/i.test(htmlText) &&
    typeof DOMParser !== 'undefined'
  ) {
    try {
      const doc = new DOMParser().parseFromString(htmlText, 'text/html');
      doc
        .querySelectorAll('style, script, noscript, svg')
        .forEach((el) => el.remove());

      let htmlTitle: string | null = null;
      let htmlArtist: string | null = null;

      const h1 = doc.querySelector('h1');
      if (h1?.textContent?.trim()) {
        const rawH1 = h1.textContent.trim();
        if (/\bcifra\s+verificada\b/i.test(rawH1)) {
          const parts = rawH1
            .split(/\s*\(?\s*cifra\s+verificada\s*\)?\s*/i)
            .map((p) => p.trim())
            .filter(Boolean);
          htmlTitle = parts[0] || null;
          if (parts.length >= 2) {
            htmlArtist = parts.slice(1).join(' ');
          }
        } else {
          htmlTitle = cleanMetadataText(rawH1) || null;
        }
        h1.remove();
      }

      if (!htmlArtist) {
        const preEl = doc.querySelector('pre');
        const artistCandidates = Array.from(
          doc.querySelectorAll('h2, h3, a[href*="cifraclub.com"]'),
        );
        for (const el of artistCandidates) {
          if (preEl && preEl.contains(el)) continue;
          const candidateText = cleanMetadataText(el.textContent ?? '');
          if (candidateText && candidateText.length <= 80) {
            htmlArtist = candidateText;
            el.remove();
            break;
          }
        }
      }

      const bodyText = serializeHtmlPreservingLines(doc.body);
      const extracted = extractMetadataAndCleanCifra(bodyText);

      if (extracted.chordPro.trim()) {
        let finalTitle = htmlTitle || extracted.title;
        let finalArtist = htmlArtist || extracted.artist;

        if (finalTitle && !finalArtist) {
          const split = splitGluedTitleAndArtist(finalTitle);
          if (split.artist) {
            finalTitle = split.title;
            finalArtist = split.artist;
          }
        }

        return {
          ...extracted,
          title: finalTitle,
          artist: finalArtist,
        };
      }
    } catch {
      // Fallback para plainText abaixo
    }
  }

  return extractMetadataAndCleanCifra(plainText);
}

/**
 * Converte uma cifra colada (ex: Cifra Club, com [Intro] e acordes sobre a letra)
 * para o formato ChordPro.
 */
export function convertChordsOverWordsToChordPro(rawText: string): string {
  const normalized = stripInlineCssJunk(rawText.replace(/\r\n/g, '\n'));
  if (!normalized.trim()) return '';

  const withSections = convertBracketSectionsToComments(normalized);
  const lines = withSections.split('\n');
  const output: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (
      (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
      lineHasValidChordProTag(line)
    ) {
      output.push(line);
      continue;
    }

    if (isChordOnlyLine(line)) {
      const next = lines[i + 1];
      const nextTrimmed = next?.trim() ?? '';
      const canMergeWithNext =
        next !== undefined &&
        nextTrimmed.length > 0 &&
        !(nextTrimmed.startsWith('{') && nextTrimmed.endsWith('}')) &&
        !isChordOnlyLine(next) &&
        !ASCII_TAB_LINE_REGEX.test(next) &&
        !lineHasValidChordProTag(next);

      if (canMergeWithNext) {
        output.push(mergeChordLineIntoLyrics(line, next));
        i++;
      } else {
        output.push(formatChordOnlyLine(line));
      }
      continue;
    }

    output.push(line);
  }

  return output.join('\n').trim();
}

/**
 * Faz o parse de uma cifra em formato ChordPro (ou colada diretamente),
 * aplica transposição em semitons e devolve linhas estruturadas para o leitor.
 */
export function parseChordPro(
  content: string,
  transposeSteps = 0,
): ParsedLine[] {
  if (!content.trim()) return [];

  const normalized = convertChordsOverWordsToChordPro(content);
  const parser = new ChordSheetJS.ChordProParser();
  let song = parser.parse(normalized);

  if (transposeSteps !== 0) {
    try {
      song = song.transpose(transposeSteps);
    } catch {
      // Mantém a cifra sem transpor caso algum símbolo raro não seja suportado pelo parser
    }
  }

  const result: ParsedLine[] = [];

  for (const line of song.lines) {
    if (!line.items || line.items.length === 0) {
      result.push({ type: 'empty' });
      continue;
    }

    const pairs: ParsedChordPair[] = [];
    let sectionLabel: string | null = null;
    let onlyIgnoredTags = true;

    for (const item of line.items) {
      if (item instanceof ChordSheetJS.ChordLyricsPair) {
        onlyIgnoredTags = false;
        pairs.push({
          chord: item.chords?.trim() ?? '',
          lyrics: item.lyrics ?? '',
        });
      } else if (item instanceof ChordSheetJS.Tag) {
        const tagName = (item.name || '').toLowerCase();
        if (IGNORED_TAGS.has(tagName)) {
          continue;
        }
        onlyIgnoredTags = false;
        if (tagName === 'comment' || tagName === 'c' || tagName === 'ci') {
          if (item.value?.trim()) {
            sectionLabel = item.value.trim();
          }
        } else if (tagName in SECTION_TAG_DEFAULTS) {
          sectionLabel = item.value?.trim() || SECTION_TAG_DEFAULTS[tagName];
        } else if (item.value?.trim()) {
          sectionLabel = item.value.trim();
        }
      } else if (item instanceof ChordSheetJS.Comment) {
        onlyIgnoredTags = false;
        const text = String(
          (item as unknown as { content?: string }).content ?? '',
        ).trim();
        if (text) {
          sectionLabel = text;
        }
      }
    }

    if (sectionLabel && pairs.length === 0) {
      result.push({ type: 'section', label: sectionLabel });
      continue;
    }

    if (pairs.length > 0) {
      const hasAnyContent = pairs.some(
        (p) => p.chord.length > 0 || p.lyrics.length > 0,
      );
      if (!hasAnyContent) {
        result.push({ type: 'empty' });
      } else {
        result.push({
          type: 'chords',
          pairs,
          hasChords: pairs.some((p) => p.chord.length > 0),
        });
      }
    } else if (!onlyIgnoredTags) {
      result.push({ type: 'empty' });
    }
  }

  return result;
}

const SHARP_NOTES = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
];

const FLAT_TO_SHARP: Record<string, string> = {
  Db: 'C#',
  Eb: 'D#',
  Gb: 'F#',
  Ab: 'G#',
  Bb: 'A#',
};

/**
 * Calcula o tom atual a partir do tom original + semitons de transposição.
 */
export function transposeKey(
  originalKey: string | null | undefined,
  steps: number,
): string | null {
  if (!originalKey || !originalKey.trim()) return null;
  const trimmed = originalKey.trim();
  if (steps === 0) return trimmed;

  try {
    const parsed = ChordSheetJS.Chord.parse(trimmed);
    if (parsed) {
      return parsed.transpose(steps).toString();
    }
  } catch {
    // fallback abaixo
  }

  const match = trimmed.match(/^([A-G])([#b]?)(.*)$/);
  if (!match) return trimmed;

  const [, root, accidental, suffix] = match;
  const normalizedRoot =
    FLAT_TO_SHARP[`${root}${accidental}`] ?? `${root}${accidental}`;
  const index = SHARP_NOTES.indexOf(normalizedRoot);
  if (index === -1) return trimmed;

  const nextIndex = (((index + steps) % 12) + 12) % 12;
  return `${SHARP_NOTES[nextIndex]}${suffix}`;
}

/**
 * Extrai os acordes únicos presentes nas linhas já parseadas da música,
 * preservando a ordem da primeira aparição.
 */
export function extractUniqueChords(lines: ParsedLine[]): string[] {
  const seen = new Set<string>();
  const chords: string[] = [];

  for (const line of lines) {
    if (line.type !== 'chords') continue;
    for (const pair of line.pairs) {
      const raw = pair.chord.trim();
      if (!raw) continue;
      for (const token of raw.split(/\s+/)) {
        if (token && isValidChordToken(token) && !seen.has(token)) {
          seen.add(token);
          chords.push(token);
        }
      }
    }
  }

  return chords;
}
