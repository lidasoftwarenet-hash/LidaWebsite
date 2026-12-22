import { create } from 'zustand';
import type {
  HelpdeskSession,
  SessionTicket,
  ChatMessage,
  TicketAction,
  StageChoice,
  ResolutionOption,
} from '../types/helpdesk';
import type { XPEventType } from '../types/progression';
import {
  createHelpdeskSession,
  createSessionTicket,
  formatTicketNumber,
  calculateTicketScores,
  getDeliveryMinutes,
  generateShiftReport,
} from '../lib/helpdeskEngine';
import { getScenarioById } from '../data/tickets';
import { loadHelpdeskSession, saveHelpdeskSession, clearHelpdeskSession } from '../lib/storage';
import { useProgressionStore } from './progressionStore';

interface HelpdeskStore {
  session: HelpdeskSession | null;
  activeTicketId: string | null;

  startShift: (shiftType: 'short' | 'extended') => void;
  endShift: () => void;
  resumeSession: () => void;
  clearSession: () => void;

  advanceTime: (minutes: number) => void;
  setActiveTicket: (ticketNumber: string | null) => void;

  performAction: (ticketNumber: string, action: TicketAction) => void;
  makeChoice: (ticketNumber: string, stageId: string, choice: StageChoice) => void;
  resolveTicket: (ticketNumber: string, resolution: ResolutionOption) => void;
  escalateTicket: (ticketNumber: string) => void;
}

export const useHelpdeskStore = create<HelpdeskStore>((set, get) => ({
  session: null,
  activeTicketId: null,

  startShift(shiftType) {
    const session = createHelpdeskSession(shiftType);
    const updatedSession = deliverDueTickets(session);
    saveHelpdeskSession(updatedSession);
    set({ session: updatedSession, activeTicketId: null });
  },

  endShift() {
    const { session } = get();
    if (!session) return;
    const completed: HelpdeskSession = { ...session, status: 'completed' };
    saveHelpdeskSession(completed);
    set({ session: completed });

    const report = generateShiftReport(completed);
    const shiftEventType: XPEventType =
      report.overallGrade === 'A' ? 'helpdesk_shift_grade_a' :
      report.overallGrade === 'B' ? 'helpdesk_shift_grade_b' :
      'helpdesk_shift_grade_c';
    const shiftLabel = session.shiftType === 'short' ? 'משמרת קצרה הושלמה' : 'משמרת מורחבת הושלמה';
    useProgressionStore.getState().awardXP({
      type: shiftEventType,
      key: `hd-shift:${session.id}`,
      labelHe: shiftLabel,
    });
  },

  resumeSession() {
    const session = loadHelpdeskSession();
    if (session && session.status === 'active') {
      set({ session, activeTicketId: null });
    }
  },

  clearSession() {
    clearHelpdeskSession();
    set({ session: null, activeTicketId: null });
  },

  advanceTime(minutes) {
    const { session } = get();
    if (!session || session.status !== 'active') return;
    const newMinute = session.gameMinute + minutes;
    const updated = deliverDueTickets({ ...session, gameMinute: newMinute });
    saveHelpdeskSession(updated);
    set({ session: updated });
  },

  setActiveTicket(ticketNumber) {
    const { session } = get();
    if (!session) return;
    if (ticketNumber) {
      const ticket = session.activeTickets.find(t => t.ticketNumber === ticketNumber);
      if (ticket && ticket.status === 'open') {
        const updatedTickets = session.activeTickets.map(t =>
          t.ticketNumber === ticketNumber ? { ...t, status: 'in-progress' as const } : t,
        );
        const updated: HelpdeskSession = { ...session, activeTickets: updatedTickets };
        saveHelpdeskSession(updated);
        set({ session: updated, activeTicketId: ticketNumber });
        return;
      }
    }
    set({ activeTicketId: ticketNumber });
  },

  performAction(ticketNumber, action) {
    const { session } = get();
    if (!session) return;

    const ticketIndex = session.activeTickets.findIndex(t => t.ticketNumber === ticketNumber);
    if (ticketIndex === -1) return;

    const ticket = session.activeTickets[ticketIndex];
    if (ticket.performedActionIds.includes(action.id)) return;

    const systemMessage: ChatMessage = {
      id: `msg-${Date.now()}-action-${action.id}`,
      sender: 'system',
      text: action.chatSummaryHe,
      gameMinute: session.gameMinute,
      actionId: action.id,
    };

    const updatedTicket: SessionTicket = {
      ...ticket,
      performedActionIds: [...ticket.performedActionIds, action.id],
      chatHistory: [...ticket.chatHistory, systemMessage],
    };

    const updatedTickets = [...session.activeTickets];
    updatedTickets[ticketIndex] = updatedTicket;
    const updated: HelpdeskSession = { ...session, activeTickets: updatedTickets };
    saveHelpdeskSession(updated);
    set({ session: updated });
  },

  makeChoice(ticketNumber, stageId, choice) {
    const { session } = get();
    if (!session) return;

    const ticketIndex = session.activeTickets.findIndex(t => t.ticketNumber === ticketNumber);
    if (ticketIndex === -1) return;

    const ticket = session.activeTickets[ticketIndex];
    const scenario = getScenarioById(ticket.scenarioId);
    if (!scenario) return;

    const itMessage: ChatMessage = {
      id: `msg-${Date.now()}-it`,
      sender: 'it',
      text: choice.textHe,
      gameMinute: session.gameMinute,
      stageId,
      choiceId: choice.id,
    };

    const newMessages: ChatMessage[] = [itMessage];

    if (choice.employeeReplyHe) {
      const nextStageId = choice.unlocksStageId;
      const nextStage = nextStageId ? scenario.stages.find(s => s.id === nextStageId) : null;
      const employeeMessage: ChatMessage = {
        id: `msg-${Date.now()}-emp`,
        sender: 'employee',
        text: choice.employeeReplyHe,
        gameMinute: session.gameMinute + 1,
        stageId: nextStageId,
      };
      newMessages.push(employeeMessage);

      if (nextStage && choice.unlocksStageId !== stageId) {
        const followUpMessage: ChatMessage = {
          id: `msg-${Date.now()}-emp2`,
          sender: 'employee',
          text: nextStage.employeeMessage,
          gameMinute: session.gameMinute + 1,
          stageId: nextStage.id,
        };
        newMessages.push(followUpMessage);
      }
    }

    const newCommunicationScore = ticket.communicationScore + choice.communicationImpact;
    const newSecurityScore = ticket.securityScore + (choice.securityImpact ?? 0);

    const updatedTicket: SessionTicket = {
      ...ticket,
      completedStageIds: [...ticket.completedStageIds, stageId],
      chatHistory: [...ticket.chatHistory, ...newMessages],
      communicationScore: newCommunicationScore,
      securityScore: newSecurityScore,
    };

    const updatedTickets = [...session.activeTickets];
    updatedTickets[ticketIndex] = updatedTicket;
    const updated: HelpdeskSession = {
      ...session,
      activeTickets: updatedTickets,
      gameMinute: session.gameMinute + 2,
    };
    const withDelivery = deliverDueTickets(updated);
    saveHelpdeskSession(withDelivery);
    set({ session: withDelivery });
  },

  resolveTicket(ticketNumber, resolution) {
    const { session } = get();
    if (!session) return;

    const ticketIndex = session.activeTickets.findIndex(t => t.ticketNumber === ticketNumber);
    if (ticketIndex === -1) return;

    const ticket = session.activeTickets[ticketIndex];
    const scenario = getScenarioById(ticket.scenarioId);
    if (!scenario) return;

    const resolvedTicket: SessionTicket = {
      ...ticket,
      status: 'resolved',
      resolvedAtMinute: session.gameMinute,
      resolution: {
        id: resolution.id,
        isCorrect: resolution.isCorrect,
        partialCredit: resolution.partialCredit,
      },
    };

    const finalScores = calculateTicketScores(scenario, resolvedTicket);
    const withScores: SessionTicket = { ...resolvedTicket, finalScores };

    const updatedActive = session.activeTickets.filter(t => t.ticketNumber !== ticketNumber);
    const updated: HelpdeskSession = {
      ...session,
      activeTickets: updatedActive,
      resolvedTickets: [...session.resolvedTickets, withScores],
      gameMinute: session.gameMinute + 3,
    };
    const withDelivery = deliverDueTickets(updated);
    saveHelpdeskSession(withDelivery);
    set({ session: withDelivery, activeTicketId: null });

    if (resolution.isCorrect) {
      useProgressionStore.getState().awardXP({
        type: 'helpdesk_ticket_correct',
        key: `hd-ticket:${ticket.scenarioId}`,
        labelHe: 'כרטיס תמיכה נפתר בהצלחה',
      });
    } else if (resolution.partialCredit > 0) {
      useProgressionStore.getState().awardXP({
        type: 'helpdesk_ticket_partial',
        key: `hd-ticket-partial:${ticket.scenarioId}`,
        labelHe: 'כרטיס תמיכה טופל',
      });
    }
  },

  escalateTicket(ticketNumber) {
    const { session } = get();
    if (!session) return;

    const ticketIndex = session.activeTickets.findIndex(t => t.ticketNumber === ticketNumber);
    if (ticketIndex === -1) return;

    const ticket = session.activeTickets[ticketIndex];
    const scenario = getScenarioById(ticket.scenarioId);
    if (!scenario) return;

    const escalatedTicket: SessionTicket = {
      ...ticket,
      status: 'escalated',
      resolvedAtMinute: session.gameMinute,
      resolution: {
        id: 'escalated',
        isCorrect: scenario.scoring.shouldEscalate,
        partialCredit: scenario.scoring.shouldEscalate ? 0.7 : 0.1,
      },
    };

    const finalScores = calculateTicketScores(scenario, escalatedTicket);
    const withScores: SessionTicket = { ...escalatedTicket, finalScores };

    const updatedActive = session.activeTickets.filter(t => t.ticketNumber !== ticketNumber);
    const updated: HelpdeskSession = {
      ...session,
      activeTickets: updatedActive,
      resolvedTickets: [...session.resolvedTickets, withScores],
      gameMinute: session.gameMinute + 2,
    };
    const withDelivery = deliverDueTickets(updated);
    saveHelpdeskSession(withDelivery);
    set({ session: withDelivery, activeTicketId: null });

    if (scenario.scoring.shouldEscalate) {
      useProgressionStore.getState().awardXP({
        type: 'helpdesk_ticket_correct',
        key: `hd-ticket:${ticket.scenarioId}`,
        labelHe: 'כרטיס הוסלם כנדרש',
      });
    }
  },
}));

function deliverDueTickets(session: HelpdeskSession): HelpdeskSession {
  const deliveryMinutes = getDeliveryMinutes(session.shiftType);
  let updated = { ...session };

  while (
    updated.nextDeliveryIndex < deliveryMinutes.length &&
    updated.pendingTicketScenarioIds.length > 0 &&
    updated.gameMinute >= deliveryMinutes[updated.nextDeliveryIndex]
  ) {
    const scenarioId = updated.pendingTicketScenarioIds[0];
    const scenario = getScenarioById(scenarioId);
    if (!scenario) {
      updated = {
        ...updated,
        pendingTicketScenarioIds: updated.pendingTicketScenarioIds.slice(1),
        nextDeliveryIndex: updated.nextDeliveryIndex + 1,
      };
      continue;
    }

    const newCounter = updated.ticketCounter + 1;
    const ticketNumber = formatTicketNumber(newCounter);
    const newTicket = createSessionTicket(scenario, ticketNumber, updated.gameMinute);

    updated = {
      ...updated,
      ticketCounter: newCounter,
      pendingTicketScenarioIds: updated.pendingTicketScenarioIds.slice(1),
      activeTickets: [...updated.activeTickets, newTicket],
      nextDeliveryIndex: updated.nextDeliveryIndex + 1,
    };
  }

  return updated;
}
