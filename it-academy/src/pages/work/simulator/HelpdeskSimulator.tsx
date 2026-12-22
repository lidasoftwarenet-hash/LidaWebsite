import { useState } from 'react';
import { useHelpdeskStore } from '../../../store/helpdeskStore';
import { ShiftSelection } from './ShiftSelection';
import { Dashboard } from './Dashboard';
import { TicketDetail } from './TicketDetail';
import { ResolutionModal } from './ResolutionModal';
import { ShiftReport } from './ShiftReport';
import { generateShiftReport } from '../../../lib/helpdeskEngine';
import { getScenarioById } from '../../../data/tickets';
import type { ResolutionOption } from '../../../types/helpdesk';

type View = 'shift-select' | 'dashboard' | 'ticket' | 'report';

interface HelpdeskSimulatorProps {
  onExit: () => void;
}

export function HelpdeskSimulator({ onExit }: HelpdeskSimulatorProps) {
  const {
    session,
    activeTicketId,
    startShift,
    endShift,
    clearSession,
    setActiveTicket,
    performAction,
    makeChoice,
    resolveTicket,
    escalateTicket,
  } = useHelpdeskStore();

  const [view, setView] = useState<View>(session?.status === 'active' ? 'dashboard' : 'shift-select');
  const [showResolutionModal, setShowResolutionModal] = useState(false);

  const activeTicket = session?.activeTickets.find(t => t.ticketNumber === activeTicketId) ?? null;
  const activeScenario = activeTicket ? getScenarioById(activeTicket.scenarioId) : null;

  function handleSelectShift(shiftType: 'short' | 'extended') {
    startShift(shiftType);
    setView('dashboard');
  }

  function handleSelectTicket(ticketNumber: string) {
    setActiveTicket(ticketNumber);
    setView('ticket');
  }

  function handleBackToDashboard() {
    setActiveTicket(null);
    setShowResolutionModal(false);
    setView('dashboard');
  }

  function handleEndShift() {
    endShift();
    setView('report');
  }

  function handleResolve(resolution: ResolutionOption) {
    if (!activeTicketId) return;
    setShowResolutionModal(false);
    resolveTicket(activeTicketId, resolution);
    setView('dashboard');
  }

  function handleEscalate() {
    if (!activeTicketId) return;
    setShowResolutionModal(false);
    escalateTicket(activeTicketId);
    setView('dashboard');
  }

  function handlePerformAction(actionId: string) {
    if (!activeTicketId) return;
    const action = activeScenario?.actions.find(a => a.id === actionId);
    if (action) performAction(activeTicketId, action);
  }

  function handleMakeChoice(stageId: string, choiceId: string) {
    if (!activeTicketId || !activeScenario) return;
    const stage = activeScenario.stages.find(s => s.id === stageId);
    const choice = stage?.choices.find(c => c.id === choiceId);
    if (choice) makeChoice(activeTicketId, stageId, choice);
  }

  function handleCloseAndExit() {
    clearSession();
    onExit();
  }

  if (view === 'shift-select') {
    return <ShiftSelection onSelectShift={handleSelectShift} onBack={onExit} />;
  }

  if (view === 'report' && session) {
    const report = generateShiftReport(session);
    return <ShiftReport report={report} onClose={handleCloseAndExit} />;
  }

  if (view === 'ticket' && activeTicket && activeScenario) {
    return (
      <>
        <TicketDetail
          ticket={activeTicket}
          scenario={activeScenario}
          onBack={handleBackToDashboard}
          onPerformAction={handlePerformAction}
          onMakeChoice={handleMakeChoice}
          onOpenResolution={() => setShowResolutionModal(true)}
        />
        {showResolutionModal && (
          <ResolutionModal
            scenario={activeScenario}
            ticket={activeTicket}
            onResolve={handleResolve}
            onEscalate={handleEscalate}
            onClose={() => setShowResolutionModal(false)}
          />
        )}
      </>
    );
  }

  if (session) {
    return (
      <Dashboard
        activeTickets={session.activeTickets}
        resolvedTickets={session.resolvedTickets}
        gameMinute={session.gameMinute}
        onSelectTicket={handleSelectTicket}
        onEndShift={handleEndShift}
      />
    );
  }

  return <ShiftSelection onSelectShift={handleSelectShift} onBack={onExit} />;
}
