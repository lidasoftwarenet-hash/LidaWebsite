import { X, CheckCircle2, AlertTriangle, ArrowUpRight } from 'lucide-react';
import type { ResolutionOption, SessionTicket } from '../../../types/helpdesk';
import type { TicketScenario } from '../../../types/helpdesk';

interface ResolutionModalProps {
  scenario: TicketScenario;
  ticket: SessionTicket;
  onResolve: (resolution: ResolutionOption) => void;
  onEscalate: () => void;
  onClose: () => void;
}

export function ResolutionModal({ scenario, ticket, onResolve, onEscalate, onClose }: ResolutionModalProps) {
  const performedActionIds = new Set(ticket.performedActionIds);

  function isResolutionAvailable(resolution: ResolutionOption): boolean {
    if (!resolution.requiresActionIds?.length) return true;
    return resolution.requiresActionIds.every(id => performedActionIds.has(id));
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg dark:bg-[#0d1424] bg-white rounded-2xl border dark:border-white/[0.08] border-slate-200 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b dark:border-white/[0.06] border-slate-100">
          <div>
            <p className="text-xs font-semibold dark:text-slate-500 text-slate-400 uppercase tracking-wider mb-0.5">סגירת כרטיס</p>
            <h3 className="font-bold dark:text-white text-slate-900">בחר פתרון</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg dark:hover:bg-white/[0.06] hover:bg-slate-100 dark:text-slate-500 text-slate-400 transition-colors">
            <X size={15} />
          </button>
        </div>

        {/* Resolution options */}
        <div className="p-4 space-y-2 max-h-[55vh] overflow-y-auto">
          {scenario.resolutions.map(resolution => {
            const available = isResolutionAvailable(resolution);
            return (
              <button
                key={resolution.id}
                onClick={() => available && onResolve(resolution)}
                disabled={!available}
                className={`w-full flex items-start gap-3 p-3.5 rounded-xl border text-right transition-all duration-150 ${
                  !available
                    ? 'dark:bg-white/[0.01] bg-slate-50 dark:border-white/[0.04] border-slate-100 opacity-50 cursor-not-allowed'
                    : 'dark:bg-white/[0.02] bg-white dark:border-white/[0.06] border-slate-200 dark:hover:bg-white/[0.05] hover:bg-slate-50 dark:hover:border-cyan-500/20 hover:border-cyan-200 cursor-pointer'
                }`}
              >
                <CheckCircle2 size={14} className={`mt-0.5 flex-shrink-0 ${available ? 'text-cyan-500' : 'dark:text-slate-700 text-slate-300'}`} />
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${available ? 'dark:text-slate-200 text-slate-700' : 'dark:text-slate-600 text-slate-400'}`}>
                    {resolution.labelHe}
                  </p>
                  {!available && resolution.requiresActionIds?.length && (
                    <p className="text-[10px] dark:text-slate-600 text-slate-400 mt-0.5">
                      דורש: {resolution.requiresActionIds.join(', ')}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Escalate option */}
        <div className="px-4 pb-4 pt-2 border-t dark:border-white/[0.05] border-slate-100">
          <button
            onClick={onEscalate}
            className="w-full flex items-center gap-2 justify-center p-3 rounded-xl border dark:border-amber-500/20 border-amber-200 dark:bg-amber-500/5 bg-amber-50 dark:text-amber-400 text-amber-600 dark:hover:bg-amber-500/10 hover:bg-amber-100 text-sm font-semibold transition-colors"
          >
            <ArrowUpRight size={14} />
            הסלם לטכנאי בכיר
          </button>
          <p className="text-[10px] dark:text-slate-600 text-slate-400 text-center mt-2">
            {scenario.scoring.shouldEscalate ? 'כרטיס זה דורש הסלמה לפי הנהלים' : 'הסלמה אפשרית אך לא נדרשת'}
          </p>
        </div>

        {/* Warning if no actions performed */}
        {ticket.performedActionIds.length === 0 && (
          <div className="mx-4 mb-4 flex items-start gap-2 p-3 rounded-xl dark:bg-amber-500/10 bg-amber-50 border dark:border-amber-500/20 border-amber-200">
            <AlertTriangle size={13} className="text-amber-400 mt-0.5 flex-shrink-0" />
            <p className="text-xs dark:text-amber-300/80 text-amber-700">לא בצעת אף פעולת אבחון — ציון המתודולוגיה יושפע.</p>
          </div>
        )}
      </div>
    </div>
  );
}
