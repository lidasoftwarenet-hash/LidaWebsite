export type FlashcardRating = 'again' | 'hard' | 'good' | 'easy';
export type FlashcardDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface Flashcard {
  id: string;
  chapterId: string;
  frontHe: string;
  backHe: string;
  frontEn?: string;
  backEn?: string;
  tags: string[];
  difficulty: FlashcardDifficulty;
}

export interface FlashcardProgress {
  cardId: string;
  easeFactor: number;
  interval: number;
  repetitions: number;
  nextReviewDate: string;
  lastReviewDate: string;
}

export interface FlashcardSessionResult {
  cardId: string;
  rating: FlashcardRating;
  reviewedAt: string;
}

export interface FlashcardState {
  progress: Record<string, FlashcardProgress>;
  lastSessionDate: string | null;
  totalReviewed: number;
}
