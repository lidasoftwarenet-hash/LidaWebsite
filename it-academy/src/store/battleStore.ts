import { create } from 'zustand';
import type { BattleHighScores, BattleMode, BattleHighScore } from '../types/battleMode';
import { loadBattleHighScores, saveBattleHighScores } from '../lib/storage';

interface BattleStore {
  highScores: BattleHighScores;
  checkAndUpdateHighScore: (mode: BattleMode, candidate: BattleHighScore) => boolean;
}

export const useBattleStore = create<BattleStore>((set, get) => ({
  highScores: loadBattleHighScores(),

  checkAndUpdateHighScore(mode: BattleMode, candidate: BattleHighScore): boolean {
    const existing = get().highScores[mode];
    const isNewBest = !existing || candidate.score > existing.score;
    if (isNewBest) {
      const updated: BattleHighScores = { ...get().highScores, [mode]: candidate };
      saveBattleHighScores(updated);
      set({ highScores: updated });
    }
    return isNewBest;
  },
}));
