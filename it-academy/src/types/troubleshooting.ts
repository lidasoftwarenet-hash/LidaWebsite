export type Difficulty = 'easy' | 'professional' | 'expert';

export type ScenarioCategory =
  | 'hardware'
  | 'windows'
  | 'networking'
  | 'active-directory'
  | 'entra-id'
  | 'microsoft-365'
  | 'intune'
  | 'security'
  | 'rmm-powershell'
  | 'practical'
  | 'macos';

export type ActionCategory = 'terminal' | 'event-log' | 'hardware' | 'network' | 'portal' | 'system';

export type ActionRelevance = 'critical' | 'helpful' | 'neutral' | 'misleading';

export type OutputType = 'terminal' | 'event-log' | 'portal' | 'hardware-report' | 'report';

export interface ActionOutput {
  type: OutputType;
  title: string;
  lines: string[];
  highlightLines?: number[];
  isAnomalous?: boolean;
}

export interface DiagnosticAction {
  id: string;
  labelHe: string;
  command?: string;
  category: ActionCategory;
  output: ActionOutput;
  relevance: ActionRelevance;
}

export interface DiagnosisOption {
  id: string;
  textHe: string;
  isCorrect: boolean;
  feedbackHe: string;
}

export interface SystemSpec {
  key: string;
  value: string;
}

export interface TroubleshootingScenario {
  id: string;
  schemaVersion: 1;
  chapter: string;
  difficulty: Difficulty;
  category: ScenarioCategory;
  titleHe: string;
  titleEn: string;

  ticket: {
    from: string;
    role: string;
    subject: string;
    bodyHe: string;
    priority: 'low' | 'medium' | 'high' | 'critical';
  };

  systemInfo: {
    hostname: string;
    type: string;
    specs: SystemSpec[];
  };

  actions: DiagnosticAction[];
  diagnosisOptions: DiagnosisOption[];
  correctDiagnosisId: string;

  solution: {
    titleHe: string;
    stepsHe: string[];
  };

  education: {
    summaryHe: string;
    conceptsHe: string[];
    preventionHe: string;
  };

  scoring: {
    basePoints: number;
    efficientActionIds: string[];
    penaltyPerWastedAction: number;
  };
}

// Game session types
export interface GameSessionRecord {
  id: string;
  scenarioId: string;
  scenarioTitle: string;
  difficulty: Difficulty;
  category: ScenarioCategory;
  completedAt: string;
  actionsUsed: string[];
  diagnosisAttempts: number;
  correctOnFirstTry: boolean;
  score: number;
}

export interface TroubleshootingHistory {
  sessions: GameSessionRecord[];
  highScores: Record<string, number>;
  customScenarios: TroubleshootingScenario[];
}
