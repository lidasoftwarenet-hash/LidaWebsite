export type ChallengeType = 'multiple-choice' | 'scenario';
export type ChallengeDifficulty = 'easy' | 'medium' | 'hard';

export interface ChallengeOption {
  id: string;
  textHe: string;
}

export interface DailyChallenge {
  id: string;
  type: ChallengeType;
  chapterId: string;
  difficulty: ChallengeDifficulty;
  titleHe: string;
  contextHe?: string;
  questionHe: string;
  estimatedMinutes: number;
  options: ChallengeOption[];
  correctOptionId: string;
  explanationHe: string;
  knowledgeTipHe?: string;
  xpReward: number;
}

export interface DailyChallengeRecord {
  date: string;
  challengeId: string;
  selectedOptionId: string;
  isCorrect: boolean;
  completedAt: string;
  xpAwarded: number;
}

export interface DailyChallengeState {
  history: DailyChallengeRecord[];
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate: string | null;
}
