import { useNavigate } from 'react-router-dom';
import { Layers, ChevronLeft, CheckCircle } from 'lucide-react';
import { useFlashcardStore } from '../../store/flashcardStore';

export function FlashcardsWidget() {
  const navigate = useNavigate();
  const { getDueCount, totalReviewed, lastSessionDate } = useFlashcardStore();
  const dueCount = getDueCount();

  const isUpToDate = dueCount === 0;

  function getLastSessionLabel(): string {
    if (!lastSessionDate) return 'לא בוצע עדיין';
    const today = new Date().toISOString().slice(0, 10);
    if (lastSessionDate === today) return 'היום';
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    if (lastSessionDate === yesterday) return 'אתמול';
    return lastSessionDate;
  }

  return (
    <button
      onClick={() => navigate('/play/flashcards')}
      className="w-full text-right bg-white/[0.03] border border-white/[0.07] rounded-2xl p-5 hover:bg-white/[0.05] hover:border-white/[0.12] transition-all duration-150 group"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-teal-500/10 flex items-center justify-center">
            <Layers size={17} className="text-teal-400" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">כרטיסיות</p>
          </div>
        </div>
        {isUpToDate ? (
          <CheckCircle size={18} className="text-emerald-400" />
        ) : (
          <ChevronLeft size={16} className="text-slate-500 group-hover:text-teal-400 transition-colors" />
        )}
      </div>

      <div className="flex items-end justify-between">
        <div>
          {isUpToDate ? (
            <p className="text-emerald-400 font-black text-2xl leading-none">עדכני</p>
          ) : (
            <p className="text-teal-300 font-black text-2xl leading-none">{dueCount}</p>
          )}
          <p className="text-slate-500 text-xs mt-1">
            {isUpToDate ? 'אין כרטיסים לחזרה' : 'כרטיסים לחזרה'}
          </p>
        </div>

        <div className="text-left">
          <p className="text-slate-600 text-xs">{totalReviewed} נסקרו סה"כ</p>
          <p className="text-slate-700 text-xs mt-0.5">סשן אחרון: {getLastSessionLabel()}</p>
        </div>
      </div>
    </button>
  );
}
