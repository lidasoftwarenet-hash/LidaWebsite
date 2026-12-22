import { DAILY_CHALLENGES } from '../data/challenges/index';
import type { DailyChallenge } from '../types/dailyChallenge';

export function getTodaysDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getChallengeForDate(dateString: string): DailyChallenge {
  const seed = parseInt(dateString.replace(/-/g, ''), 10);
  const index = seed % DAILY_CHALLENGES.length;
  return DAILY_CHALLENGES[index];
}

export function getTodaysChallenge(): DailyChallenge {
  return getChallengeForDate(getTodaysDateString());
}

export function calculateStreak(
  history: { date: string; isCorrect: boolean }[],
  lastCompletedDate: string | null,
): number {
  if (!lastCompletedDate) return 0;

  const today = getTodaysDateString();
  const yesterday = getDateString(addDays(today, -1));

  if (lastCompletedDate !== today && lastCompletedDate !== yesterday) {
    return 0;
  }

  let streak = 0;
  let checkDate = lastCompletedDate === today ? today : yesterday;

  const completedDates = new Set(history.map(r => r.date));

  while (completedDates.has(checkDate)) {
    streak++;
    checkDate = getDateString(addDays(checkDate, -1));
  }

  return streak;
}

function addDays(dateString: string, days: number): Date {
  const date = new Date(dateString + 'T00:00:00');
  date.setDate(date.getDate() + days);
  return date;
}

function getDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
