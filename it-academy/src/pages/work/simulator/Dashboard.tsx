import { Inbox, CheckCircle2, Clock, AlertTriangle, ArrowUpRight, Flag } from 'lucide-react';
import type { SessionTicket } from '../../../types/helpdesk';
import {
  getCategoryLabel,
  getPriorityLabel,
  getPriorityColor,
  getStatusLabel,
} from '../../../lib/helpdeskEngine';

interface DashboardProps {
  activeTickets: SessionTicket[];
  resolvedTickets: SessionTicket[];
  gameMinute: number;
  onSelectTicket: (ticketNumber: string) => void;
  onEndShift: () => void;
}

export function Dashboard({ activeTickets, resolvedTickets, gameMinute, onSelectTicket, onEndShift }: DashboardProps) {
  const openCount = activeTickets.filter(t => t.status === 'open' || t.status === 'in-progress').length;
  const resolvedCount = resolvedTickets.length;
  const criticalCount = activeTickets.filter(t => t.priority === 'critical').length;

  return (
    <div className="min-h-full dark:bg-[#070b14] bg-slate-50 flex flex-col" dir="rtl">
      {/* Header */}
      <div className="dark:bg-[#060a11]/90 bg-white border-b dark:border-white/[0.05] border-slate-200 px-4 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
            <span className="text-xs font-semibold dark:text-emerald-400 text-emerald-600 uppercase tracking-wider">משמרת פעילה</span>
          </div>
          <div className="flex items-center gap-1.5 dark:text-slate-500 text-slate-400 text-xs">
            <Clock size={11} />
            <span>דקה {gameMinute}</span>
          </div>
        </div>
        <button
          onClick={onEndShift}
          className="text-xs font-semibold dark:text-slate-500 dark:hover:text-rose-400 text-slate-400 hover:text-rose-600 transition-colors px-3 py-1.5 rounded-lg dark:hover:bg-rose-500/10 hover:bg-rose-50"
        >
          סיים משמרת
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 max-w-4xl mx-auto w-full">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="dark:bg-white/[0.02] bg-white rounded-xl border dark:border-white/[0.06] border-slate-200 p-3 text-right">
            <div className="flex items-center gap-2 mb-1">
              <Inbox size={14} className="text-cyan-400" />
              <span className="text-[10px] font-semibold dark:text-slate-500 text-slate-400 uppercase tracking-wider">פעילים</span>
            </div>
            <p className="text-2xl font-black dark:text-white text-slate-900">{openCount}</p>
          </div>
          <div className="dark:bg-white/[0.02] bg-white rounded-xl border dark:border-white/[0.06] border-slate-200 p-3 text-right">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle2 size={14} className="text-emerald-400" />
              <span className="text-[10px] font-semibold dark:text-slate-500 text-slate-400 uppercase tracking-wider">נפתרו</span>
            </div>
            <p className="text-2xl font-black dark:text-white text-slate-900">{resolvedCount}</p>
          </div>
          <div className="dark:bg-white/[0.02] bg-white rounded-xl border dark:border-white/[0.06] border-slate-200 p-3 text-right">
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle size={14} className="text-rose-400" />
              <span className="text-[10px] font-semibold dark:text-slate-500 text-slate-400 uppercase tracking-wider">קריטיים</span>
            </div>
            <p className="text-2xl font-black dark:text-white text-slate-900">{criticalCount}</p>
          </div>
        </div>

        {/* Active Tickets */}
        <div>
          <p className="text-[10px] font-semibold dark:text-slate-500 text-slate-400 uppercase tracking-widest mb-2">כרטיסים פעילים</p>
          {activeTickets.length === 0 ? (
            <div className="dark:bg-white/[0.01] bg-slate-100 rounded-xl border dark:border-white/[0.04] border-slate-200 border-dashed p-8 text-center">
              <Inbox size={24} className="dark:text-slate-700 text-slate-300 mx-auto mb-2" />
              <p className="text-sm dark:text-slate-600 text-slate-400">אין כרטיסים פעילים</p>
            </div>
          ) : (
            <div className="space-y-2">
              {activeTickets
                .slice()
                .sort((a, b) => {
                  const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
                  return priorityOrder[a.priority] - priorityOrder[b.priority];
                })
                .map(ticket => (
                  <TicketRow key={ticket.ticketNumber} ticket={ticket} onClick={() => onSelectTicket(ticket.ticketNumber)} />
                ))}
            </div>
          )}
        </div>

        {/* Resolved Tickets */}
        {resolvedTickets.length > 0 && (
          <div>
            <p className="text-[10px] font-semibold dark:text-slate-500 text-slate-400 uppercase tracking-widest mb-2">כרטיסים שנסגרו</p>
            <div className="space-y-2">
              {resolvedTickets.slice().reverse().map(ticket => (
                <TicketRow key={ticket.ticketNumber} ticket={ticket} resolved />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface TicketRowProps {
  ticket: SessionTicket;
  onClick?: () => void;
  resolved?: boolean;
}

function TicketRow({ ticket, onClick, resolved }: TicketRowProps) {
  const priorityColor = getPriorityColor(ticket.priority);
  const isCritical = ticket.priority === 'critical';

  return (
    <button
      onClick={onClick}
      disabled={resolved}
      className={`w-full flex items-center gap-3 p-3.5 rounded-xl border text-right transition-all duration-150 ${
        resolved
          ? 'dark:bg-white/[0.01] bg-slate-50 dark:border-white/[0.03] border-slate-100 opacity-60 cursor-default'
          : isCritical
          ? 'dark:bg-rose-500/5 bg-rose-50 dark:border-rose-500/20 border-rose-200 dark:hover:bg-rose-500/10 hover:bg-rose-100'
          : 'dark:bg-white/[0.02] bg-white dark:border-white/[0.06] border-slate-200 dark:hover:bg-white/[0.05] hover:bg-slate-50'
      }`}
    >
      {isCritical && !resolved && (
        <Flag size={12} className="text-rose-400 flex-shrink-0" />
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-xs font-mono dark:text-slate-500 text-slate-400 flex-shrink-0">{ticket.ticketNumber}</span>
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border flex-shrink-0 ${priorityColor}`}>
            {getPriorityLabel(ticket.priority)}
          </span>
          <span className="text-[10px] dark:text-slate-600 text-slate-400 flex-shrink-0">{getCategoryLabel(ticket.category)}</span>
        </div>
        <p className={`text-sm font-medium truncate ${resolved ? 'dark:text-slate-500 text-slate-400' : 'dark:text-slate-200 text-slate-700'}`}>
          {ticket.subjectHe}
        </p>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        {resolved ? (
          <CheckCircle2 size={14} className="text-emerald-500" />
        ) : (
          <>
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
              ticket.status === 'in-progress'
                ? 'dark:text-cyan-400 dark:bg-cyan-500/10 text-cyan-700 bg-cyan-50'
                : 'dark:text-slate-500 dark:bg-white/[0.04] text-slate-400 bg-slate-100'
            }`}>
              {getStatusLabel(ticket.status)}
            </span>
            <ArrowUpRight size={14} className="dark:text-slate-600 text-slate-300" />
          </>
        )}
      </div>
    </button>
  );
}
