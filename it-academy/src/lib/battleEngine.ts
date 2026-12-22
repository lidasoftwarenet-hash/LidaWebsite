import type { BattleMode, BattleQuestion, BattleModeConfig, BattleSessionResult, BattleGameState } from '../types/battleMode';
import type { XPEventType } from '../types/progression';
import { BATTLE_QUESTIONS } from '../data/battle/questions';

export const BATTLE_MODE_CONFIGS: Record<BattleMode, BattleModeConfig> = {
  speed: {
    mode: 'speed',
    titleHe: 'מרוץ מהירות',
    titleEn: 'Speed Battle',
    descriptionHe: 'ענה על כמה שאפשר ב-90 שניות. קומבו מכפיל את הניקוד!',
    timeLimit: 90,
    lives: null,
    questionCount: null,
    expertOnly: false,
  },
  survival: {
    mode: 'survival',
    titleHe: 'שרידות',
    titleEn: 'Survival',
    descriptionHe: '3 חיים — ענה נכון כמה שאפשר. טעות שלישית מסיימת את המשחק.',
    timeLimit: null,
    lives: 3,
    questionCount: null,
    expertOnly: false,
  },
  expert: {
    mode: 'expert',
    titleHe: 'אתגר מומחה',
    titleEn: 'Expert Battle',
    descriptionHe: '20 שאלות ברמת מומחה, 3 חיים. רק הטובים ביותר יסיימו.',
    timeLimit: null,
    lives: 3,
    questionCount: 20,
    expertOnly: true,
  },
  practice: {
    mode: 'practice',
    titleHe: 'תרגול חופשי',
    titleEn: 'Practice Battle',
    descriptionHe: '20 שאלות ללא לחץ — לומדים מהטעויות, ניקוד אינו חיוני.',
    timeLimit: null,
    lives: null,
    questionCount: 20,
    expertOnly: false,
  },
};

export const XP_EVENT_FOR_MODE: Record<BattleMode, XPEventType> = {
  speed: 'battle_speed_complete',
  survival: 'battle_survival_complete',
  expert: 'battle_expert_complete',
  practice: 'battle_practice_session',
};

export function getComboMultiplier(combo: number): number {
  if (combo >= 10) return 3.0;
  if (combo >= 7) return 2.5;
  if (combo >= 5) return 2.0;
  if (combo >= 3) return 1.5;
  if (combo >= 2) return 1.2;
  return 1.0;
}

export function calculatePoints(combo: number): number {
  return Math.round(100 * getComboMultiplier(combo));
}

function shuffleArray<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function buildQuestionPool(mode: BattleMode): BattleQuestion[] {
  const config = BATTLE_MODE_CONFIGS[mode];
  let pool = config.expertOnly
    ? BATTLE_QUESTIONS.filter(q => q.difficulty === 'expert')
    : [...BATTLE_QUESTIONS];

  pool = shuffleArray(pool);

  if (config.questionCount !== null) {
    pool = pool.slice(0, config.questionCount);
  }

  return pool;
}

export function isGameOverCondition(state: BattleGameState): boolean {
  if (!state.mode) return false;
  const config = BATTLE_MODE_CONFIGS[state.mode];
  if (config.lives !== null && state.lives <= 0) return true;
  const nextIndex = state.currentQuestionIndex + 1;
  if (config.questionCount !== null && nextIndex >= config.questionCount) return true;
  if (nextIndex >= state.questions.length) return true;
  return false;
}

export function buildSessionResult(
  state: BattleGameState,
  isNewHighScore: boolean,
  xpAwarded: number,
): BattleSessionResult {
  return {
    mode: state.mode!,
    score: state.score,
    questionsAnswered: state.correctCount + state.mistakes.length,
    correctCount: state.correctCount,
    maxCombo: state.maxCombo,
    mistakes: state.mistakes,
    isNewHighScore,
    xpAwarded,
  };
}

export function getTodayString(): string {
  return new Date().toISOString().slice(0, 10);
}
