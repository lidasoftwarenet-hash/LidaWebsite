export interface GameState {
  achievements: string[];
  dailyChallengeStreak: number;
  lastChallengeDate: string | null;
  gameHighScores: Record<string, number>;
  completedSimulations: string[];
}
