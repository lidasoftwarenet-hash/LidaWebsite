import { create } from 'zustand';
import type { GameState } from '../types/game';
import { loadGameState, saveGameState } from '../lib/storage';

interface GameStore extends GameState {
  restoreGameState: (state: GameState) => void;
}

function persist(state: GameState): GameState {
  saveGameState(state);
  return state;
}

export const useGameStore = create<GameStore>((set) => ({
  ...loadGameState(),

  restoreGameState(state) {
    set(persist(state));
  },
}));
