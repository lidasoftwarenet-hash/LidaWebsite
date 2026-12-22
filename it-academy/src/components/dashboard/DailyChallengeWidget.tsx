import { useNavigate } from 'react-router-dom';
import { Calendar, CheckCircle, Flame, ChevronLeft, Zap } from 'lucide-react';
import { useDailyChallengeStore } from '../../store/dailyChallengeStore';
import { getTodaysChallenge } from '../../lib/dailyChallengeEngine';

export function DailyChallengeWidget() {
  const navigate = useNavigate();
  const { isTodayCompleted, currentStreak } = useDailyChallengeStore();
  const challenge = getTodaysChallenge();
  const completed = isTodayCompleted();

  const difficultyLabel =
    challenge.difficulty === 'easy' ? 'קל' : challenge.difficulty === 'medium' ? 'בינוני' : 'קשה';

  const difficultyColor =
    challenge.difficulty === 'easy'
      ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
      : challenge.difficulty === 'medium'
      ? 'text-amber-400 bg-amber-500/10 border-amber-500/20'
      : 'text-rose-400 bg-rose-500/10 border-rose-500/20';

  return (
    <button
      onClick={() => navigate('/play/challenge')}
      className="w-full text-right bg-white/[0.03] border border-white/[0.07] rounded-2xl p-5 hover:bg-white/[0.05] hover:border-white/[0.12] transition-all duration-150 group"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-cyan-500/10 flex items-center justify-center">
            <Calendar size={17} className="text-cyan-400" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">אתגר יומי</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {currentStreak > 0 && (
            <div className="inline-flex items-center gap-1 text-orange-400 text-xs font-bold">
              <Flame size={13} />
              {currentStreak}
            </div>
          )}
          {completed ? (
            <CheckCircle size={18} className="text-emerald-400" />
          ) : (
            <ChevronLeft size={16} className="text-slate-500 group-hover:text-cyan-400 transition-colors" />
          )}
        </div>
      </div>

      <p className="text-slate-200 font-semibold text-sm leading-snug mb-3 line-clamp-2">
        {challenge.titleHe}
      </p>

      <div className="flex items-center gap-2">
        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-lg border ${difficultyColor}`}>
          {difficultyLabel}
        </span>
        <span className="inline-flex items-center gap-1 text-amber-400 text-[11px] font-semibold">
          <Zap size={10} />
          +{challenge.xpReward} XP
        </span>
        {completed && (
          <span className="text-emerald-400 text-[11px] font-semibold mr-auto">הושלם היום</span>
        )}
      </div>
    </button>
  );
}
