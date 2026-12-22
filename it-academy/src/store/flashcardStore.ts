import { create } from 'zustand';
import type { FlashcardState, FlashcardRating, FlashcardProgress } from '../types/flashcard';
import { FLASHCARDS } from '../data/flashcards/index';
import { calculateNextReview, createInitialProgress, isDueForReview, getTodayString } from '../lib/flashcardEngine';
import { loadFlashcardState, saveFlashcardState } from '../lib/storage';
import { useProgressionStore } from './progressionStore';

interface FlashcardStore extends FlashcardState {
  getDueCards: (chapterId?: string) => typeof FLASHCARDS;
  getDueCount: (chapterId?: string) => number;
  rateCard: (cardId: string, rating: FlashcardRating) => void;
  completeSession: (reviewCount: number) => void;
  exportProgress: () => string;
  importProgress: (json: string) => boolean;
}

export const useFlashcardStore = create<FlashcardStore>((set, get) => ({
  ...loadFlashcardState(),

  getDueCards: (chapterId?: string) => {
    const { progress } = get();
    const pool = chapterId ? FLASHCARDS.filter(c => c.chapterId === chapterId) : FLASHCARDS;
    return pool.filter(card => {
      const cardProgress = progress[card.id];
      if (!cardProgress) return true;
      return isDueForReview(cardProgress);
    });
  },

  getDueCount: (chapterId?: string) => {
    return get().getDueCards(chapterId).length;
  },

  rateCard: (cardId: string, rating: FlashcardRating) => {
    const state = get();
    const existing = state.progress[cardId] ?? createInitialProgress(cardId);
    const updated = calculateNextReview(existing, rating);
    const newState: FlashcardState = {
      progress: { ...state.progress, [cardId]: updated },
      lastSessionDate: state.lastSessionDate,
      totalReviewed: state.totalReviewed + 1,
    };
    saveFlashcardState(newState);
    set(newState);
  },

  completeSession: (reviewCount: number) => {
    if (reviewCount === 0) return;

    const today = getTodayString();
    const state = get();
    const newState: FlashcardState = {
      progress: state.progress,
      lastSessionDate: today,
      totalReviewed: state.totalReviewed,
    };
    saveFlashcardState(newState);
    set(newState);

    useProgressionStore.getState().awardXP({
      type: 'flashcard_session_completed',
      key: `flashcard-session:${today}`,
      labelHe: `סשן כרטיסיות — ${reviewCount} כרטיסים`,
    });

    useProgressionStore.getState().updateFlashcardReviews(reviewCount);
  },

  exportProgress: () => {
    return JSON.stringify(get().progress, null, 2);
  },

  importProgress: (json: string) => {
    try {
      const parsed = JSON.parse(json) as Record<string, FlashcardProgress>;
      const state = get();
      const newState: FlashcardState = { ...state, progress: parsed };
      saveFlashcardState(newState);
      set(newState);
      return true;
    } catch {
      return false;
    }
  },
}));
