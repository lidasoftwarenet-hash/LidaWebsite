import type { FlashcardRating, FlashcardProgress } from '../types/flashcard';

const QUALITY_MAP: Record<FlashcardRating, number> = {
  again: 0,
  hard: 2,
  good: 4,
  easy: 5,
};

const DEFAULT_EASE_FACTOR = 2.5;
const MIN_EASE_FACTOR = 1.3;

export function createInitialProgress(cardId: string): FlashcardProgress {
  const today = getTodayString();
  return {
    cardId,
    easeFactor: DEFAULT_EASE_FACTOR,
    interval: 0,
    repetitions: 0,
    nextReviewDate: today,
    lastReviewDate: today,
  };
}

export function calculateNextReview(
  progress: FlashcardProgress,
  rating: FlashcardRating,
): FlashcardProgress {
  const quality = QUALITY_MAP[rating];
  const today = getTodayString();

  let newEaseFactor =
    progress.easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  newEaseFactor = Math.max(MIN_EASE_FACTOR, newEaseFactor);

  let newInterval: number;
  let newRepetitions: number;

  if (quality >= 3) {
    if (progress.repetitions === 0) {
      newInterval = 1;
    } else if (progress.repetitions === 1) {
      newInterval = 6;
    } else {
      newInterval = Math.round(progress.interval * newEaseFactor);
    }
    newRepetitions = progress.repetitions + 1;
  } else {
    newInterval = 1;
    newRepetitions = 0;
  }

  const nextReviewDate = addDaysToString(today, newInterval);

  return {
    cardId: progress.cardId,
    easeFactor: newEaseFactor,
    interval: newInterval,
    repetitions: newRepetitions,
    nextReviewDate,
    lastReviewDate: today,
  };
}

export function isDueForReview(progress: FlashcardProgress): boolean {
  const today = getTodayString();
  return progress.nextReviewDate <= today;
}

export function getTodayString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDaysToString(dateString: string, days: number): string {
  const date = new Date(dateString + 'T00:00:00');
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
