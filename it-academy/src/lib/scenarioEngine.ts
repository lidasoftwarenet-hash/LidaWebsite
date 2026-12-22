import type { TroubleshootingScenario, GameSessionRecord, Difficulty } from '../types/troubleshooting';

const BASE_POINTS: Record<Difficulty, number> = {
  easy: 800,
  professional: 1500,
  expert: 2500,
};

const FIRST_TRY_BONUS = 200;
const WRONG_ATTEMPT_PENALTY = 150;

export function calculateScore(
  scenario: TroubleshootingScenario,
  actionsUsed: string[],
  wrongAttempts: number,
): number {
  const base = BASE_POINTS[scenario.difficulty];
  const efficientSet = new Set(scenario.scoring.efficientActionIds);

  const wastedCount = actionsUsed.filter(id => !efficientSet.has(id)).length;
  const wastedPenalty = wastedCount * scenario.scoring.penaltyPerWastedAction;
  const wrongPenalty = wrongAttempts * WRONG_ATTEMPT_PENALTY;
  const firstTryBonus = wrongAttempts === 0 ? FIRST_TRY_BONUS : 0;

  return Math.max(50, base + firstTryBonus - wastedPenalty - wrongPenalty);
}

export function buildSessionRecord(
  scenario: TroubleshootingScenario,
  actionsUsed: string[],
  wrongAttempts: number,
): GameSessionRecord {
  const score = calculateScore(scenario, actionsUsed, wrongAttempts);
  return {
    id: `session-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    scenarioId: scenario.id,
    scenarioTitle: scenario.titleHe,
    difficulty: scenario.difficulty,
    category: scenario.category,
    completedAt: new Date().toISOString(),
    actionsUsed,
    diagnosisAttempts: wrongAttempts,
    correctOnFirstTry: wrongAttempts === 0,
    score,
  };
}

export function getActionById(scenario: TroubleshootingScenario, actionId: string) {
  return scenario.actions.find(a => a.id === actionId) ?? null;
}

export function getScoreLabel(score: number, scenario: TroubleshootingScenario): string {
  const base = BASE_POINTS[scenario.difficulty];
  const ratio = score / (base + FIRST_TRY_BONUS);
  if (ratio >= 0.9) return 'מומחה';
  if (ratio >= 0.7) return 'מקצועי';
  if (ratio >= 0.5) return 'טוב';
  return 'מתחיל';
}

export function getDifficultyLabel(difficulty: Difficulty): string {
  const labels: Record<Difficulty, string> = {
    easy: 'קל',
    professional: 'מקצועי',
    expert: 'מומחה',
  };
  return labels[difficulty];
}

export function getDifficultyColor(difficulty: Difficulty): string {
  const colors: Record<Difficulty, string> = {
    easy: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
    professional: 'text-amber-400 bg-amber-500/10 border-amber-500/25',
    expert: 'text-rose-400 bg-rose-500/10 border-rose-500/25',
  };
  return colors[difficulty];
}

export function getCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    'hardware': 'חומרה',
    'windows': 'Windows',
    'networking': 'רשתות',
    'active-directory': 'Active Directory',
    'entra-id': 'Entra ID',
    'microsoft-365': 'Microsoft 365',
    'intune': 'Intune',
    'security': 'אבטחה',
    'rmm-powershell': 'PowerShell',
    'practical': 'תרחישים מעשיים',
    'macos': 'macOS',
  };
  return labels[category] ?? category;
}
