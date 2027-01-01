export type FlynMood =
  | 'idle'
  | 'happy'
  | 'confused'
  | 'beat'
  | 'thumbsup'
  | 'sleepy';

export type DailyMissionStepId = 'tune' | 'exercise' | 'song';

export interface ExerciseKidsOverride {
  is_kids?: boolean;
  one_string?: boolean;
}

export interface KidsStickerDefinition {
  id: string;
  title: string;
  requiredStars: number;
  emoji: string;
  accent: string;
  description: string;
}

export const KIDS_STICKERS: KidsStickerDefinition[] = [
  {
    id: 'afinador-feliz',
    title: 'Afinador Feliz',
    requiredStars: 3,
    emoji: '🎵',
    accent: '#087F9C',
    description: 'Primeira Missão do Dia concluída!',
  },
  {
    id: 'mestre-1-corda',
    title: 'Mestre da 1ª Corda',
    requiredStars: 6,
    emoji: '🎸',
    accent: '#22C55E',
    description: '6 estrelas brilhando no álbum!',
  },
  {
    id: 'estrela-ritmo',
    title: 'Estrela do Ritmo',
    requiredStars: 9,
    emoji: '⭐',
    accent: '#F47B20',
    description: '9 estrelas no ritmo certo!',
  },
  {
    id: 'dedo-magico',
    title: 'Dedo Mágico',
    requiredStars: 12,
    emoji: '✨',
    accent: '#A855F7',
    description: '12 estrelas com os dedos coloridos!',
  },
  {
    id: 'amigo-flyn',
    title: 'Amigo do Flyn',
    requiredStars: 15,
    emoji: '🦊',
    accent: '#F47B20',
    description: '15 estrelas tocando junto com o Flyn!',
  },
  {
    id: 'violao-dourado',
    title: 'Violão Dourado',
    requiredStars: 20,
    emoji: '🏆',
    accent: '#EAB308',
    description: '20 estrelas de pura dedicação!',
  },
  {
    id: 'fera-repertorio',
    title: 'Fera do Repertório',
    requiredStars: 25,
    emoji: '🎶',
    accent: '#087F9C',
    description: '25 estrelas tocando suas músicas!',
  },
  {
    id: 'lenda-violao',
    title: 'Lenda do Violão',
    requiredStars: 30,
    emoji: '👑',
    accent: '#C94F19',
    description: '30 estrelas — álbum completo!',
  },
];

export interface KidsProgressRecord {
  user_id: string;
  kids_mode_enabled: boolean;
  stars_total: number;
  weekly_sessions: number;
  weekly_goal: number;
  stickers_unlocked: string[];
  last_session_date: string | null;
  daily_mission_date: string | null;
  daily_mission_steps: DailyMissionStepId[];
  exercise_overrides: Record<string, ExerciseKidsOverride>;
  updated_at: string;
}

export interface CompleteMissionResult {
  progress: KidsProgressRecord;
  missionJustCompleted: boolean;
  newlyUnlockedStickers: KidsStickerDefinition[];
}
