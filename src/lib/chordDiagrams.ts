export interface BarreSpec {
  fret: number;
  fromString: number;
  toString: number;
  finger?: number;
}

export interface ChordDiagramData {
  name: string;
  /** Índices: 0 = 6ª corda (E grave) ... 5 = 1ª corda (e aguda). -1 = abafada, 0 = solta, >= 1 = casa real */
  frets: [number, number, number, number, number, number];
  /** Dedos: 0 = solta/abafada, 1 = indicador, 2 = médio, 3 = anelar, 4 = mindinho */
  fingers: [number, number, number, number, number, number];
  barres?: BarreSpec[];
  baseFret: number;
  fallbackLabel?: string;
}

type RawChordDef = Omit<ChordDiagramData, 'name' | 'fallbackLabel'>;

const CHORD_SHAPES: Record<string, RawChordDef> = {
  // Maiores
  C: { frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0], baseFret: 1 },
  D: { frets: [-1, -1, 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2], baseFret: 1 },
  E: { frets: [0, 2, 2, 1, 0, 0], fingers: [0, 2, 3, 1, 0, 0], baseFret: 1 },
  F: {
    frets: [1, 3, 3, 2, 1, 1],
    fingers: [1, 3, 4, 2, 1, 1],
    barres: [{ fret: 1, fromString: 0, toString: 5, finger: 1 }],
    baseFret: 1,
  },
  G: { frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, 0, 0, 0, 3], baseFret: 1 },
  A: { frets: [-1, 0, 2, 2, 2, 0], fingers: [0, 0, 1, 2, 3, 0], baseFret: 1 },
  B: {
    frets: [-1, 2, 4, 4, 4, 2],
    fingers: [0, 1, 2, 3, 4, 1],
    barres: [{ fret: 2, fromString: 1, toString: 5, finger: 1 }],
    baseFret: 1,
  },

  // Menores
  Cm: {
    frets: [-1, 3, 5, 5, 4, 3],
    fingers: [0, 1, 3, 4, 2, 1],
    barres: [{ fret: 3, fromString: 1, toString: 5, finger: 1 }],
    baseFret: 3,
  },
  Dm: { frets: [-1, -1, 0, 2, 3, 1], fingers: [0, 0, 0, 2, 3, 1], baseFret: 1 },
  Em: { frets: [0, 2, 2, 0, 0, 0], fingers: [0, 2, 3, 0, 0, 0], baseFret: 1 },
  Fm: {
    frets: [1, 3, 3, 1, 1, 1],
    fingers: [1, 3, 4, 1, 1, 1],
    barres: [{ fret: 1, fromString: 0, toString: 5, finger: 1 }],
    baseFret: 1,
  },
  Gm: {
    frets: [3, 5, 5, 3, 3, 3],
    fingers: [1, 3, 4, 1, 1, 1],
    barres: [{ fret: 3, fromString: 0, toString: 5, finger: 1 }],
    baseFret: 3,
  },
  Am: { frets: [-1, 0, 2, 2, 1, 0], fingers: [0, 0, 2, 3, 1, 0], baseFret: 1 },
  Bm: {
    frets: [-1, 2, 4, 4, 3, 2],
    fingers: [0, 1, 3, 4, 2, 1],
    barres: [{ fret: 2, fromString: 1, toString: 5, finger: 1 }],
    baseFret: 1,
  },

  // Com sétima (7)
  C7: { frets: [-1, 3, 2, 3, 1, 0], fingers: [0, 3, 2, 4, 1, 0], baseFret: 1 },
  D7: { frets: [-1, -1, 0, 2, 1, 2], fingers: [0, 0, 0, 2, 1, 3], baseFret: 1 },
  E7: { frets: [0, 2, 0, 1, 0, 0], fingers: [0, 2, 0, 1, 0, 0], baseFret: 1 },
  F7: {
    frets: [1, 3, 1, 2, 1, 1],
    fingers: [1, 3, 1, 2, 1, 1],
    barres: [{ fret: 1, fromString: 0, toString: 5, finger: 1 }],
    baseFret: 1,
  },
  G7: { frets: [3, 2, 0, 0, 0, 1], fingers: [3, 2, 0, 0, 0, 1], baseFret: 1 },
  A7: { frets: [-1, 0, 2, 0, 2, 0], fingers: [0, 0, 1, 0, 2, 0], baseFret: 1 },
  B7: { frets: [-1, 2, 1, 2, 0, 2], fingers: [0, 2, 1, 3, 0, 4], baseFret: 1 },

  // Menor com sétima (m7)
  Cm7: {
    frets: [-1, 3, 5, 3, 4, 3],
    fingers: [0, 1, 3, 1, 2, 1],
    barres: [{ fret: 3, fromString: 1, toString: 5, finger: 1 }],
    baseFret: 3,
  },
  Dm7: {
    frets: [-1, -1, 0, 2, 1, 1],
    fingers: [0, 0, 0, 2, 1, 1],
    barres: [{ fret: 1, fromString: 4, toString: 5, finger: 1 }],
    baseFret: 1,
  },
  Em7: { frets: [0, 2, 2, 0, 3, 0], fingers: [0, 1, 2, 0, 3, 0], baseFret: 1 },
  Fm7: {
    frets: [1, 3, 1, 1, 1, 1],
    fingers: [1, 3, 1, 1, 1, 1],
    barres: [{ fret: 1, fromString: 0, toString: 5, finger: 1 }],
    baseFret: 1,
  },
  Gm7: {
    frets: [3, 5, 3, 3, 3, 3],
    fingers: [1, 3, 1, 1, 1, 1],
    barres: [{ fret: 3, fromString: 0, toString: 5, finger: 1 }],
    baseFret: 3,
  },
  Am7: { frets: [-1, 0, 2, 0, 1, 0], fingers: [0, 0, 2, 0, 1, 0], baseFret: 1 },
  Bm7: {
    frets: [-1, 2, 4, 2, 3, 2],
    fingers: [0, 1, 3, 1, 2, 1],
    barres: [{ fret: 2, fromString: 1, toString: 5, finger: 1 }],
    baseFret: 1,
  },

  // Sétima maior (maj7 / 7M)
  Cmaj7: { frets: [-1, 3, 2, 0, 0, 0], fingers: [0, 3, 2, 0, 0, 0], baseFret: 1 },
  Dmaj7: {
    frets: [-1, -1, 0, 2, 2, 2],
    fingers: [0, 0, 0, 1, 2, 3],
    baseFret: 1,
  },
  Emaj7: { frets: [0, 2, 1, 1, 0, 0], fingers: [0, 3, 1, 2, 0, 0], baseFret: 1 },
  Fmaj7: { frets: [-1, -1, 3, 2, 1, 0], fingers: [0, 0, 3, 2, 1, 0], baseFret: 1 },
  Gmaj7: { frets: [3, 2, 0, 0, 0, 2], fingers: [3, 2, 0, 0, 0, 1], baseFret: 1 },
  Amaj7: { frets: [-1, 0, 2, 1, 2, 0], fingers: [0, 0, 2, 1, 3, 0], baseFret: 1 },
  Bmaj7: {
    frets: [-1, 2, 4, 3, 4, 2],
    fingers: [0, 1, 3, 2, 4, 1],
    barres: [{ fret: 2, fromString: 1, toString: 5, finger: 1 }],
    baseFret: 1,
  },

  // Diminutos (dim)
  Cdim: { frets: [-1, 3, 4, 2, 4, -1], fingers: [0, 2, 3, 1, 4, 0], baseFret: 1 },
  Ddim: { frets: [-1, -1, 0, 1, 3, 1], fingers: [0, 0, 0, 1, 3, 2], baseFret: 1 },
  Edim: { frets: [-1, -1, 2, 3, 2, 3], fingers: [0, 0, 1, 3, 2, 4], baseFret: 1 },
  Fdim: { frets: [-1, -1, 3, 4, 3, 4], fingers: [0, 0, 1, 3, 2, 4], baseFret: 2 },
  Gdim: { frets: [-1, -1, 5, 6, 5, 6], fingers: [0, 0, 1, 3, 2, 4], baseFret: 4 },
  Adim: { frets: [-1, 0, 1, 2, 1, 2], fingers: [0, 0, 1, 3, 2, 4], baseFret: 1 },
  Bdim: { frets: [-1, 2, 3, 4, 3, -1], fingers: [0, 1, 2, 4, 3, 0], baseFret: 1 },

  // Meio-diminutos (m7b5)
  Cm7b5: { frets: [-1, 3, 4, 3, 4, -1], fingers: [0, 1, 3, 2, 4, 0], baseFret: 1 },
  Dm7b5: { frets: [-1, -1, 0, 1, 1, 1], fingers: [0, 0, 0, 1, 2, 3], baseFret: 1 },
  Em7b5: { frets: [0, 1, 2, 0, 3, 0], fingers: [0, 1, 2, 0, 3, 0], baseFret: 1 },
  Fm7b5: { frets: [1, -1, 1, 1, 0, -1], fingers: [1, 0, 2, 3, 0, 0], baseFret: 1 },
  'F#m7b5': { frets: [2, -1, 2, 2, 1, -1], fingers: [2, 0, 3, 4, 1, 0], baseFret: 1 },
  Gm7b5: { frets: [3, -1, 3, 3, 2, -1], fingers: [2, 0, 3, 4, 1, 0], baseFret: 1 },
  Am7b5: { frets: [-1, 0, 1, 0, 1, 0], fingers: [0, 0, 1, 0, 2, 0], baseFret: 1 },
  Bm7b5: { frets: [-1, 2, 3, 2, 3, -1], fingers: [0, 1, 3, 2, 4, 0], baseFret: 1 },

  // Sus / Add9 / 9 / 6 comuns no violão
  Cadd9: { frets: [-1, 3, 2, 0, 3, 3], fingers: [0, 2, 1, 0, 3, 4], baseFret: 1 },
  C9: { frets: [-1, 3, 2, 3, 3, -1], fingers: [0, 2, 1, 3, 4, 0], baseFret: 1 },
  Dsus2: { frets: [-1, -1, 0, 2, 3, 0], fingers: [0, 0, 0, 1, 3, 0], baseFret: 1 },
  D9: { frets: [-1, -1, 0, 2, 1, 0], fingers: [0, 0, 0, 2, 1, 0], baseFret: 1 },
  Dsus4: { frets: [-1, -1, 0, 2, 3, 3], fingers: [0, 0, 0, 1, 2, 3], baseFret: 1 },
  Asus2: { frets: [-1, 0, 2, 2, 0, 0], fingers: [0, 0, 1, 2, 0, 0], baseFret: 1 },
  A9: { frets: [-1, 0, 2, 4, 2, 0], fingers: [0, 0, 1, 4, 2, 0], baseFret: 1 },
  Asus4: { frets: [-1, 0, 2, 2, 3, 0], fingers: [0, 0, 1, 2, 3, 0], baseFret: 1 },
  Esus4: { frets: [0, 2, 2, 2, 0, 0], fingers: [0, 1, 2, 3, 0, 0], baseFret: 1 },
  Gsus4: { frets: [3, 3, 0, 0, 1, 3], fingers: [2, 3, 0, 0, 1, 4], baseFret: 1 },
  Csus4: { frets: [-1, 3, 3, 0, 1, 1], fingers: [0, 3, 4, 0, 1, 1], baseFret: 1 },
  Gadd9: { frets: [3, 2, 0, 2, 0, 3], fingers: [2, 1, 0, 3, 0, 4], baseFret: 1 },
  A7sus4: { frets: [-1, 0, 2, 0, 3, 0], fingers: [0, 0, 1, 0, 2, 0], baseFret: 1 },
  D7sus4: { frets: [-1, -1, 0, 2, 1, 3], fingers: [0, 0, 0, 2, 1, 3], baseFret: 1 },
  E7sus4: { frets: [0, 2, 0, 2, 0, 0], fingers: [0, 1, 0, 2, 0, 0], baseFret: 1 },
  Em9: { frets: [0, 2, 0, 0, 0, 2], fingers: [0, 1, 0, 0, 0, 2], baseFret: 1 },
  Am9: { frets: [-1, 0, 2, 4, 1, 0], fingers: [0, 0, 2, 4, 1, 0], baseFret: 1 },
  G6: { frets: [3, 2, 0, 0, 0, 0], fingers: [2, 1, 0, 0, 0, 0], baseFret: 1 },
  C6: { frets: [-1, 3, 2, 2, 1, 0], fingers: [0, 4, 2, 3, 1, 0], baseFret: 1 },
  Am6: { frets: [-1, 0, 2, 2, 1, 2], fingers: [0, 0, 2, 3, 1, 4], baseFret: 1 },
  D6: { frets: [-1, -1, 0, 2, 0, 2], fingers: [0, 0, 0, 1, 0, 2], baseFret: 1 },
  E6: { frets: [0, 2, 2, 1, 2, 0], fingers: [0, 2, 3, 1, 4, 0], baseFret: 1 },
  A6: { frets: [-1, 0, 2, 2, 2, 2], fingers: [0, 0, 1, 1, 1, 1], barres: [{ fret: 2, fromString: 2, toString: 5, finger: 1 }], baseFret: 1 },

  // Baixos invertidos comuns
  'D/F#': { frets: [2, -1, 0, 2, 3, 2], fingers: [1, 0, 0, 2, 4, 3], baseFret: 1 },
  'G/B': { frets: [-1, 2, 0, 0, 3, 3], fingers: [0, 1, 0, 0, 3, 4], baseFret: 1 },
  'C/G': { frets: [3, 3, 2, 0, 1, 0], fingers: [3, 4, 2, 0, 1, 0], baseFret: 1 },
  'C/E': { frets: [0, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0], baseFret: 1 },
  'Am/G': { frets: [3, 0, 2, 2, 1, 0], fingers: [4, 0, 2, 3, 1, 0], baseFret: 1 },
  'Em/D': { frets: [-1, -1, 0, 0, 0, 0], fingers: [0, 0, 0, 0, 0, 0], baseFret: 1 },
  'F/C': {
    frets: [-1, 3, 3, 2, 1, 1],
    fingers: [0, 3, 4, 2, 1, 1],
    barres: [{ fret: 1, fromString: 4, toString: 5, finger: 1 }],
    baseFret: 1,
  },
  'A/C#': { frets: [-1, 4, 2, 2, 2, -1], fingers: [0, 4, 1, 1, 1, 0], baseFret: 1 },
  'E/G#': { frets: [4, 2, 2, 1, 0, 0], fingers: [4, 2, 3, 1, 0, 0], baseFret: 1 },
};

const NOTE_SEMITONES: Record<string, number> = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
};

interface MovableShapeTemplate {
  baseString: 6 | 5;
  offsets: [number, number, number, number, number, number];
  fingers: [number, number, number, number, number, number];
  barre?: { offset: number; fromString: number; toString: number };
}

const E_SHAPE_TEMPLATES: Record<string, MovableShapeTemplate> = {
  '': {
    baseString: 6,
    offsets: [0, 2, 2, 1, 0, 0],
    fingers: [1, 3, 4, 2, 1, 1],
    barre: { offset: 0, fromString: 0, toString: 5 },
  },
  m: {
    baseString: 6,
    offsets: [0, 2, 2, 0, 0, 0],
    fingers: [1, 3, 4, 1, 1, 1],
    barre: { offset: 0, fromString: 0, toString: 5 },
  },
  '7': {
    baseString: 6,
    offsets: [0, 2, 0, 1, 0, 0],
    fingers: [1, 3, 1, 2, 1, 1],
    barre: { offset: 0, fromString: 0, toString: 5 },
  },
  m7: {
    baseString: 6,
    offsets: [0, 2, 0, 0, 0, 0],
    fingers: [1, 3, 1, 1, 1, 1],
    barre: { offset: 0, fromString: 0, toString: 5 },
  },
  maj7: {
    baseString: 6,
    offsets: [0, -1, 1, 1, 0, -1],
    fingers: [1, 0, 3, 4, 2, 0],
  },
  sus4: {
    baseString: 6,
    offsets: [0, 2, 2, 2, 0, 0],
    fingers: [1, 2, 3, 4, 1, 1],
    barre: { offset: 0, fromString: 0, toString: 5 },
  },
  '6': {
    baseString: 6,
    offsets: [0, -1, -1, 1, 2, 0],
    fingers: [1, 0, 0, 2, 4, 1],
  },
  '5': {
    baseString: 6,
    offsets: [0, 2, 2, -1, -1, -1],
    fingers: [1, 3, 4, 0, 0, 0],
  },
};

const A_SHAPE_TEMPLATES: Record<string, MovableShapeTemplate> = {
  '': {
    baseString: 5,
    offsets: [-1, 0, 2, 2, 2, 0],
    fingers: [0, 1, 2, 3, 4, 1],
    barre: { offset: 0, fromString: 1, toString: 5 },
  },
  m: {
    baseString: 5,
    offsets: [-1, 0, 2, 2, 1, 0],
    fingers: [0, 1, 3, 4, 2, 1],
    barre: { offset: 0, fromString: 1, toString: 5 },
  },
  '7': {
    baseString: 5,
    offsets: [-1, 0, 2, 0, 2, 0],
    fingers: [0, 1, 3, 1, 4, 1],
    barre: { offset: 0, fromString: 1, toString: 5 },
  },
  m7: {
    baseString: 5,
    offsets: [-1, 0, 2, 0, 1, 0],
    fingers: [0, 1, 3, 1, 2, 1],
    barre: { offset: 0, fromString: 1, toString: 5 },
  },
  maj7: {
    baseString: 5,
    offsets: [-1, 0, 2, 1, 2, 0],
    fingers: [0, 1, 3, 2, 4, 1],
    barre: { offset: 0, fromString: 1, toString: 5 },
  },
  sus4: {
    baseString: 5,
    offsets: [-1, 0, 2, 2, 3, 0],
    fingers: [0, 1, 2, 3, 4, 1],
    barre: { offset: 0, fromString: 1, toString: 5 },
  },
  sus2: {
    baseString: 5,
    offsets: [-1, 0, 2, 2, 0, 0],
    fingers: [0, 1, 3, 4, 1, 1],
    barre: { offset: 0, fromString: 1, toString: 5 },
  },
  dim: {
    baseString: 5,
    offsets: [-1, 0, 1, 2, 1, -1],
    fingers: [0, 1, 2, 4, 3, 0],
  },
  m7b5: {
    baseString: 5,
    offsets: [-1, 0, 1, 0, 1, -1],
    fingers: [0, 1, 3, 2, 4, 0],
  },
  add9: {
    baseString: 5,
    offsets: [-1, 0, 2, 4, 2, 0],
    fingers: [0, 1, 2, 4, 1, 1],
    barre: { offset: 0, fromString: 1, toString: 5 },
  },
  '5': {
    baseString: 5,
    offsets: [-1, 0, 2, 2, -1, -1],
    fingers: [0, 1, 3, 4, 0, 0],
  },
};

function normalizeChordSymbol(raw: string): string {
  let clean = raw
    .trim()
    .replace(/♯/g, '#')
    .replace(/♭/g, 'b')
    .replace(/[º°]/g, 'dim')
    .replace(/ø/g, 'm7b5')
    .replace(/m7\(b5\)|m7\(5-\)|m7-5/gi, 'm7b5')
    .replace(/7M|7\+|M7/g, 'maj7')
    .replace(/7\(4\)|7\/4/g, '7sus4')
    .replace(/dim7/gi, 'dim')
    .replace(/min/gi, 'm');

  // Converte sufixo "4" isolado (notação BR comum: A4 -> Asus4, D4 -> Dsus4)
  clean = clean.replace(/^([A-G][#b]?)4$/, '$1sus4');
  // Normaliza "maj" minúsculo sem 7 (não comum) ou espaços
  clean = clean.replace(/\s+/g, '');

  return clean;
}

function buildMovableChord(root: string, quality: string): RawChordDef | null {
  const semitone = NOTE_SEMITONES[root];
  if (semitone === undefined) return null;

  // Casa raiz na 6ª corda (E = 4) e na 5ª corda (A = 9)
  let fretE = (semitone - 4 + 12) % 12;
  if (fretE === 0) fretE = 12;
  let fretA = (semitone - 9 + 12) % 12;
  if (fretA === 0) fretA = 12;

  const eTemplate = E_SHAPE_TEMPLATES[quality];
  const aTemplate = A_SHAPE_TEMPLATES[quality];

  let chosen: MovableShapeTemplate | undefined;
  let anchorFret = 1;

  if (eTemplate && aTemplate) {
    if (fretE <= fretA) {
      chosen = eTemplate;
      anchorFret = fretE;
    } else {
      chosen = aTemplate;
      anchorFret = fretA;
    }
  } else if (eTemplate) {
    chosen = eTemplate;
    anchorFret = fretE;
  } else if (aTemplate) {
    chosen = aTemplate;
    anchorFret = fretA;
  }

  if (!chosen) return null;

  const frets = chosen.offsets.map((offset) =>
    offset < 0 ? -1 : anchorFret + offset,
  ) as [number, number, number, number, number, number];

  const positiveFrets = frets.filter((f) => f > 0);
  const maxFret = positiveFrets.length > 0 ? Math.max(...positiveFrets) : 4;
  const baseFret = maxFret <= 4 ? 1 : anchorFret;

  const barres: BarreSpec[] | undefined = chosen.barre
    ? [
        {
          fret: anchorFret + chosen.barre.offset,
          fromString: chosen.barre.fromString,
          toString: chosen.barre.toString,
          finger: 1,
        },
      ]
    : undefined;

  return {
    frets,
    fingers: chosen.fingers,
    barres,
    baseFret,
  };
}

function lookupDirectOrMovable(normalized: string): RawChordDef | null {
  if (CHORD_SHAPES[normalized]) {
    return CHORD_SHAPES[normalized];
  }

  const match = normalized.match(/^([A-G][#b]?)(.*)$/);
  if (!match) return null;

  const [, root, quality] = match;
  return buildMovableChord(root, quality);
}

/**
 * Resolve o diagrama de violão para um acorde (incluindo notação brasileira,
 * sustenidos/bemóis e fallbacks seguros mantendo o nome original).
 */
export function getChordDiagram(chordName: string): ChordDiagramData | null {
  const display = chordName.trim();
  if (!display) return null;

  const normalized = normalizeChordSymbol(display);

  // 1. Busca exata ou por pestana móvel
  const exact = lookupDirectOrMovable(normalized);
  if (exact) {
    return { name: display, ...exact };
  }

  // 2. Se tiver baixo invertido (/X) não mapeado diretamente, tenta acorde sem baixo
  if (normalized.includes('/')) {
    const [withoutBass] = normalized.split('/');
    if (withoutBass) {
      const baseMatch = lookupDirectOrMovable(withoutBass);
      if (baseMatch) {
        return {
          name: display,
          ...baseMatch,
          fallbackLabel: withoutBass,
        };
      }
    }
  }

  // 3. Remove tensões entre parênteses (ex: G7(9) -> G7, Am(11) -> Am)
  const withoutParens = normalized
    .replace(/\([^)]*\)/g, '')
    .replace(/\/.*$/, '');
  if (withoutParens && withoutParens !== normalized) {
    const baseMatch = lookupDirectOrMovable(withoutParens);
    if (baseMatch) {
      return {
        name: display,
        ...baseMatch,
        fallbackLabel: withoutParens,
      };
    }
  }

  return null;
}
