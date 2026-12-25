import { useState } from 'react';
import {
  ArrowRight, Terminal, FileText, Globe, Shield, Monitor, Server, Printer,
  Network, ChevronRight, CheckCircle2, AlertTriangle, Send, Wrench,
} from 'lucide-react';
import type { SessionTicket, TicketScenario, ConversationStage, DiagnosticOutput, ChatMessage } from '../../../types/helpdesk';
import type { ActionToolType, DiagOutputType } from '../../../types/helpdesk';
import { getEmployeeById, getDeviceById } from '../../../data/company';
import { getCurrentStage } from '../../../lib/helpdeskEngine';

const TOOL_ICONS: Record<ActionToolType, React.ReactNode> = {
  'active-directory': <Server size={12} />,
  'entra-id': <Shield size={12} />,
  'exchange': <Globe size={12} />,
  'intune': <Monitor size={12} />,
  'jamf': <Monitor size={12} />,
  'event-log': <FileText size={12} />,
  'terminal': <Terminal size={12} />,
  'network': <Network size={12} />,
  'sharepoint': <Globe size={12} />,
  'hardware': <Printer size={12} />,
  'portal': <Globe size={12} />,
};

const TOOL_LABELS: Record<ActionToolType, string> = {
  'active-directory': 'AD',
  'entra-id': 'Entra ID',
  'exchange': 'Exchange',
  'intune': 'Intune',
  'jamf': 'Jamf',
  'event-log': 'Event Log',
  'terminal': 'Terminal',
  'network': 'Network',
  'sharepoint': 'SharePoint',
  'hardware': 'Hardware',
  'portal': 'Portal',
};

const OUTPUT_STYLES: Record<DiagOutputType, { bg: string; border: string; headerColor: string; textColor: string }> = {
  terminal: { bg: 'bg-[#0d1117]', border: 'border-green-900/30', headerColor: 'text-green-400', textColor: 'text-green-300' },
  'event-log': { bg: 'bg-[#080d18]', border: 'border-blue-900/30', headerColor: 'text-blue-400', textColor: 'text-blue-200' },
  portal: { bg: 'bg-[#0a0f1c]', border: 'border-violet-900/30', headerColor: 'text-violet-400', textColor: 'text-slate-300' },
  'hardware-report': { bg: 'bg-[#0a0a10]', border: 'border-amber-900/30', headerColor: 'text-amber-400', textColor: 'text-slate-300' },
  report: { bg: 'bg-[#080d14]', border: 'border-slate-800', headerColor: 'text-slate-400', textColor: 'text-slate-300' },
};

interface TicketDetailProps {
  ticket: SessionTicket;
  scenario: TicketScenario;
  onBack: () => void;
  onPerformAction: (actionId: string) => void;
  onMakeChoice: (stageId: string, choiceId: string) => void;
  onOpenResolution: () => void;
}

export function TicketDetail({
  ticket,
  scenario,
  onBack,
  onPerformAction,
  onMakeChoice,
  onOpenResolution,
}: TicketDetailProps) {
  const [activeActionId, setActiveActionId] = useState<string | null>(null);
  const [view, setView] = useState<'chat' | 'tools'>('chat');

  const employee = getEmployeeById(ticket.employeeId);
  const device = ticket.scenarioId ? getDeviceById(scenario.deviceId ?? '') : undefined;
  const currentStage = getCurrentStage(scenario, ticket);

  const activeAction = activeActionId ? scenario.actions.find(a => a.id === activeActionId) : null;
  const activeOutput = activeAction?.output ?? null;
  const outputStyle = activeOutput ? OUTPUT_STYLES[activeOutput.type] : null;

  function handleActionClick(actionId: string) {
    setActiveActionId(actionId);
    setView('tools');
    if (!ticket.performedActionIds.includes(actionId)) {
      onPerformAction(actionId);
    }
  }

  return (
    <div className="min-h-full dark:bg-[#070b14] bg-slate-50 flex flex-col" dir="rtl">
      {/* Header */}
      <div className="dark:bg-[#060a11]/90 bg-white border-b dark:border-white/[0.05] border-slate-200 px-4 py-3 flex max-sm:flex-wrap items-center gap-3">
        <button
          onClick={onBack}
          className="p-1.5 rounded-lg dark:text-slate-500 text-slate-400 dark:hover:text-slate-300 dark:hover:bg-white/[0.06] hover:bg-slate-100 transition-colors flex-shrink-0"
        >
          <ArrowRight size={15} />
        </button>
        <div className="flex max-sm:order-last max-sm:basis-full max-sm:flex-wrap items-center gap-2 flex-1 min-w-0">
          <span className="text-xs font-mono dark:text-slate-500 text-slate-400 flex-shrink-0">{ticket.ticketNumber}</span>
          <span className="text-sm font-semibold dark:text-white text-slate-800 truncate">{ticket.subjectHe}</span>
        </div>
        <div className="flex mr-auto gap-1 flex-shrink-0">
          <button
            onClick={() => setView('chat')}
            className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${view === 'chat' ? 'dark:bg-cyan-500/15 bg-cyan-100 dark:text-cyan-400 text-cyan-700' : 'dark:text-slate-500 text-slate-400 dark:hover:text-slate-300'}`}
          >
            שיחה
          </button>
          <button
            onClick={() => setView('tools')}
            className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${view === 'tools' ? 'dark:bg-cyan-500/15 bg-cyan-100 dark:text-cyan-400 text-cyan-700' : 'dark:text-slate-500 text-slate-400 dark:hover:text-slate-300'}`}
          >
            כלים {ticket.performedActionIds.length > 0 && `(${ticket.performedActionIds.length})`}
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Sidebar: Employee + Device Info */}
        <div className="lg:w-64 xl:w-72 flex-shrink-0 dark:bg-[#060a11] bg-slate-100 border-b lg:border-b-0 lg:border-l dark:border-white/[0.05] border-slate-200 overflow-y-auto">
          <div className="p-3 space-y-3">
            {/* Employee */}
            {employee && (
              <div>
                <p className="text-[9px] font-semibold dark:text-slate-600 text-slate-400 uppercase tracking-widest mb-1.5">עובד</p>
                <div className="dark:bg-white/[0.02] bg-white border dark:border-white/[0.05] border-slate-200 rounded-xl p-3">
                  <p className="text-sm font-semibold dark:text-white text-slate-800">{employee.nameHe}</p>
                  <p className="text-[10px] dark:text-slate-500 text-slate-400">{employee.role}</p>
                  <p className="text-[10px] dark:text-slate-500 text-slate-400">{employee.department}</p>
                  <div className="mt-2 pt-2 border-t dark:border-white/[0.04] border-slate-100 space-y-1">
                    <p className="text-[10px] font-mono dark:text-cyan-400 text-cyan-600">{employee.email}</p>
                    {employee.extension && (
                      <p className="text-[10px] dark:text-slate-500 text-slate-400">שלוחה: {employee.extension}</p>
                    )}
                  </div>
                  {scenario.callerUnverified && (
                    <div className="mt-2 flex items-center gap-1.5 p-2 rounded-lg dark:bg-amber-500/10 bg-amber-50 border dark:border-amber-500/20 border-amber-200">
                      <AlertTriangle size={11} className="text-amber-400 flex-shrink-0" />
                      <p className="text-[10px] dark:text-amber-300 text-amber-700 font-semibold">זהות לא מאומתת</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Device */}
            {device && (
              <div>
                <p className="text-[9px] font-semibold dark:text-slate-600 text-slate-400 uppercase tracking-widest mb-1.5">מכשיר</p>
                <div className="dark:bg-white/[0.02] bg-white border dark:border-white/[0.05] border-slate-200 rounded-xl p-3">
                  <p className="text-xs font-mono font-semibold dark:text-cyan-400 text-cyan-600">{device.hostname}</p>
                  <p className="text-[10px] dark:text-slate-500 text-slate-400 mt-0.5">{device.model}</p>
                  <div className="mt-2 space-y-1">
                    {device.specs.slice(0, 3).map(spec => (
                      <div key={spec.key} className="flex justify-between gap-2 text-[10px]">
                        <span className="dark:text-slate-600 text-slate-400 flex-shrink-0">{spec.key}</span>
                        <span className="dark:text-slate-400 text-slate-500 ltr text-left truncate">{spec.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Actions performed */}
            {ticket.performedActionIds.length > 0 && (
              <div>
                <p className="text-[9px] font-semibold dark:text-slate-600 text-slate-400 uppercase tracking-widest mb-1.5">
                  פעולות ({ticket.performedActionIds.length})
                </p>
                <div className="space-y-1">
                  {ticket.performedActionIds.map(actionId => {
                    const action = scenario.actions.find(a => a.id === actionId);
                    if (!action) return null;
                    return (
                      <button
                        key={actionId}
                        onClick={() => handleActionClick(actionId)}
                        className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-right transition-colors ${
                          activeActionId === actionId
                            ? 'dark:bg-cyan-500/10 bg-cyan-50 dark:border-cyan-500/20 border-cyan-200 border'
                            : 'dark:hover:bg-white/[0.04] hover:bg-slate-200/60'
                        }`}
                      >
                        <CheckCircle2 size={11} className="text-cyan-500 flex-shrink-0" />
                        <span className="text-[10px] dark:text-slate-400 text-slate-500 truncate flex-1 text-right">{action.labelHe}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Main Area */}
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
          {view === 'chat' ? (
            <ChatView
              ticket={ticket}
              currentStage={currentStage}
              onMakeChoice={onMakeChoice}
              onOpenResolution={onOpenResolution}
            />
          ) : (
            <ToolsView
              scenario={scenario}
              ticket={ticket}
              activeActionId={activeActionId}
              activeOutput={activeOutput}
              outputStyle={outputStyle}
              onActionClick={handleActionClick}
            />
          )}
        </div>
      </div>
    </div>
  );
}

interface ChatViewProps {
  ticket: SessionTicket;
  currentStage: ConversationStage | null;
  onMakeChoice: (stageId: string, choiceId: string) => void;
  onOpenResolution: () => void;
}

function ChatView({ ticket, currentStage, onMakeChoice, onOpenResolution }: ChatViewProps) {
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Chat messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {ticket.chatHistory.map(message => (
          <ChatBubble key={message.id} message={message} />
        ))}
      </div>

      {/* Choices or resolve */}
      <div className="border-t dark:border-white/[0.05] border-slate-200 p-3 dark:bg-[#060a11] bg-white">
        {currentStage ? (
          <div className="space-y-1.5">
            <p className="text-[10px] font-semibold dark:text-slate-600 text-slate-400 uppercase tracking-wider mb-2">בחר תגובה:</p>
            {currentStage.choices.map(choice => (
              <button
                key={choice.id}
                onClick={() => onMakeChoice(currentStage.id, choice.id)}
                className="w-full flex items-start gap-2 px-3 py-2.5 rounded-xl border dark:bg-white/[0.02] bg-slate-50 dark:border-white/[0.06] border-slate-200 text-right dark:hover:bg-cyan-500/5 hover:bg-cyan-50 dark:hover:border-cyan-500/20 hover:border-cyan-200 transition-colors group"
              >
                <Send size={12} className="mt-0.5 dark:text-slate-600 text-slate-300 flex-shrink-0 group-hover:text-cyan-500 transition-colors" />
                <span className="text-xs dark:text-slate-300 text-slate-600">{choice.textHe}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs dark:text-slate-500 text-slate-400">השיחה הסתיימה. מוכן לסגור את הכרטיס?</p>
            <button
              onClick={onOpenResolution}
              className="inline-flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold rounded-xl transition-colors flex-shrink-0"
            >
              <Wrench size={12} />
              סגור כרטיס
            </button>
          </div>
        )}
        {currentStage && (
          <div className="mt-2 flex justify-end">
            <button
              onClick={onOpenResolution}
              className="text-xs dark:text-slate-600 dark:hover:text-slate-400 text-slate-400 hover:text-slate-600 transition-colors"
            >
              סגור כרטיס מוקדם ←
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function ChatBubble({ message }: { message: ChatMessage }) {
  if (message.sender === 'system') {
    return (
      <div className="flex justify-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full dark:bg-white/[0.04] bg-slate-100 border dark:border-white/[0.06] border-slate-200">
          <Terminal size={10} className="dark:text-slate-500 text-slate-400 flex-shrink-0" />
          <span className="text-[10px] dark:text-slate-500 text-slate-400">{message.text}</span>
        </div>
      </div>
    );
  }

  const isEmployee = message.sender === 'employee';
  return (
    <div className={`flex gap-2 ${isEmployee ? 'flex-row-reverse' : 'flex-row'}`}>
      <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-[10px] font-bold mt-0.5 ${
        isEmployee ? 'dark:bg-cyan-500/15 bg-cyan-100 dark:text-cyan-400 text-cyan-700' : 'dark:bg-violet-500/15 bg-violet-100 dark:text-violet-400 text-violet-700'
      }`}>
        {isEmployee ? 'ע' : 'IT'}
      </div>
      <div className={`max-w-[80%] px-3 py-2 rounded-xl text-sm leading-relaxed ${
        isEmployee
          ? 'dark:bg-white/[0.04] bg-slate-100 dark:text-slate-200 text-slate-700 rounded-tl-sm'
          : 'dark:bg-violet-500/10 bg-violet-50 dark:text-violet-100 text-violet-900 rounded-tr-sm'
      }`}>
        {message.text}
      </div>
    </div>
  );
}

interface ToolsViewProps {
  scenario: TicketScenario;
  ticket: SessionTicket;
  activeActionId: string | null;
  activeOutput: DiagnosticOutput | null;
  outputStyle: { bg: string; border: string; headerColor: string; textColor: string } | null;
  onActionClick: (actionId: string) => void;
}

function ToolsView({ scenario, ticket, activeActionId, activeOutput, outputStyle, onActionClick }: ToolsViewProps) {
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Action buttons */}
      <div className="p-3 border-b dark:border-white/[0.04] border-slate-200 overflow-y-auto max-h-52">
        <p className="text-[10px] font-semibold dark:text-slate-600 text-slate-400 uppercase tracking-widest mb-2">פעולות אבחון</p>
        <div className="space-y-1.5">
          {scenario.actions.map(action => {
            const isUsed = ticket.performedActionIds.includes(action.id);
            const isActive = activeActionId === action.id;
            return (
              <button
                key={action.id}
                onClick={() => onActionClick(action.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-right transition-all duration-150 ${
                  isActive
                    ? 'dark:bg-cyan-500/10 bg-cyan-50 dark:border-cyan-500/25 border-cyan-300 dark:text-cyan-300 text-cyan-700'
                    : isUsed
                    ? 'dark:bg-white/[0.02] bg-slate-50 dark:border-white/[0.05] border-slate-200 dark:text-slate-500 text-slate-500 opacity-70'
                    : 'dark:bg-white/[0.02] bg-white dark:border-white/[0.06] border-slate-200 dark:text-slate-300 text-slate-700 dark:hover:bg-white/[0.05] hover:bg-slate-50'
                }`}
              >
                <div className={`flex-shrink-0 ${isActive ? 'text-cyan-400' : isUsed ? 'dark:text-slate-600 text-slate-400' : 'dark:text-slate-500 text-slate-400'}`}>
                  {TOOL_ICONS[action.toolType]}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate">{action.labelHe}</p>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <span className="text-[9px] dark:text-slate-700 text-slate-400 font-mono">{TOOL_LABELS[action.toolType]}</span>
                  {isUsed ? <CheckCircle2 size={11} className="text-cyan-500" /> : <ChevronRight size={11} className="dark:text-slate-700 text-slate-400" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Output viewer */}
      <div className="flex-1 p-3 overflow-hidden flex flex-col min-h-0">
        {!activeOutput ? (
          <div className="flex-1 flex items-center justify-center dark:bg-white/[0.01] bg-slate-100 rounded-xl border dark:border-white/[0.04] border-slate-200 border-dashed">
            <div className="text-center">
              <Terminal size={20} className="dark:text-slate-700 text-slate-300 mx-auto mb-2" />
              <p className="text-xs dark:text-slate-600 text-slate-400">לחץ על פעולת אבחון כדי לראות פלט</p>
            </div>
          </div>
        ) : (
          <div className={`flex-1 flex flex-col rounded-xl border overflow-hidden ${outputStyle!.bg} ${outputStyle!.border}`}>
            <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-white/[0.05]">
              <div className="flex items-center gap-2">
                <span className={`text-[9px] font-mono font-semibold uppercase tracking-wider ${outputStyle!.headerColor}`}>
                  {activeOutput.type}
                </span>
                {activeOutput.isAnomalous && (
                  <span className="inline-flex items-center gap-1 text-[9px] text-rose-400 bg-rose-500/10 border border-rose-500/20 px-1.5 py-0.5 rounded font-semibold">
                    <AlertTriangle size={8} />
                    חריגה
                  </span>
                )}
              </div>
              <span className={`text-[10px] font-medium truncate ${outputStyle!.headerColor}`}>{activeOutput.title}</span>
            </div>
            <div className="flex-1 overflow-y-auto p-3 font-mono text-xs leading-relaxed" dir="ltr">
              {activeOutput.lines.map((line, index) => {
                const isHighlighted = activeOutput.highlightLines?.includes(index);
                return (
                  <div
                    key={index}
                    className={`${
                      isHighlighted
                        ? 'bg-yellow-500/15 text-yellow-200 -mx-3 px-3 rounded'
                        : line.startsWith('⚠')
                        ? 'text-rose-300'
                        : line === ''
                        ? 'h-2.5'
                        : outputStyle!.textColor
                    }`}
                  >
                    {line || '\u00A0'}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
