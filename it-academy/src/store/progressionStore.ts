import { create } from 'zustand';
import type { ProgressionState, ProgressionStats, XPAwardParams } from '../types/progression';
import { getLevelForXP } from '../data/progression/ranks';
import { getXPForEvent, updateStatsForEvent, findNewlyUnlockedAchievements } from '../lib/progressionEngine';
import { loadProgressionState, saveProgressionState } from '../lib/storage';

interface ProgressionStore extends ProgressionState {
  awardXP: (params: XPAwardParams) => void;
  dismissLevelUp: () => void;
  dismissAchievement: () => void;
  dismissXPGain: () => void;
  updateFlashcardReviews: (count: number) => void;
  updateBattleStats: (maxCombo: number) => void;
}

export const useProgressionStore = create<ProgressionStore>((set, get) => ({
  ...loadProgressionState(),

  awardXP(params: XPAwardParams) {
    const state = get();

    if (state.completionRecords[params.key]) return;

    const xpAmount = getXPForEvent(params.type);
    const prevLevel = state.currentLevel;
    const newTotalXP = state.totalXP + xpAmount;
    const newLevel = getLevelForXP(newTotalXP);

    const updatedStats: ProgressionStats = updateStatsForEvent(state.stats, params, newLevel, newTotalXP);

    const alreadyUnlockedIds = new Set(state.unlockedAchievements.map(u => u.achievementId));
    const newlyUnlocked = findNewlyUnlockedAchievements(updatedStats, alreadyUnlockedIds);

    const achievementXP = newlyUnlocked.reduce((sum, a) => sum + a.xpAwarded, 0);
    const finalXP = newTotalXP + achievementXP;
    const finalLevel = getLevelForXP(finalXP);

    const finalStats: ProgressionStats = {
      ...updatedStats,
      totalXP: finalXP,
      currentLevel: finalLevel,
      unlockedAchievementIds: [
        ...updatedStats.unlockedAchievementIds,
        ...newlyUnlocked.map(a => a.achievementId),
      ],
    };

    const newState: ProgressionState = {
      totalXP: finalXP,
      currentLevel: finalLevel,
      completionRecords: {
        ...state.completionRecords,
        [params.key]: {
          eventKey: params.key,
          completedAt: new Date().toISOString(),
          xpAwarded: xpAmount,
        },
      },
      unlockedAchievements: [
        ...state.unlockedAchievements,
        ...newlyUnlocked,
      ],
      stats: finalStats,
      pendingLevelUp: finalLevel > prevLevel ? finalLevel : state.pendingLevelUp,
      pendingAchievementIds: [
        ...state.pendingAchievementIds,
        ...newlyUnlocked.map(a => a.achievementId),
      ],
      pendingXPGain: { amount: xpAmount, labelHe: params.labelHe },
    };

    saveProgressionState(newState);
    set(newState);
  },

  dismissLevelUp() {
    set(state => {
      const updated: ProgressionState = { ...state, pendingLevelUp: null };
      saveProgressionState(updated);
      return updated;
    });
  },

  dismissAchievement() {
    set(state => {
      const updated: ProgressionState = {
        ...state,
        pendingAchievementIds: state.pendingAchievementIds.slice(1),
      };
      saveProgressionState(updated);
      return updated;
    });
  },

  dismissXPGain() {
    set(state => ({ ...state, pendingXPGain: null }));
  },

  updateBattleStats(maxCombo: number) {
    set(state => {
      const newStats: ProgressionStats = {
        ...state.stats,
        battleMaxCombo: Math.max(state.stats.battleMaxCombo, maxCombo),
      };
      const alreadyUnlockedIds = new Set(state.unlockedAchievements.map(u => u.achievementId));
      const newlyUnlocked = findNewlyUnlockedAchievements(newStats, alreadyUnlockedIds);
      const achievementXP = newlyUnlocked.reduce((sum, a) => sum + a.xpAwarded, 0);
      const finalXP = state.totalXP + achievementXP;
      const finalLevel = getLevelForXP(finalXP);

      const finalStats: ProgressionStats = {
        ...newStats,
        totalXP: finalXP,
        currentLevel: finalLevel,
        unlockedAchievementIds: [
          ...newStats.unlockedAchievementIds,
          ...newlyUnlocked.map(a => a.achievementId),
        ],
      };

      const newState: ProgressionState = {
        ...state,
        totalXP: finalXP,
        currentLevel: finalLevel,
        unlockedAchievements: [...state.unlockedAchievements, ...newlyUnlocked],
        stats: finalStats,
        pendingLevelUp: finalLevel > state.currentLevel ? finalLevel : state.pendingLevelUp,
        pendingAchievementIds: [
          ...state.pendingAchievementIds,
          ...newlyUnlocked.map(a => a.achievementId),
        ],
      };

      saveProgressionState(newState);
      return newState;
    });
  },

  updateFlashcardReviews(count: number) {
    set(state => {
      const newStats: ProgressionStats = {
        ...state.stats,
        flashcardReviewsTotal: state.stats.flashcardReviewsTotal + count,
      };
      const alreadyUnlockedIds = new Set(state.unlockedAchievements.map(u => u.achievementId));
      const newlyUnlocked = findNewlyUnlockedAchievements(newStats, alreadyUnlockedIds);
      const achievementXP = newlyUnlocked.reduce((sum, a) => sum + a.xpAwarded, 0);
      const finalXP = state.totalXP + achievementXP;
      const finalLevel = getLevelForXP(finalXP);

      const finalStats: ProgressionStats = {
        ...newStats,
        totalXP: finalXP,
        currentLevel: finalLevel,
        unlockedAchievementIds: [
          ...newStats.unlockedAchievementIds,
          ...newlyUnlocked.map(a => a.achievementId),
        ],
      };

      const newState: ProgressionState = {
        ...state,
        totalXP: finalXP,
        currentLevel: finalLevel,
        unlockedAchievements: [...state.unlockedAchievements, ...newlyUnlocked],
        stats: finalStats,
        pendingLevelUp: finalLevel > state.currentLevel ? finalLevel : state.pendingLevelUp,
        pendingAchievementIds: [
          ...state.pendingAchievementIds,
          ...newlyUnlocked.map(a => a.achievementId),
        ],
      };

      saveProgressionState(newState);
      return newState;
    });
  },
}));
