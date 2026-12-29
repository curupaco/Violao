import ChordSheetJS from 'chordsheetjs';

export interface ParsedChordPair {
  chord: string;
  lyrics: string;
}

export type ParsedLine =
  | { type: 'empty' }
  | { type: 'section'; label: string }
  | { type: 'chords'; pairs: ParsedChordPair[]; hasChords: boolean };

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

/**
 * Faz o parse de uma cifra em formato ChordPro, aplica transposição em semitons
 * e devolve linhas estruturadas prontas para renderização segura em React.
 */
export function parseChordPro(
  content: string,
  transposeSteps = 0,
): ParsedLine[] {
  if (!content.trim()) return [];

  const normalized = content.replace(/\r\n/g, '\n');
  const parser = new ChordSheetJS.ChordProParser();
  let song = parser.parse(normalized);

  if (transposeSteps !== 0) {
    song = song.transpose(transposeSteps);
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
        const text = String((item as unknown as { content?: string }).content ?? '').trim();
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

/**
 * Converte uma cifra colada no formato "acorde sobre a letra" para ChordPro.
 */
export function convertChordsOverWordsToChordPro(rawText: string): string {
  const normalized = rawText.replace(/\r\n/g, '\n');
  if (!normalized.trim()) return '';

  const parser = new ChordSheetJS.ChordsOverWordsParser();
  const formatter = new ChordSheetJS.ChordProFormatter();
  const song = parser.parse(normalized);
  return formatter.format(song).trim();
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
  const normalizedRoot = FLAT_TO_SHARP[`${root}${accidental}`] ?? `${root}${accidental}`;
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
        if (token && !seen.has(token)) {
          seen.add(token);
          chords.push(token);
        }
      }
    }
  }

  return chords;
}
