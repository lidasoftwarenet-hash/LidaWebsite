import type { XPEventType, XPAwardParams, ProgressionStats, UnlockedAchievement } from '../types/progression';
import { getLevelForXP } from '../data/progression/ranks';
import { ACHIEVEMENTS } from '../data/progression/achievements';

export const XP_TABLE: Record<XPEventType, number> = {
  lesson_completed: 50,
  troubleshooting_easy: 100,
  troubleshooting_professional: 150,
  troubleshooting_expert: 200,
  helpdesk_ticket_correct: 60,
  helpdesk_ticket_partial: 20,
  helpdesk_shift_grade_a: 200,
  helpdesk_shift_grade_b: 125,
  helpdesk_shift_grade_c: 75,
  daily_challenge_completed: 75,
  flashcard_session_completed: 30,
  battle_speed_complete: 100,
  battle_survival_complete: 125,
  battle_expert_complete: 150,
  battle_practice_session: 50,
};

export function getXPForEvent(type: XPEventType): number {
  return XP_TABLE[type];
}

export function updateStatsForEvent(
  stats: ProgressionStats,
  params: XPAwardParams,
  newLevel: number,
  newTotalXP: number,
): ProgressionStats {
  const updated: ProgressionStats = { ...stats, totalXP: newTotalXP, currentLevel: newLevel };

  switch (params.type) {
    case 'lesson_completed':
      updated.lessonsCompleted = stats.lessonsCompleted + 1;
      break;
    case 'troubleshooting_easy':
    case 'troubleshooting_professional':
    case 'troubleshooting_expert':
      updated.troubleshootingSessionsTotal = stats.troubleshootingSessionsTotal + 1;
      if (params.type === 'troubleshooting_expert') {
        updated.troubleshootingExpertCount = stats.troubleshootingExpertCount + 1;
      }
      if (params.isFirstTry) {
        updated.troubleshootingFirstTryCount = stats.troubleshootingFirstTryCount + 1;
      }
      break;
    case 'helpdesk_ticket_correct':
      updated.helpdeskTicketsCorrect = stats.helpdeskTicketsCorrect + 1;
      break;
    case 'helpdesk_ticket_partial':
      break;
    case 'helpdesk_shift_grade_a':
      updated.helpdeskShiftsCompleted = stats.helpdeskShiftsCompleted + 1;
      updated.helpdeskGradeACount = stats.helpdeskGradeACount + 1;
      break;
    case 'helpdesk_shift_grade_b':
    case 'helpdesk_shift_grade_c':
      updated.helpdeskShiftsCompleted = stats.helpdeskShiftsCompleted + 1;
      break;
    case 'daily_challenge_completed':
      updated.dailyChallengesCompleted = stats.dailyChallengesCompleted + 1;
      break;
    case 'flashcard_session_completed':
      break;
    case 'battle_speed_complete':
    case 'battle_survival_complete':
    case 'battle_expert_complete':
    case 'battle_practice_session':
      updated.battleSessionsTotal = stats.battleSessionsTotal + 1;
      break;
  }

  return updated;
}

export function findNewlyUnlockedAchievements(
  newStats: ProgressionStats,
  alreadyUnlockedIds: Set<string>,
): UnlockedAchievement[] {
  const result: UnlockedAchievement[] = [];
  for (const achievement of ACHIEVEMENTS) {
    if (alreadyUnlockedIds.has(achievement.id)) continue;
    if (achievement.condition(newStats)) {
      result.push({
        achievementId: achievement.id,
        unlockedAt: new Date().toISOString(),
        xpAwarded: achievement.xpReward,
      });
    }
  }
  return result;
}

export function computeLevelForXP(totalXP: number): number {
  return getLevelForXP(totalXP);
}
