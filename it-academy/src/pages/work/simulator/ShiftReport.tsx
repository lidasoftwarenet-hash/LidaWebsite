import { Trophy, Shield, MessageSquare, Wrench, BarChart2, AlertTriangle, Star, ArrowRight } from 'lucide-react';
import type { ShiftReport as ShiftReportType } from '../../../types/helpdesk';

interface ShiftReportProps {
  report: ShiftReportType;
  onClose: () => void;
}

const GRADE_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  A: { bg: 'dark:bg-emerald-500/10 bg-emerald-50', border: 'dark:border-emerald-500/30 border-emerald-200', text: 'dark:text-emerald-400 text-emerald-600' },
  B: { bg: 'dark:bg-cyan-500/10 bg-cyan-50', border: 'dark:border-cyan-500/30 border-cyan-200', text: 'dark:text-cyan-400 text-cyan-600' },
  C: { bg: 'dark:bg-amber-500/10 bg-amber-50', border: 'dark:border-amber-500/30 border-amber-200', text: 'dark:text-amber-400 text-amber-600' },
  D: { bg: 'dark:bg-orange-500/10 bg-orange-50', border: 'dark:border-orange-500/30 border-orange-200', text: 'dark:text-orange-400 text-orange-600' },
  F: { bg: 'dark:bg-rose-500/10 bg-rose-50', border: 'dark:border-rose-500/30 border-rose-200', text: 'dark:text-rose-400 text-rose-600' },
};

export function ShiftReport({ report, onClose }: ShiftReportProps) {
  const gradeColors = GRADE_COLORS[report.overallGrade];

  return (
    <div className="min-h-full dark:bg-[#070b14] bg-slate-50 overflow-y-auto" dir="rtl">
      {/* Header */}
      <div className="dark:bg-[#060a11]/90 bg-white border-b dark:border-white/[0.05] border-slate-200 px-4 py-3 flex items-center justify-between gap-3 sticky top-0 z-10">
        <span className="text-sm font-semibold dark:text-white text-slate-800">דוח משמרת</span>
        <button
          onClick={onClose}
          className="inline-flex items-center gap-2 text-xs font-semibold dark:text-slate-400 dark:hover:text-slate-200 text-slate-500 hover:text-slate-700 transition-colors"
        >
          <ArrowRight size={13} />
          חזור
        </button>
      </div>

      <div className="max-w-2xl mx-auto p-4 space-y-5">
        {/* Overall grade */}
        <div className={`rounded-2xl border p-5 text-center ${gradeColors.bg} ${gradeColors.border}`}>
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl dark:bg-white/[0.05] bg-white/60 mb-3">
            <span className={`text-5xl font-black ${gradeColors.text}`}>{report.overallGrade}</span>
          </div>
          <p className={`text-2xl font-black mb-1 ${gradeColors.text}`}>{report.overallScore}/100</p>
          <p className="dark:text-slate-400 text-slate-500 text-sm">
            {report.resolvedCount} מתוך {report.totalTickets} כרטיסים נפתרו
          </p>
        </div>

        {/* Score breakdown */}
        <div className="dark:bg-white/[0.02] bg-white rounded-2xl border dark:border-white/[0.06] border-slate-200 p-4">
          <p className="text-[10px] font-semibold dark:text-slate-500 text-slate-400 uppercase tracking-widest mb-4">פירוט ציונים</p>
          <div className="space-y-3">
            <ScoreBar icon={<Wrench size={13} />} label="דיוק טכני" score={report.avgTechnical} color="bg-cyan-500" weight={40} />
            <ScoreBar icon={<BarChart2 size={13} />} label="מתודולוגיה" score={report.avgMethodology} color="bg-violet-500" weight={25} />
            <ScoreBar icon={<Shield size={13} />} label="מודעות אבטחה" score={report.avgSecurity} color="bg-emerald-500" weight={20} />
            <ScoreBar icon={<MessageSquare size={13} />} label="תקשורת" score={report.avgCommunication} color="bg-amber-500" weight={15} />
          </div>
        </div>

        {/* Highlights */}
        {report.highlights.length > 0 && (
          <div className="dark:bg-white/[0.02] bg-white rounded-2xl border dark:border-white/[0.06] border-slate-200 p-4">
            <div className="flex items-center gap-2 mb-3">
              <Star size={14} className="text-amber-400" />
              <p className="text-[10px] font-semibold dark:text-slate-500 text-slate-400 uppercase tracking-widest">הישגים</p>
            </div>
            <div className="space-y-2">
              {report.highlights.map((h, i) => (
                <div key={i} className="flex items-center gap-2 text-sm dark:text-slate-300 text-slate-600">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0" />
                  {h}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Security flags */}
        {report.securityFlags.length > 0 && (
          <div className="dark:bg-rose-500/5 bg-rose-50 rounded-2xl border dark:border-rose-500/20 border-rose-200 p-4">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle size={14} className="text-rose-400" />
              <p className="text-[10px] font-semibold dark:text-rose-400 text-rose-600 uppercase tracking-widest">דגלי אבטחה</p>
            </div>
            <div className="space-y-1.5">
              {report.securityFlags.map((f, i) => (
                <p key={i} className="text-xs dark:text-rose-300 text-rose-700">{f}</p>
              ))}
            </div>
          </div>
        )}

        {/* Ticket breakdown */}
        {report.ticketBreakdown.length > 0 && (
          <div className="dark:bg-white/[0.02] bg-white rounded-2xl border dark:border-white/[0.06] border-slate-200 p-4">
            <div className="flex items-center gap-2 mb-3">
              <Trophy size={14} className="dark:text-slate-500 text-slate-400" />
              <p className="text-[10px] font-semibold dark:text-slate-500 text-slate-400 uppercase tracking-widest">פירוט כרטיסים</p>
            </div>
            <div className="space-y-3">
              {report.ticketBreakdown.map(tb => (
                <div key={tb.ticketNumber} className="border-b dark:border-white/[0.04] border-slate-100 pb-3 last:border-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-mono dark:text-slate-500 text-slate-400">{tb.ticketNumber}</span>
                    <span className={`text-xs font-bold ${
                      tb.scores.overall >= 80 ? 'text-emerald-400' :
                      tb.scores.overall >= 60 ? 'text-amber-400' : 'text-rose-400'
                    }`}>{tb.scores.overall}/100</span>
                  </div>
                  <p className="text-xs dark:text-slate-300 text-slate-600 truncate mb-1">{tb.subject}</p>
                  <p className="text-[10px] dark:text-slate-500 text-slate-400 truncate">{tb.resolution}</p>
                  <div className="flex gap-3 mt-1.5">
                    {[
                      { label: 'טכני', val: tb.scores.technical },
                      { label: 'מתודולוגיה', val: tb.scores.methodology },
                      { label: 'אבטחה', val: tb.scores.security },
                      { label: 'תקשורת', val: tb.scores.communication },
                    ].map(({ label, val }) => (
                      <div key={label} className="text-center">
                        <p className="text-[9px] dark:text-slate-600 text-slate-400">{label}</p>
                        <p className={`text-xs font-bold ${val >= 80 ? 'text-emerald-400' : val >= 60 ? 'text-amber-400' : 'text-rose-400'}`}>{val}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <button
          onClick={onClose}
          className="w-full py-3 rounded-xl dark:bg-white/[0.04] bg-slate-100 dark:hover:bg-white/[0.07] hover:bg-slate-200 dark:text-slate-300 text-slate-600 text-sm font-semibold transition-colors"
        >
          חזור לדף WORK
        </button>
      </div>
    </div>
  );
}

interface ScoreBarProps {
  icon: React.ReactNode;
  label: string;
  score: number;
  color: string;
  weight: number;
}

function ScoreBar({ icon, label, score, color, weight }: ScoreBarProps) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="flex items-center gap-1.5 dark:text-slate-400 text-slate-500">
          {icon}
          <span className="text-xs font-medium">{label}</span>
          <span className="text-[10px] dark:text-slate-600 text-slate-400">({weight}%)</span>
        </div>
        <span className={`text-sm font-bold ${score >= 80 ? 'text-emerald-400' : score >= 60 ? 'text-amber-400' : 'text-rose-400'}`}>
          {score}
        </span>
      </div>
      <div className="h-1.5 dark:bg-white/[0.06] bg-slate-200 rounded-full overflow-hidden">
        <div
          className={`h-full ${color} rounded-full transition-all duration-700`}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}
