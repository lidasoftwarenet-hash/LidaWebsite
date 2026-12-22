import { create } from 'zustand';
import type { TroubleshootingHistory, GameSessionRecord, TroubleshootingScenario } from '../types/troubleshooting';
import type { XPEventType } from '../types/progression';
import { loadTroubleshootingHistory, saveTroubleshootingHistory } from '../lib/storage';
import { useProgressionStore } from './progressionStore';

interface TroubleshootingStore extends TroubleshootingHistory {
  addSession: (record: GameSessionRecord) => void;
  addCustomScenario: (scenario: TroubleshootingScenario) => void;
  removeCustomScenario: (scenarioId: string) => void;
}

function persist(state: TroubleshootingHistory): TroubleshootingHistory {
  saveTroubleshootingHistory(state);
  return state;
}

export const useTroubleshootingStore = create<TroubleshootingStore>((set, get) => ({
  ...loadTroubleshootingHistory(),

  addSession(record: GameSessionRecord) {
    const current = get();
    const updatedHighScores = { ...current.highScores };
    if (!updatedHighScores[record.scenarioId] || record.score > updatedHighScores[record.scenarioId]) {
      updatedHighScores[record.scenarioId] = record.score;
    }
    const updated: TroubleshootingHistory = {
      sessions: [record, ...current.sessions].slice(0, 100),
      highScores: updatedHighScores,
      customScenarios: current.customScenarios,
    };
    set(persist(updated));

    const eventType: XPEventType =
      record.difficulty === 'expert' ? 'troubleshooting_expert' :
      record.difficulty === 'professional' ? 'troubleshooting_professional' :
      'troubleshooting_easy';

    useProgressionStore.getState().awardXP({
      type: eventType,
      key: `trouble:${record.scenarioId}`,
      labelHe: `פתרת: ${record.scenarioTitle}`,
      isFirstTry: record.correctOnFirstTry,
    });
  },

  addCustomScenario(scenario: TroubleshootingScenario) {
    const current = get();
    const existing = current.customScenarios.find(s => s.id === scenario.id);
    const updatedCustom = existing
      ? current.customScenarios.map(s => s.id === scenario.id ? scenario : s)
      : [...current.customScenarios, scenario];
    const updated: TroubleshootingHistory = {
      sessions: current.sessions,
      highScores: current.highScores,
      customScenarios: updatedCustom,
    };
    set(persist(updated));
  },

  removeCustomScenario(scenarioId: string) {
    const current = get();
    const updated: TroubleshootingHistory = {
      sessions: current.sessions,
      highScores: current.highScores,
      customScenarios: current.customScenarios.filter(s => s.id !== scenarioId),
    };
    set(persist(updated));
  },
}));
