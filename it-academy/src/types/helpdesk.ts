export type TicketCategory =
  | 'account'
  | 'email'
  | 'connectivity'
  | 'security'
  | 'device-management'
  | 'hardware'
  | 'cloud'
  | 'onboarding';

export type TicketPriority = 'low' | 'medium' | 'high' | 'critical';
export type TicketStatus = 'open' | 'in-progress' | 'pending-user' | 'escalated' | 'resolved';

export type ActionToolType =
  | 'active-directory'
  | 'entra-id'
  | 'exchange'
  | 'intune'
  | 'jamf'
  | 'event-log'
  | 'terminal'
  | 'network'
  | 'sharepoint'
  | 'hardware'
  | 'portal';

export type DiagOutputType = 'terminal' | 'event-log' | 'portal' | 'hardware-report' | 'report';

export interface DiagnosticOutput {
  type: DiagOutputType;
  title: string;
  lines: string[];
  highlightLines?: number[];
  isAnomalous?: boolean;
}

export interface StageChoice {
  id: string;
  textHe: string;
  quality: 'excellent' | 'good' | 'acceptable' | 'poor';
  communicationImpact: number;
  securityImpact?: number;
  employeeReplyHe?: string;
  unlocksStageId?: string;
}

export interface ConversationStage {
  id: string;
  isInitial?: boolean;
  requiredActionIds?: string[];
  requiredStageId?: string;
  employeeMessage: string;
  choices: StageChoice[];
}

export interface TicketAction {
  id: string;
  labelHe: string;
  toolType: ActionToolType;
  output: DiagnosticOutput;
  isRequired: boolean;
  methodologyPoints: number;
  chatSummaryHe: string;
  unlockStageId?: string;
}

export interface ResolutionOption {
  id: string;
  labelHe: string;
  isCorrect: boolean;
  partialCredit: number;
  feedbackHe: string;
  requiresActionIds?: string[];
}

export interface TicketScenario {
  id: string;
  schemaVersion: 1;
  category: TicketCategory;
  difficulty: 'easy' | 'medium' | 'hard';
  defaultPriority: TicketPriority;
  titleEn: string;
  subjectHe: string;
  employeeId: string;
  deviceId?: string;
  callerUnverified?: boolean;

  stages: ConversationStage[];
  actions: TicketAction[];
  resolutions: ResolutionOption[];
  correctResolutionId: string;
  resolutionConfirmationHe: string;

  scoring: {
    requiredActionIds: string[];
    securityCheckRequired: boolean;
    shouldEscalate: boolean;
  };

  education: {
    summaryHe: string;
    preventionHe?: string;
  };
}

// ─── Company Data ───────────────────────────────────────────────────────────

export interface Employee {
  id: string;
  nameHe: string;
  nameEn: string;
  department: string;
  role: string;
  email: string;
  phone?: string;
  extension?: string;
  primaryDeviceId?: string;
  os?: 'windows' | 'macos' | 'both';
}

export interface CompanyDevice {
  id: string;
  hostname: string;
  type: 'windows-laptop' | 'windows-desktop' | 'mac-laptop' | 'mac-desktop' | 'server' | 'printer' | 'network';
  model: string;
  os?: string;
  specs: Array<{ key: string; value: string }>;
  assignedToEmployeeId?: string;
  department?: string;
  ipAddress?: string;
  enrolledInIntune?: boolean;
  enrolledInJamf?: boolean;
}

// ─── Game Session ───────────────────────────────────────────────────────────

export interface ChatMessage {
  id: string;
  sender: 'employee' | 'it' | 'system';
  text: string;
  gameMinute: number;
  stageId?: string;
  choiceId?: string;
  actionId?: string;
  isAnomalous?: boolean;
}

export interface SessionTicket {
  ticketNumber: string;
  scenarioId: string;
  employeeId: string;
  priority: TicketPriority;
  category: TicketCategory;
  subjectHe: string;
  status: TicketStatus;
  openedAtMinute: number;
  chatHistory: ChatMessage[];
  completedStageIds: string[];
  performedActionIds: string[];
  communicationScore: number;
  securityScore: number;
  resolvedAtMinute?: number;
  resolution?: {
    id: string;
    isCorrect: boolean;
    partialCredit: number;
  };
  finalScores?: TicketScoreBreakdown;
}

export interface TicketScoreBreakdown {
  technical: number;
  methodology: number;
  security: number;
  communication: number;
  overall: number;
}

export interface HelpdeskSession {
  id: string;
  shiftType: 'short' | 'extended';
  gameMinute: number;
  isPaused: boolean;
  status: 'active' | 'completed';
  pendingTicketScenarioIds: string[];
  activeTickets: SessionTicket[];
  resolvedTickets: SessionTicket[];
  ticketCounter: number;
  nextDeliveryIndex: number;
}

export interface ShiftReport {
  shiftType: 'short' | 'extended';
  totalTickets: number;
  resolvedCount: number;
  escalatedCount: number;
  avgTechnical: number;
  avgMethodology: number;
  avgSecurity: number;
  avgCommunication: number;
  overallGrade: 'A' | 'B' | 'C' | 'D' | 'F';
  overallScore: number;
  securityFlags: string[];
  highlights: string[];
  ticketBreakdown: Array<{
    ticketNumber: string;
    subject: string;
    scores: TicketScoreBreakdown;
    resolution: string;
  }>;
}
