export type XPEventType =
  | 'lesson_completed'
  | 'troubleshooting_easy'
  | 'troubleshooting_professional'
  | 'troubleshooting_expert'
  | 'helpdesk_ticket_correct'
  | 'helpdesk_ticket_partial'
  | 'helpdesk_shift_grade_a'
  | 'helpdesk_shift_grade_b'
  | 'helpdesk_shift_grade_c'
  | 'daily_challenge_completed'
  | 'flashcard_session_completed'
  | 'battle_speed_complete'
  | 'battle_survival_complete'
  | 'battle_expert_complete'
  | 'battle_practice_session';

export interface XPAwardParams {
  type: XPEventType;
  key: string;
  labelHe: string;
  isFirstTry?: boolean;
}

export interface XPCompletionRecord {
  eventKey: string;
  completedAt: string;
  xpAwarded: number;
}

export interface Rank {
  level: number;
  titleHe: string;
  titleEn: string;
  minXP: number;
  colorClass: string;
  glowColor: string;
  iconName: string;
}

export type AchievementCategory =
  | 'learning'
  | 'troubleshooting'
  | 'helpdesk'
  | 'mastery'
  | 'special';

export interface Achievement {
  id: string;
  titleHe: string;
  descriptionHe: string;
  category: AchievementCategory;
  xpReward: number;
  iconName: string;
  colorClass: string;
  secret?: boolean;
  condition: (stats: ProgressionStats) => boolean;
}

export interface UnlockedAchievement {
  achievementId: string;
  unlockedAt: string;
  xpAwarded: number;
}

export interface ProgressionStats {
  lessonsCompleted: number;
  troubleshootingSessionsTotal: number;
  troubleshootingExpertCount: number;
  troubleshootingFirstTryCount: number;
  helpdeskTicketsCorrect: number;
  helpdeskShiftsCompleted: number;
  helpdeskGradeACount: number;
  dailyChallengesCompleted: number;
  flashcardReviewsTotal: number;
  battleSessionsTotal: number;
  battleMaxCombo: number;
  unlockedAchievementIds: string[];
  totalXP: number;
  currentLevel: number;
}

export interface ProgressionState {
  totalXP: number;
  currentLevel: number;
  completionRecords: Record<string, XPCompletionRecord>;
  unlockedAchievements: UnlockedAchievement[];
  stats: ProgressionStats;
  pendingLevelUp: number | null;
  pendingAchievementIds: string[];
  pendingXPGain: { amount: number; labelHe: string } | null;
}
