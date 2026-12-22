import { useNavigate } from 'react-router-dom';
import { Layers, Zap, Swords, Calendar, FlaskConical, ArrowLeft } from 'lucide-react';
import type { Lesson, Chapter } from '../../../types/curriculum';
import { getAutoRelatedContent, getBattleCategoryLabel, getTroubleshootingCategoryLabel } from '../../../lib/relatedContent';
import { useFlashcardStore } from '../../../store/flashcardStore';
import { useDailyChallengeStore } from '../../../store/dailyChallengeStore';

interface Props {
  lesson: Lesson;
  chapter: Chapter;
}

interface RelatedCardProps {
  icon: React.ReactNode;
  titleHe: string;
  descriptionHe: string;
  badgeText?: string;
  badgeClass?: string;
  onClick: () => void;
  disabled?: boolean;
  comingSoon?: boolean;
}

function RelatedCard({ icon, titleHe, descriptionHe, badgeText, badgeClass, onClick, disabled, comingSoon }: RelatedCardProps) {
  return (
    <button
      onClick={disabled || comingSoon ? undefined : onClick}
      disabled={disabled || comingSoon}
      className={`w-full text-right flex items-center gap-4 p-4 rounded-xl border transition-all duration-150 ${
        comingSoon || disabled
          ? 'bg-white/[0.02] border-white/[0.05] opacity-50 cursor-not-allowed'
          : 'bg-white/[0.03] border-white/[0.07] hover:bg-white/[0.06] hover:border-white/[0.12] cursor-pointer group'
      }`}
    >
      <div className="w-10 h-10 rounded-xl bg-white/[0.05] flex items-center justify-center flex-shrink-0">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="font-semibold text-sm text-white">{titleHe}</span>
          {badgeText && (
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full border ${badgeClass}`}>
              {badgeText}
            </span>
          )}
          {comingSoon && (
            <span className="text-[10px] font-bold bg-white/[0.06] text-slate-500 border border-white/[0.08] px-1.5 py-0.5 rounded-full">
              בקרוב
            </span>
          )}
        </div>
        <p className="text-xs text-slate-500 leading-snug">{descriptionHe}</p>
      </div>
      {!comingSoon && !disabled && (
        <ArrowLeft size={15} className="text-slate-600 group-hover:text-slate-400 flex-shrink-0 transition-colors" />
      )}
    </button>
  );
}

export function LessonRelatedTab({ lesson, chapter }: Props) {
  const navigate = useNavigate();
  const { getDueCount } = useFlashcardStore();
  const { isTodayCompleted } = useDailyChallengeStore();

  const explicitRelated = lesson.relatedContent;
  const autoRelated = getAutoRelatedContent(chapter);
  const related = explicitRelated ?? autoRelated;

  const flashcardDueCount = related.flashcardChapterId
    ? getDueCount(related.flashcardChapterId)
    : 0;
  const dailyDone = isTodayCompleted();

  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-500 mb-4">
        פעילויות ומשחקים קשורים לנושאי שיעור זה
      </p>

      {/* Flashcards */}
      <RelatedCard
        icon={<Layers size={18} className="text-teal-400" />}
        titleHe="כרטיסיות למידה"
        descriptionHe={`חזרה חכמה עם Spaced Repetition — ${flashcardDueCount > 0 ? `${flashcardDueCount} כרטיסים ממתינים` : 'כל הכרטיסים עדכניים'}`}
        badgeText={flashcardDueCount > 0 ? `${flashcardDueCount}` : undefined}
        badgeClass="bg-teal-500/10 text-teal-400 border-teal-500/20"
        onClick={() => navigate('/play/flashcards')}
      />

      {/* Troubleshooting */}
      <RelatedCard
        icon={<Zap size={18} className="text-yellow-400" />}
        titleHe="אתגר איתור תקלות"
        descriptionHe={
          related.troubleshootingCategory
            ? `תרחישי תקלות בנושא ${getTroubleshootingCategoryLabel(related.troubleshootingCategory)}`
            : 'תרחישי תקלות מעשיים קשורים לשיעור'
        }
        badgeText={related.troubleshootingCategory ? getTroubleshootingCategoryLabel(related.troubleshootingCategory) : undefined}
        badgeClass="bg-yellow-500/10 text-yellow-400 border-yellow-500/20"
        onClick={() => navigate('/play/troubleshooting')}
      />

      {/* Battle Mode */}
      <RelatedCard
        icon={<Swords size={18} className="text-orange-400" />}
        titleHe="זירת הקרב"
        descriptionHe={
          related.battleCategory
            ? `שאלות Battle בנושא ${getBattleCategoryLabel(related.battleCategory)}`
            : 'שאלות Battle מעורבות'
        }
        badgeText={related.battleCategory ? getBattleCategoryLabel(related.battleCategory) : undefined}
        badgeClass="bg-orange-500/10 text-orange-400 border-orange-500/20"
        onClick={() => navigate('/play/battle')}
      />

      {/* Daily Challenge */}
      <RelatedCard
        icon={<Calendar size={18} className="text-cyan-400" />}
        titleHe="אתגר יומי"
        descriptionHe={dailyDone ? 'האתגר היומי הושלם — בוא מחר לאתגר חדש' : 'אתגר יומי בנושאי IT — פעם ביום, 75 XP'}
        badgeText={dailyDone ? 'הושלם' : 'זמין'}
        badgeClass={dailyDone ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'}
        onClick={() => navigate('/play/challenge')}
        disabled={dailyDone}
      />

      {/* Virtual Labs (coming soon) */}
      <RelatedCard
        icon={<FlaskConical size={18} className="text-violet-400" />}
        titleHe="מעבדה וירטואלית"
        descriptionHe="סביבת תרגול אינטראקטיבית — יפתח בקרוב"
        onClick={() => {}}
        comingSoon
      />
    </div>
  );
}
