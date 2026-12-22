import type {
  HelpdeskSession,
  SessionTicket,
  TicketScenario,
  TicketScoreBreakdown,
  ShiftReport,
  ConversationStage,
  StageChoice,
} from '../types/helpdesk';
import { getScenarioById, SHORT_SHIFT_SCENARIO_IDS, EXTENDED_SHIFT_SCENARIO_IDS } from '../data/tickets';

const SHORT_SHIFT_DELIVERY_MINUTES = [0, 8, 15, 20, 28, 35, 42, 48, 54, 58];
const EXTENDED_SHIFT_DELIVERY_MINUTES = [0, 5, 12, 18, 25, 32, 38, 45, 52, 58, 65, 72, 78, 85, 92, 98, 108, 118];

export function createHelpdeskSession(shiftType: 'short' | 'extended'): HelpdeskSession {
  const scenarioIds = shiftType === 'short' ? SHORT_SHIFT_SCENARIO_IDS : EXTENDED_SHIFT_SCENARIO_IDS;
  return {
    id: `session-${Date.now()}`,
    shiftType,
    gameMinute: 0,
    isPaused: false,
    status: 'active',
    pendingTicketScenarioIds: [...scenarioIds],
    activeTickets: [],
    resolvedTickets: [],
    ticketCounter: 0,
    nextDeliveryIndex: 0,
  };
}

export function getDeliveryMinutes(shiftType: 'short' | 'extended'): number[] {
  return shiftType === 'short' ? SHORT_SHIFT_DELIVERY_MINUTES : EXTENDED_SHIFT_DELIVERY_MINUTES;
}

export function getNextDeliveryMinute(session: HelpdeskSession): number | null {
  const deliveryMinutes = getDeliveryMinutes(session.shiftType);
  if (session.nextDeliveryIndex >= deliveryMinutes.length) return null;
  return deliveryMinutes[session.nextDeliveryIndex];
}

export function createSessionTicket(
  scenario: TicketScenario,
  ticketNumber: string,
  openedAtMinute: number,
): SessionTicket {
  const initialStage = scenario.stages.find(s => s.isInitial);
  return {
    ticketNumber,
    scenarioId: scenario.id,
    employeeId: scenario.employeeId,
    priority: scenario.defaultPriority,
    category: scenario.category,
    subjectHe: scenario.subjectHe,
    status: 'open',
    openedAtMinute,
    chatHistory: [
      {
        id: `msg-${Date.now()}-initial`,
        sender: 'employee',
        text: initialStage?.employeeMessage ?? '',
        gameMinute: openedAtMinute,
        stageId: initialStage?.id,
      },
    ],
    completedStageIds: [],
    performedActionIds: [],
    communicationScore: 0,
    securityScore: 100,
  };
}

export function formatTicketNumber(counter: number): string {
  return `INC-${String(counter).padStart(4, '0')}`;
}

export function getInitialStage(scenario: TicketScenario): ConversationStage | undefined {
  return scenario.stages.find(s => s.isInitial);
}

export function getCurrentStage(scenario: TicketScenario, ticket: SessionTicket): ConversationStage | null {
  const completedIds = new Set(ticket.completedStageIds);
  const performedActionIds = new Set(ticket.performedActionIds);

  for (const stage of scenario.stages) {
    if (completedIds.has(stage.id)) continue;

    if (stage.requiredStageId && !completedIds.has(stage.requiredStageId)) continue;

    if (stage.requiredActionIds?.length) {
      const allActionsPerformed = stage.requiredActionIds.every(id => performedActionIds.has(id));
      if (!allActionsPerformed) continue;
    }

    return stage;
  }
  return null;
}

export function getAvailableChoices(stage: ConversationStage): StageChoice[] {
  return stage.choices;
}

export function calculateTicketScores(scenario: TicketScenario, ticket: SessionTicket): TicketScoreBreakdown {
  const technicalScore = calculateTechnicalScore(scenario, ticket);
  const methodologyScore = calculateMethodologyScore(scenario, ticket);
  const securityScore = Math.max(0, Math.min(100, ticket.securityScore));
  const communicationScore = Math.max(0, Math.min(100, ticket.communicationScore));

  const overall = Math.round(
    technicalScore * 0.4 +
    methodologyScore * 0.25 +
    securityScore * 0.2 +
    communicationScore * 0.15,
  );

  return {
    technical: Math.round(technicalScore),
    methodology: Math.round(methodologyScore),
    security: Math.round(securityScore),
    communication: Math.round(communicationScore),
    overall,
  };
}

function calculateTechnicalScore(_scenario: TicketScenario, ticket: SessionTicket): number {
  if (!ticket.resolution) return 0;
  if (ticket.resolution.isCorrect) return 100;
  return ticket.resolution.partialCredit * 100;
}

function calculateMethodologyScore(scenario: TicketScenario, ticket: SessionTicket): number {
  const requiredIds = scenario.scoring.requiredActionIds;
  if (requiredIds.length === 0) return 100;

  const maxPoints = scenario.actions
    .filter(a => requiredIds.includes(a.id))
    .reduce((sum, a) => sum + a.methodologyPoints, 0);

  if (maxPoints === 0) return 100;

  const earnedPoints = scenario.actions
    .filter(a => requiredIds.includes(a.id) && ticket.performedActionIds.includes(a.id))
    .reduce((sum, a) => sum + a.methodologyPoints, 0);

  const bonusPoints = scenario.actions
    .filter(a => !requiredIds.includes(a.id) && ticket.performedActionIds.includes(a.id))
    .reduce((sum, a) => sum + a.methodologyPoints, 0);

  return Math.min(100, ((earnedPoints + bonusPoints * 0.5) / maxPoints) * 100);
}

export function generateShiftReport(session: HelpdeskSession): ShiftReport {
  const allResolved = session.resolvedTickets;
  const totalTickets = session.activeTickets.length + allResolved.length;
  const resolvedCount = allResolved.length;

  const escalatedCount = allResolved.filter(t => {
    const scenario = getScenarioById(t.scenarioId);
    return scenario?.scoring.shouldEscalate && t.status === 'escalated';
  }).length;

  const scores = allResolved
    .filter(t => t.finalScores)
    .map(t => t.finalScores!);

  const avg = (key: keyof TicketScoreBreakdown) =>
    scores.length > 0 ? Math.round(scores.reduce((s, sc) => s + sc[key], 0) / scores.length) : 0;

  const overallScore = avg('overall');
  const overallGrade = scoreToGrade(overallScore);

  const securityFlags: string[] = [];
  for (const ticket of allResolved) {
    const scenario = getScenarioById(ticket.scenarioId);
    if (!scenario) continue;
    if (scenario.scoring.securityCheckRequired && ticket.securityScore < 70) {
      securityFlags.push(`${ticket.ticketNumber}: ניקוד אבטחה נמוך (${Math.round(ticket.securityScore)})`);
    }
  }

  const highlights: string[] = [];
  if (resolvedCount === totalTickets) highlights.push('פתרת את כל הכרטיסים במשמרת');
  if (avg('communication') >= 85) highlights.push('תקשורת מצוינת עם המשתמשים');
  if (avg('security') >= 90) highlights.push('מודעות אבטחה גבוהה');
  if (avg('methodology') >= 80) highlights.push('מתודולוגיית פתרון בעיות מקצועית');
  if (escalatedCount > 0) highlights.push(`${escalatedCount} כרטיסים הוסלמו כנדרש`);

  const ticketBreakdown = allResolved.map(ticket => {
    const scenario = getScenarioById(ticket.scenarioId);
    const resolution = scenario?.resolutions.find(r => r.id === ticket.resolution?.id);
    return {
      ticketNumber: ticket.ticketNumber,
      subject: ticket.subjectHe,
      scores: ticket.finalScores ?? { technical: 0, methodology: 0, security: 0, communication: 0, overall: 0 },
      resolution: resolution?.labelHe ?? 'לא נפתר',
    };
  });

  return {
    shiftType: session.shiftType,
    totalTickets,
    resolvedCount,
    escalatedCount,
    avgTechnical: avg('technical'),
    avgMethodology: avg('methodology'),
    avgSecurity: avg('security'),
    avgCommunication: avg('communication'),
    overallGrade,
    overallScore,
    securityFlags,
    highlights,
    ticketBreakdown,
  };
}

function scoreToGrade(score: number): 'A' | 'B' | 'C' | 'D' | 'F' {
  if (score >= 90) return 'A';
  if (score >= 75) return 'B';
  if (score >= 60) return 'C';
  if (score >= 45) return 'D';
  return 'F';
}

export function getCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    account: 'חשבון',
    email: 'דוא"ל',
    connectivity: 'קישוריות',
    security: 'אבטחה',
    'device-management': 'ניהול מכשיר',
    hardware: 'חומרה',
    cloud: 'ענן',
    onboarding: 'קליטת עובד',
  };
  return labels[category] ?? category;
}

export function getPriorityLabel(priority: string): string {
  const labels: Record<string, string> = {
    low: 'נמוך',
    medium: 'בינוני',
    high: 'גבוה',
    critical: 'קריטי',
  };
  return labels[priority] ?? priority;
}

export function getPriorityColor(priority: string): string {
  const colors: Record<string, string> = {
    low: 'text-slate-400 bg-slate-500/10 border-slate-500/20',
    medium: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    high: 'text-orange-400 bg-orange-500/10 border-orange-500/20',
    critical: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
  };
  return colors[priority] ?? colors.medium;
}

export function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    open: 'פתוח',
    'in-progress': 'בטיפול',
    'pending-user': 'ממתין למשתמש',
    escalated: 'הוסלם',
    resolved: 'נפתר',
  };
  return labels[status] ?? status;
}
