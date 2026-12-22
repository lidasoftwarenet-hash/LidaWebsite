import { Clock, Zap, ArrowRight } from 'lucide-react';

interface ShiftSelectionProps {
  onSelectShift: (shiftType: 'short' | 'extended') => void;
  onBack: () => void;
}

export function ShiftSelection({ onSelectShift, onBack }: ShiftSelectionProps) {
  return (
    <div className="min-h-full dark:bg-[#070b14] bg-slate-50 flex flex-col" dir="rtl">
      <div className="dark:bg-[#060a11]/90 bg-white border-b dark:border-white/[0.05] border-slate-200 px-4 py-3 flex items-center gap-3">
        <button
          onClick={onBack}
          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/[0.06] transition-colors"
        >
          <ArrowRight size={15} />
        </button>
        <span className="text-sm font-semibold dark:text-white text-slate-800">סימולטור Help Desk</span>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center p-6 gap-8">
        <div className="text-center max-w-md">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-full mb-4">
            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
            SIMULATED ENVIRONMENT
          </div>
          <h1 className="text-3xl font-black dark:text-white text-slate-900 mb-3">בחר סוג משמרת</h1>
          <p className="dark:text-slate-400 text-slate-500 text-sm leading-relaxed">
            תעבוד כטכנאי IT בחברת Nexus Technologies. קבל כרטיסי תמיכה, שוחח עם עובדים, בצע אבחון ופתור תקלות.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-xl">
          <button
            onClick={() => onSelectShift('short')}
            className="relative group flex flex-col gap-3 p-5 rounded-2xl border dark:bg-white/[0.02] bg-white dark:border-cyan-500/20 border-cyan-200 dark:hover:bg-cyan-500/5 hover:bg-cyan-50 transition-all duration-200 text-right"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/15 flex items-center justify-center">
                <Zap size={18} className="text-cyan-400" />
              </div>
              <span className="text-xs font-bold text-cyan-400 bg-cyan-500/10 px-2 py-1 rounded-lg border border-cyan-500/20">מומלץ</span>
            </div>
            <div>
              <h3 className="font-bold dark:text-white text-slate-800 text-base mb-1">משמרת קצרה</h3>
              <p className="text-xs dark:text-slate-400 text-slate-500 leading-relaxed">10 כרטיסי תמיכה · קטגוריות מגוונות · קושי הדרגתי</p>
            </div>
            <div className="flex items-center gap-2 text-xs dark:text-slate-500 text-slate-400">
              <Clock size={12} />
              <span>~30-45 דקות</span>
            </div>
          </button>

          <button
            onClick={() => onSelectShift('extended')}
            className="relative group flex flex-col gap-3 p-5 rounded-2xl border dark:bg-white/[0.02] bg-white dark:border-violet-500/20 border-violet-200 dark:hover:bg-violet-500/5 hover:bg-violet-50 transition-all duration-200 text-right"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-violet-500/15 flex items-center justify-center">
                <Clock size={18} className="text-violet-400" />
              </div>
              <span className="text-xs font-bold text-violet-400 bg-violet-500/10 px-2 py-1 rounded-lg border border-violet-500/20">מאתגר</span>
            </div>
            <div>
              <h3 className="font-bold dark:text-white text-slate-800 text-base mb-1">משמרת מורחבת</h3>
              <p className="text-xs dark:text-slate-400 text-slate-500 leading-relaxed">16 כרטיסי תמיכה · כולל תרחישי אבטחה קריטיים</p>
            </div>
            <div className="flex items-center gap-2 text-xs dark:text-slate-500 text-slate-400">
              <Clock size={12} />
              <span>~60-90 דקות</span>
            </div>
          </button>
        </div>

        <div className="max-w-xl w-full dark:bg-white/[0.02] bg-white rounded-xl border dark:border-white/[0.06] border-slate-200 p-4">
          <p className="text-xs font-semibold dark:text-slate-500 text-slate-400 uppercase tracking-widest mb-3">פרטי החברה</p>
          <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="dark:text-slate-500 text-slate-400">חברה</span>
              <span className="dark:text-slate-300 text-slate-600 font-medium">Nexus Technologies</span>
            </div>
            <div className="flex justify-between">
              <span className="dark:text-slate-500 text-slate-400">דומיין</span>
              <span className="dark:text-slate-300 text-slate-600 font-mono">nexustech.co.il</span>
            </div>
            <div className="flex justify-between">
              <span className="dark:text-slate-500 text-slate-400">עובדים</span>
              <span className="dark:text-slate-300 text-slate-600 font-medium">75 עובדים</span>
            </div>
            <div className="flex justify-between">
              <span className="dark:text-slate-500 text-slate-400">MDM</span>
              <span className="dark:text-slate-300 text-slate-600 font-medium">Intune + Jamf</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
