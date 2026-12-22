export type BattleMode = 'speed' | 'survival' | 'expert' | 'practice';

export type BattleCategory =
  | 'hardware'
  | 'windows'
  | 'networking'
  | 'active-directory'
  | 'entra-id'
  | 'microsoft-365'
  | 'intune'
  | 'security'
  | 'powershell'
  | 'macos';

export type BattleDifficulty = 'hard' | 'expert';

export interface BattleOption {
  id: string;
  textHe: string;
}

export interface BattleQuestion {
  id: string;
  questionHe: string;
  options: BattleOption[];
  correctOptionId: string;
  explanationHe: string;
  difficulty: BattleDifficulty;
  category: BattleCategory;
  tags: string[];
}

export interface BattleModeConfig {
  mode: BattleMode;
  titleHe: string;
  titleEn: string;
  descriptionHe: string;
  timeLimit: number | null;
  lives: number | null;
  questionCount: number | null;
  expertOnly: boolean;
}

export interface BattleHighScore {
  score: number;
  date: string;
  questionsAnswered: number;
  maxCombo: number;
}

export type BattleHighScores = Partial<Record<BattleMode, BattleHighScore>>;

export interface BattleMistake {
  question: BattleQuestion;
  selectedOptionId: string;
}

export interface BattleSessionResult {
  mode: BattleMode;
  score: number;
  questionsAnswered: number;
  correctCount: number;
  maxCombo: number;
  mistakes: BattleMistake[];
  isNewHighScore: boolean;
  xpAwarded: number;
}

export type BattlePhase = 'mode-select' | 'countdown' | 'playing' | 'paused' | 'result' | 'review';

export interface BattleGameState {
  phase: BattlePhase;
  mode: BattleMode | null;
  questions: BattleQuestion[];
  currentQuestionIndex: number;
  selectedOptionId: string | null;
  isAnswered: boolean;
  score: number;
  lives: number;
  timeRemaining: number | null;
  currentCombo: number;
  maxCombo: number;
  mistakes: BattleMistake[];
  correctCount: number;
  countdownValue: number;
  sessionResult: BattleSessionResult | null;
}
