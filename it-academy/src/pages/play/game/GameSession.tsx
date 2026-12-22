import { useState } from 'react';
import {
  Terminal, FileText, Cpu, Network, Globe, Settings,
  ChevronRight, CheckCircle2, AlertTriangle, ArrowRight,
  User, Monitor,
} from 'lucide-react';
import { getDifficultyLabel, getDifficultyColor, getCategoryLabel } from '../../../lib/scenarioEngine';
import type { TroubleshootingScenario, ActionCategory, OutputType } from '../../../types/troubleshooting';

interface GameSessionProps {
  scenario: TroubleshootingScenario;
  usedActionIds: string[];
  onActionUsed: (actionId: string) => void;
  onDiagnose: () => void;
  onAbandon: () => void;
}

const CATEGORY_ICONS: Record<ActionCategory, React.ReactNode> = {
  terminal: <Terminal size={12} />,
  'event-log': <FileText size={12} />,
  hardware: <Cpu size={12} />,
  network: <Network size={12} />,
  portal: <Globe size={12} />,
  system: <Settings size={12} />,
};

const CATEGORY_LABEL: Record<ActionCategory, string> = {
  terminal: 'Terminal',
  'event-log': 'Event Log',
  hardware: 'Hardware',
  network: 'Network',
  portal: 'Portal',
  system: 'System',
};

const OUTPUT_STYLES: Record<OutputType, { bg: string; border: string; headerColor: string; textColor: string }> = {
  terminal: { bg: 'bg-[#0d1117]', border: 'border-green-900/30', headerColor: 'text-green-400', textColor: 'text-green-300' },
  'event-log': { bg: 'bg-[#080d18]', border: 'border-blue-900/30', headerColor: 'text-blue-400', textColor: 'text-blue-200' },
  portal: { bg: 'bg-[#0a0f1c]', border: 'border-violet-900/30', headerColor: 'text-violet-400', textColor: 'text-slate-300' },
  'hardware-report': { bg: 'bg-[#0a0a10]', border: 'border-amber-900/30', headerColor: 'text-amber-400', textColor: 'text-slate-300' },
  report: { bg: 'bg-[#080d14]', border: 'border-slate-800', headerColor: 'text-slate-400', textColor: 'text-slate-300' },
};

const PRIORITY_COLORS: Record<string, string> = {
  low: 'text-slate-400 bg-slate-500/10 border-slate-500/20',
  medium: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  high: 'text-orange-400 bg-orange-500/10 border-orange-500/20',
  critical: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
};

const PRIORITY_LABELS: Record<string, string> = {
  low: 'נמוך',
  medium: 'בינוני',
  high: 'גבוה',
  critical: 'קריטי',
};

export function GameSession({ scenario, usedActionIds, onActionUsed, onDiagnose, onAbandon }: GameSessionProps) {
  const [activeActionId, setActiveActionId] = useState<string | null>(null);

  function handleActionClick(actionId: string) {
    setActiveActionId(actionId);
    if (!usedActionIds.includes(actionId)) {
      onActionUsed(actionId);
    }
  }

  const activeAction = activeActionId ? scenario.actions.find(a => a.id === activeActionId) : null;
  const activeOutput = activeAction?.output ?? null;
  const outputStyle = activeOutput ? OUTPUT_STYLES[activeOutput.type] : null;

  return (
    <div className="min-h-full dark:bg-[#070b14] bg-slate-50 flex flex-col" dir="rtl">

      {/* Session Header */}
      <div className="dark:bg-[#060a11]/90 bg-white border-b dark:border-white/[0.05] border-slate-200 px-4 py-3 flex items-center gap-3">
        <button
          onClick={onAbandon}
          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/[0.06] transition-colors flex-shrink-0"
        >
          <ArrowRight size={15} />
        </button>
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <span className="text-sm font-semibold text-white truncate">{scenario.titleHe}</span>
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-lg border flex-shrink-0 ${getDifficultyColor(scenario.difficulty)}`}>
            {getDifficultyLabel(scenario.difficulty)}
          </span>
          <span className="text-xs text-slate-600 flex-shrink-0 hidden sm:block">{getCategoryLabel(scenario.category)}</span>
        </div>
        <div className="text-xs text-slate-600 flex-shrink-0">
          {usedActionIds.length}/{scenario.actions.length} פעולות
        </div>
      </div>

      {/* Main Content */}
      <div className="flex flex-col lg:flex-row flex-1 gap-0 overflow-hidden">

        {/* RIGHT: Ticket + System Info + History */}
        <div className="lg:w-72 xl:w-80 flex-shrink-0 dark:bg-[#060a11] bg-slate-100 border-b lg:border-b-0 lg:border-l dark:border-white/[0.05] border-slate-200 overflow-y-auto">
          <div className="p-4 space-y-4">

            {/* Ticket */}
            <div>
              <p className="text-[10px] font-semibold text-slate-600 uppercase tracking-widest mb-2">פנייה</p>
              <div className="dark:bg-white/[0.02] bg-white border dark:border-white/[0.05] border-slate-200 rounded-xl p-3.5">
                <div className="flex items-start justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-cyan-500/15 flex items-center justify-center flex-shrink-0">
                      <User size={12} className="text-cyan-400" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-white">{scenario.ticket.from}</p>
                      <p className="text-[10px] text-slate-600">{scenario.ticket.role}</p>
                    </div>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border flex-shrink-0 ${PRIORITY_COLORS[scenario.ticket.priority]}`}>
                    {PRIORITY_LABELS[scenario.ticket.priority]}
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-300 mb-1.5">{scenario.ticket.subject}</p>
                <p className="text-xs text-slate-500 leading-relaxed">{scenario.ticket.bodyHe}</p>
              </div>
            </div>

            {/* System Info */}
            <div>
              <p className="text-[10px] font-semibold text-slate-600 uppercase tracking-widest mb-2">מידע מערכת</p>
              <div className="dark:bg-white/[0.02] bg-white border dark:border-white/[0.05] border-slate-200 rounded-xl p-3">
                <div className="flex items-center gap-2 mb-2.5 pb-2 border-b dark:border-white/[0.04] border-slate-100">
                  <Monitor size={12} className="text-slate-500 flex-shrink-0" />
                  <div>
                    <p className="text-xs font-mono font-semibold text-cyan-400">{scenario.systemInfo.hostname}</p>
                    <p className="text-[10px] text-slate-600">{scenario.systemInfo.type}</p>
                  </div>
                </div>
                <div className="space-y-1.5">
                  {scenario.systemInfo.specs.map((spec) => (
                    <div key={spec.key} className="flex justify-between gap-2 text-[11px]">
                      <span className="text-slate-600 flex-shrink-0">{spec.key}</span>
                      <span className="text-slate-400 text-left ltr truncate">{spec.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Actions History */}
            {usedActionIds.length > 0 && (
              <div>
                <p className="text-[10px] font-semibold text-slate-600 uppercase tracking-widest mb-2">
                  פעולות שבוצעו ({usedActionIds.length})
                </p>
                <div className="space-y-1">
                  {usedActionIds.map((actionId) => {
                    const action = scenario.actions.find(a => a.id === actionId);
                    if (!action) return null;
                    return (
                      <button
                        key={actionId}
                        onClick={() => handleActionClick(actionId)}
                        className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-right transition-colors ${
                          activeActionId === actionId
                            ? 'dark:bg-cyan-500/10 bg-cyan-50 dark:border-cyan-500/20 border-cyan-200'
                            : 'dark:hover:bg-white/[0.04] hover:bg-slate-200/60'
                        }`}
                      >
                        <CheckCircle2 size={12} className="text-cyan-500 flex-shrink-0" />
                        <span className="text-xs text-slate-400 truncate flex-1 text-right">{action.labelHe}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

          </div>
        </div>

        {/* LEFT: Actions + Output */}
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">

          {/* Action Buttons */}
          <div className="p-4 border-b dark:border-white/[0.04] border-slate-200">
            <p className="text-[10px] font-semibold text-slate-600 uppercase tracking-widest mb-3">פעולות אבחון</p>
            <div className="space-y-2">
              {scenario.actions.map((action) => {
                const isUsed = usedActionIds.includes(action.id);
                const isActive = activeActionId === action.id;
                return (
                  <button
                    key={action.id}
                    onClick={() => handleActionClick(action.id)}
                    className={`w-full flex items-start gap-3 px-3.5 py-3 rounded-xl border text-right transition-all duration-150 ${
                      isActive
                        ? 'dark:bg-cyan-500/10 bg-cyan-50 dark:border-cyan-500/25 border-cyan-300 dark:text-cyan-300 text-cyan-700'
                        : isUsed
                        ? 'dark:bg-white/[0.02] bg-slate-50 dark:border-white/[0.05] border-slate-200 dark:text-slate-500 text-slate-500 opacity-70'
                        : 'dark:bg-white/[0.02] bg-white dark:border-white/[0.06] border-slate-200 dark:text-slate-300 text-slate-700 dark:hover:bg-white/[0.05] hover:bg-slate-50 dark:hover:border-white/[0.1] hover:border-slate-300'
                    }`}
                  >
                    <div className={`mt-0.5 flex-shrink-0 ${isActive ? 'text-cyan-400' : isUsed ? 'text-slate-600' : 'text-slate-500'}`}>
                      {CATEGORY_ICONS[action.category]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium leading-snug">{action.labelHe}</p>
                      {action.command && (
                        <p className="text-[10px] font-mono text-slate-600 mt-0.5 ltr text-left truncate">{action.command}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-[10px] text-slate-700 font-mono hidden sm:block">
                        {CATEGORY_LABEL[action.category]}
                      </span>
                      {isUsed && <CheckCircle2 size={12} className="text-cyan-500" />}
                      {!isUsed && <ChevronRight size={12} className="text-slate-700" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Output Viewer */}
          <div className="flex-1 p-4 overflow-hidden flex flex-col min-h-0">
            {!activeOutput ? (
              <div className="flex-1 flex items-center justify-center dark:bg-white/[0.01] bg-slate-100 rounded-xl border dark:border-white/[0.04] border-slate-200 border-dashed">
                <div className="text-center">
                  <Terminal size={24} className="text-slate-700 mx-auto mb-2" />
                  <p className="text-sm text-slate-600">לחץ על פעולת אבחון כדי לראות פלט</p>
                </div>
              </div>
            ) : (
              <div className={`flex-1 flex flex-col rounded-xl border overflow-hidden ${outputStyle!.bg} ${outputStyle!.border}`}>
                {/* Output Header */}
                <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-white/[0.05]">
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-mono font-semibold uppercase tracking-wider ${outputStyle!.headerColor}`}>
                      {activeOutput.type}
                    </span>
                    {activeOutput.isAnomalous && (
                      <span className="inline-flex items-center gap-1 text-[10px] text-rose-400 bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded-md font-semibold">
                        <AlertTriangle size={9} />
                        חריגה זוהתה
                      </span>
                    )}
                  </div>
                  <span className={`text-xs font-medium truncate ${outputStyle!.headerColor}`}>
                    {activeOutput.title}
                  </span>
                </div>

                {/* Output Lines */}
                <div className="flex-1 overflow-y-auto p-4 font-mono text-xs leading-relaxed" dir="ltr">
                  {activeOutput.lines.map((line, index) => {
                    const isHighlighted = activeOutput.highlightLines?.includes(index);
                    return (
                      <div
                        key={index}
                        className={`${
                          isHighlighted
                            ? 'bg-yellow-500/15 text-yellow-200 -mx-4 px-4 rounded'
                            : line.startsWith('⚠')
                            ? 'text-rose-300'
                            : line === ''
                            ? 'h-3'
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
      </div>

      {/* Diagnose Footer */}
      <div className="dark:bg-[#060a11]/90 bg-white border-t dark:border-white/[0.05] border-slate-200 px-4 py-3 flex items-center justify-between gap-4">
        <p className="text-xs text-slate-600">
          {usedActionIds.length === 0
            ? 'בצע לפחות פעולת אבחון אחת לפני הגשת אבחנה'
            : `${usedActionIds.length} פעולות בוצעו — מוכן להגיש?`}
        </p>
        <button
          onClick={onDiagnose}
          disabled={usedActionIds.length === 0}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-xl transition-colors active:scale-[0.97] flex-shrink-0"
        >
          הגש אבחנה סופית
        </button>
      </div>

    </div>
  );
}
