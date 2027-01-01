export type ExerciseCategory =
  | 'warmup'
  | 'right_hand'
  | 'chords'
  | 'rhythm'
  | 'scales';

export type ExerciseLevel = 1 | 2 | 3;

export type ExerciseKind = 'fretboard' | 'pattern' | 'chord_change';

export interface FretboardStep {
  /** 1 = mi aguda (1ª corda), 6 = Mi grave (6ª corda) */
  string: 1 | 2 | 3 | 4 | 5 | 6;
  /** 0 = corda solta, >= 1 = casa */
  fret: number;
  /** 0 = solta, 1..4 = indicador..mínimo */
  finger: number;
  label?: string;
  rightHand?: string;
  technique?: string;
  barreStrings?: Array<1 | 2 | 3 | 4 | 5 | 6>;
}

export interface PatternStep {
  symbol: string;
  sublabel?: string;
  accent?: boolean;
  bass?: boolean;
}

export interface ExerciseDefinition {
  id: string;
  title: string;
  subtitle: string;
  category: ExerciseCategory;
  level: ExerciseLevel;
  kind: ExerciseKind;
  defaultMinutes: number;
  defaultBpm: number;
  minBpm: number;
  maxBpm: number;
  beatsPerBar: number;
  subdivisionsPerBeat: 1 | 2;
  tip: string;
  instructions: string;
  fretboardSteps?: FretboardStep[];
  startFretOptions?: number[];
  patternSteps?: PatternStep[];
  defaultChords?: string[];
  defaultBarsPerChord?: 1 | 2 | 4;
  is_kids?: boolean;
  one_string?: boolean;
}

export interface GuidedBlockConfig {
  blockId: string;
  label: string;
  exerciseId: string;
  minutes: number;
}

export interface PracticeSessionExerciseItem {
  exercise_id: string;
  title: string;
  category: ExerciseCategory;
  bpm: number;
  seconds: number;
}

export interface PracticeSessionRecord {
  id: string;
  user_id: string;
  mode: 'guided' | 'free';
  duration_seconds: number;
  exercises: PracticeSessionExerciseItem[];
  practiced_at: string;
}

export interface ExerciseProgressRecord {
  user_id: string;
  exercise_id: string;
  last_bpm: number;
  best_bpm: number;
  practice_count: number;
  total_seconds: number;
  last_practiced_at: string;
}
