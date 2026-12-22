import type { Curriculum, LearningState } from '../types/curriculum';
import type { GameState } from '../types/game';
import type { TroubleshootingHistory } from '../types/troubleshooting';
import type { DailyChallengeState } from '../types/dailyChallenge';
import type { FlashcardState } from '../types/flashcard';
import type { BattleHighScores } from '../types/battleMode';
import { INITIAL_CHAPTERS } from '../data/initialChapters';

const CURRICULUM_KEY = 'mit-academy-curriculum';
const PROGRESS_KEY = 'mit-academy-progress';
const SCHEMA_VERSION = 1;

export function loadCurriculum(): Curriculum {
  try {
    const raw = localStorage.getItem(CURRICULUM_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Curriculum;
      if (parsed.version === SCHEMA_VERSION && Array.isArray(parsed.chapters)) {
        const existingIds = new Set(parsed.chapters.map(c => c.id));
        const missingChapters = INITIAL_CHAPTERS.filter(c => !existingIds.has(c.id));
        if (missingChapters.length > 0) {
          const chapters = [...parsed.chapters, ...missingChapters].sort((a, b) => a.order - b.order);
          const merged: Curriculum = { ...parsed, chapters };
          saveCurriculum(merged);
          return merged;
        }
        return parsed;
      }
    }
  } catch {
    // fall through to default
  }
  return {
    version: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    chapters: INITIAL_CHAPTERS,
  };
}

export function saveCurriculum(curriculum: Curriculum): void {
  localStorage.setItem(CURRICULUM_KEY, JSON.stringify({ ...curriculum, exportedAt: new Date().toISOString() }));
}

const EMPTY_LEARNING_STATE: LearningState = {
  lessonStatuses: {},
  lessonNotes: {},
  exerciseCompletions: {},
  bookmarks: [],
  recentlyOpened: [],
};

export function loadLearningState(): LearningState {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LearningState;
      return {
        ...EMPTY_LEARNING_STATE,
        ...parsed,
      };
    }
  } catch {
    // fall through
  }
  return { ...EMPTY_LEARNING_STATE };
}

export function saveLearningState(state: LearningState): void {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(state));
}

const GAME_STATE_KEY = 'mit-academy-game';

const EMPTY_GAME_STATE: GameState = {
  achievements: [],
  dailyChallengeStreak: 0,
  lastChallengeDate: null,
  gameHighScores: {},
  completedSimulations: [],
};

export function loadGameState(): GameState {
  try {
    const raw = localStorage.getItem(GAME_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as GameState;
      return { ...EMPTY_GAME_STATE, ...parsed };
    }
  } catch {
    // fall through
  }
  return { ...EMPTY_GAME_STATE };
}

export function saveGameState(state: GameState): void {
  localStorage.setItem(GAME_STATE_KEY, JSON.stringify(state));
}

const TROUBLESHOOTING_KEY = 'mit-academy-troubleshooting';

const EMPTY_TROUBLESHOOTING_HISTORY: TroubleshootingHistory = {
  sessions: [],
  highScores: {},
  customScenarios: [],
};

export function loadTroubleshootingHistory(): TroubleshootingHistory {
  try {
    const raw = localStorage.getItem(TROUBLESHOOTING_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as TroubleshootingHistory;
      return { ...EMPTY_TROUBLESHOOTING_HISTORY, ...parsed };
    }
  } catch {
    // fall through
  }
  return { ...EMPTY_TROUBLESHOOTING_HISTORY };
}

export function saveTroubleshootingHistory(history: TroubleshootingHistory): void {
  localStorage.setItem(TROUBLESHOOTING_KEY, JSON.stringify(history));
}

const HELPDESK_SESSION_KEY = 'mit-academy-helpdesk';

export function loadHelpdeskSession(): import('../types/helpdesk').HelpdeskSession | null {
  try {
    const raw = localStorage.getItem(HELPDESK_SESSION_KEY);
    if (raw) {
      return JSON.parse(raw) as import('../types/helpdesk').HelpdeskSession;
    }
  } catch {
    // fall through
  }
  return null;
}

export function saveHelpdeskSession(session: import('../types/helpdesk').HelpdeskSession): void {
  localStorage.setItem(HELPDESK_SESSION_KEY, JSON.stringify(session));
}

export function clearHelpdeskSession(): void {
  localStorage.removeItem(HELPDESK_SESSION_KEY);
}

const PROGRESSION_KEY = 'mit-academy-progression';

const EMPTY_PROGRESSION_STATS: import('../types/progression').ProgressionStats = {
  lessonsCompleted: 0,
  troubleshootingSessionsTotal: 0,
  troubleshootingExpertCount: 0,
  troubleshootingFirstTryCount: 0,
  helpdeskTicketsCorrect: 0,
  helpdeskShiftsCompleted: 0,
  helpdeskGradeACount: 0,
  dailyChallengesCompleted: 0,
  flashcardReviewsTotal: 0,
  battleSessionsTotal: 0,
  battleMaxCombo: 0,
  unlockedAchievementIds: [],
  totalXP: 0,
  currentLevel: 1,
};

const EMPTY_PROGRESSION_STATE: import('../types/progression').ProgressionState = {
  totalXP: 0,
  currentLevel: 1,
  completionRecords: {},
  unlockedAchievements: [],
  stats: { ...EMPTY_PROGRESSION_STATS },
  pendingLevelUp: null,
  pendingAchievementIds: [],
  pendingXPGain: null,
};

export function loadProgressionState(): import('../types/progression').ProgressionState {
  try {
    const raw = localStorage.getItem(PROGRESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as import('../types/progression').ProgressionState;
      return {
        ...EMPTY_PROGRESSION_STATE,
        ...parsed,
        stats: { ...EMPTY_PROGRESSION_STATS, ...parsed.stats },
        pendingLevelUp: null,
        pendingAchievementIds: [],
        pendingXPGain: null,
      };
    }
  } catch {
    // fall through
  }
  return { ...EMPTY_PROGRESSION_STATE };
}

export function saveProgressionState(state: import('../types/progression').ProgressionState): void {
  localStorage.setItem(PROGRESSION_KEY, JSON.stringify(state));
}

const DAILY_CHALLENGE_KEY = 'mit-academy-challenges';

const EMPTY_DAILY_CHALLENGE_STATE: DailyChallengeState = {
  history: [],
  currentStreak: 0,
  longestStreak: 0,
  lastCompletedDate: null,
};

export function loadDailyChallengeState(): DailyChallengeState {
  try {
    const raw = localStorage.getItem(DAILY_CHALLENGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DailyChallengeState;
      return { ...EMPTY_DAILY_CHALLENGE_STATE, ...parsed };
    }
  } catch {
    // fall through
  }
  return { ...EMPTY_DAILY_CHALLENGE_STATE };
}

export function saveDailyChallengeState(state: DailyChallengeState): void {
  localStorage.setItem(DAILY_CHALLENGE_KEY, JSON.stringify(state));
}

const FLASHCARD_KEY = 'mit-academy-flashcards';

const EMPTY_FLASHCARD_STATE: FlashcardState = {
  progress: {},
  lastSessionDate: null,
  totalReviewed: 0,
};

export function loadFlashcardState(): FlashcardState {
  try {
    const raw = localStorage.getItem(FLASHCARD_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FlashcardState;
      return { ...EMPTY_FLASHCARD_STATE, ...parsed };
    }
  } catch {
    // fall through
  }
  return { ...EMPTY_FLASHCARD_STATE };
}

export function saveFlashcardState(state: FlashcardState): void {
  localStorage.setItem(FLASHCARD_KEY, JSON.stringify(state));
}

const BATTLE_HIGH_SCORES_KEY = 'mit-academy-battle-scores';

export function loadBattleHighScores(): BattleHighScores {
  try {
    const raw = localStorage.getItem(BATTLE_HIGH_SCORES_KEY);
    if (raw) {
      return JSON.parse(raw) as BattleHighScores;
    }
  } catch {
    // fall through
  }
  return {};
}

export function saveBattleHighScores(scores: BattleHighScores): void {
  localStorage.setItem(BATTLE_HIGH_SCORES_KEY, JSON.stringify(scores));
}
