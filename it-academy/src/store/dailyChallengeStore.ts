import { create } from 'zustand';
import type { DailyChallengeState, DailyChallengeRecord } from '../types/dailyChallenge';
import { getTodaysChallenge, getTodaysDateString, calculateStreak } from '../lib/dailyChallengeEngine';
import { loadDailyChallengeState, saveDailyChallengeState } from '../lib/storage';
import { useProgressionStore } from './progressionStore';

interface DailyChallengeStore extends DailyChallengeState {
  submitAnswer: (selectedOptionId: string) => DailyChallengeRecord;
  isTodayCompleted: () => boolean;
  getTodaysRecord: () => DailyChallengeRecord | null;
}

export const useDailyChallengeStore = create<DailyChallengeStore>((set, get) => ({
  ...loadDailyChallengeState(),

  isTodayCompleted: () => {
    const today = getTodaysDateString();
    return get().history.some(record => record.date === today);
  },

  getTodaysRecord: () => {
    const today = getTodaysDateString();
    return get().history.find(record => record.date === today) ?? null;
  },

  submitAnswer: (selectedOptionId: string) => {
    const today = getTodaysDateString();
    const challenge = getTodaysChallenge();
    const isCorrect = selectedOptionId === challenge.correctOptionId;
    const xpAwarded = isCorrect ? challenge.xpReward : 0;

    const record: DailyChallengeRecord = {
      date: today,
      challengeId: challenge.id,
      selectedOptionId,
      isCorrect,
      completedAt: new Date().toISOString(),
      xpAwarded,
    };

    set(state => {
      const newHistory = [...state.history, record];
      const newStreak = calculateStreak(
        newHistory.map(r => ({ date: r.date, isCorrect: r.isCorrect })),
        today,
      );
      const newLongestStreak = Math.max(state.longestStreak, newStreak);

      const newState: DailyChallengeState = {
        history: newHistory,
        currentStreak: newStreak,
        longestStreak: newLongestStreak,
        lastCompletedDate: today,
      };

      saveDailyChallengeState(newState);
      return newState;
    });

    if (xpAwarded > 0) {
      useProgressionStore.getState().awardXP({
        type: 'daily_challenge_completed',
        key: `daily:${today}`,
        labelHe: 'אתגר יומי הושלם',
      });
    }

    return record;
  },
}));
