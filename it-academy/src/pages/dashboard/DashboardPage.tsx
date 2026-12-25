import { useNavigate } from 'react-router-dom';
import { useCurriculumStore } from '../../store/curriculumStore';
import { useLearningStore } from '../../store/learningStore';
import { useUIStore } from '../../store/uiStore';
import { getOverallProgress, getChapterProgress, findContinueLesson, findLessonById } from '../../lib/progress';
import { getChapterAccent } from '../../lib/chapterColors';
import { getChapterCover } from '../../lib/chapterCovers';
import { getChapterContentAvailability, buildContentTooltip } from '../../lib/contentAvailability';
import { Icon } from '../../lib/icons';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/Badge';
import {
  ArrowLeft, BookOpen, Bookmark, Plus, ChevronLeft,
  Gamepad2, Briefcase, Lock, TrendingUp, Layers,
} from 'lucide-react';
import { ChapterFormModal } from '../../components/edit/ChapterFormModal';
import { DailyChallengeWidget } from '../../components/dashboard/DailyChallengeWidget';
import { FlashcardsWidget } from '../../components/dashboard/FlashcardsWidget';
import { useState } from 'react';
import type { LessonStatus } from '../../types/curriculum';
import type { OverallProgress } from '../../lib/progress';

type DashboardFilter = 'all' | 'has-content' | 'missing-content';

const FILTER_LABELS: Record<DashboardFilter, string> = {
  'all': 'הכל',
  'has-content': 'יש תוכן',
  'missing-content': 'חסר תוכן',
};

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 5) return 'לילה טוב';
  if (hour < 12) return 'בוקר טוב';
  if (hour < 17) return 'צהריים טובים';
  if (hour < 21) return 'ערב טוב';
  return 'לילה טוב';
}

function CircularProgress({ percentage }: { percentage: number }) {
  const size = 130;
  const strokeWidth = 8;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - Math.min(percentage / 100, 1) * circumference;
  const center = size / 2;

  return (
    <svg
      width={size}
      height={size}
      className="-rotate-90"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="circleGradPremium" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#06b6d4" />
          <stop offset="100%" stopColor="#3b82f6" />
        </linearGradient>
        <filter id="circleGlowFilter">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <circle
        cx={center} cy={center} r={radius}
        fill="none"
        stroke="rgba(6,182,212,0.08)"
        strokeWidth={strokeWidth}
      />
      <circle
        cx={center} cy={center} r={radius}
        fill="none"
        stroke="url(#circleGradPremium)"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        filter="url(#circleGlowFilter)"
        style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.25, 1, 0.5, 1)' }}
      />
    </svg>
  );
}

function StatCard({ value, label, color }: { value: number; label: string; color: 'blue' | 'cyan' | 'slate' }) {
  const colorMap = {
    blue: 'text-blue-400',
    cyan: 'text-cyan-400',
    slate: 'text-slate-400',
  };
  return (
    <div className="bg-white/[0.05] dark:bg-white/[0.04] border border-white/[0.08] dark:border-white/[0.06] rounded-2xl px-2 sm:px-5 py-3.5 backdrop-blur-sm">
      <div className={`font-black text-2xl leading-none tabular-nums text-white ${colorMap[color]}`}>{value}</div>
      <div className="text-slate-500 text-xs mt-1">{label}</div>
    </div>
  );
}

function HubCard({
  icon, titleEn, titleHe, description, color, active, comingSoon, onClick,
}: {
  icon: React.ReactNode;
  titleEn: string;
  titleHe: string;
  description: string;
  color: 'blue' | 'violet' | 'emerald';
  active?: boolean;
  comingSoon?: boolean;
  onClick: () => void;
}) {
  const colorConfig = {
    blue: {
      border: active ? 'border-blue-500/50' : 'border-blue-500/15',
      bg: active ? 'bg-blue-500/10' : 'bg-white/[0.03]',
      glow: active ? 'glow-blue' : '',
      iconBg: 'bg-blue-500/15',
      iconColor: 'text-blue-400',
      titleColor: 'text-blue-300',
      badge: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
      dot: 'bg-blue-500',
    },
    violet: {
      border: 'border-violet-500/15',
      bg: 'bg-white/[0.02]',
      glow: '',
      iconBg: 'bg-violet-500/15',
      iconColor: 'text-violet-400',
      titleColor: 'text-violet-300',
      badge: 'bg-violet-500/20 text-violet-300 border-violet-500/30',
      dot: 'bg-violet-500',
    },
    emerald: {
      border: 'border-emerald-500/15',
      bg: 'bg-white/[0.02]',
      glow: '',
      iconBg: 'bg-emerald-500/15',
      iconColor: 'text-emerald-400',
      titleColor: 'text-emerald-300',
      badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
      dot: 'bg-emerald-500',
    },
  };

  const cfg = colorConfig[color];

  return (
    <button
      onClick={onClick}
      className={`relative overflow-hidden rounded-2xl border ${cfg.border} ${cfg.bg} ${cfg.glow} p-5 text-right transition-all duration-300 hover:-translate-y-0.5 hover:border-opacity-80 hover:shadow-lg group hub-enter focus-visible:outline-2 focus-visible:outline-cyan-500 focus-visible:outline-offset-2 ${comingSoon ? 'opacity-80' : ''}`}
    >
      {comingSoon && (
        <div className="shimmer-effect absolute inset-0 pointer-events-none" />
      )}

      <div className="flex items-start justify-between gap-3 mb-3">
        <div className={`w-10 h-10 rounded-xl ${cfg.iconBg} flex items-center justify-center flex-shrink-0 ${cfg.iconColor}`}>
          {icon}
        </div>
        <div className="flex flex-col items-end gap-1.5">
          {active && (
            <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-lg border ${cfg.badge} uppercase tracking-wider`}>
              <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot} animate-glow-pulse`} />
              פעיל
            </span>
          )}
          {comingSoon && (
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-lg bg-white/[0.06] text-slate-400 border border-white/[0.08] uppercase tracking-wider">
              <Lock size={8} />
              בקרוב
            </span>
          )}
        </div>
      </div>

      <div className="mb-1">
        <span className={`text-xl font-black tracking-tight ${cfg.titleColor}`}>{titleEn}</span>
        <span className="text-slate-500 text-sm font-medium mr-2">{titleHe}</span>
      </div>
      <p className="text-slate-500 text-xs leading-relaxed">{description}</p>

      {active && (
        <div className="mt-4 flex items-center justify-end gap-1 text-blue-400 text-xs font-semibold">
          <span>עבור לתוכנית הלימודים</span>
          <ChevronLeft size={14} />
        </div>
      )}
    </button>
  );
}

function ContinueLearningCard({
  entry, overall, onContinue,
}: {
  entry: NonNullable<ReturnType<typeof findLessonById>>;
  overall: OverallProgress;
  onContinue: () => void;
}) {
  const accent = getChapterAccent(entry.chapter.order);

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-l from-blue-600/10 via-cyan-600/5 to-transparent border border-blue-500/20 dark:border-blue-500/15 hub-enter">
      <div className="absolute inset-0 bg-gradient-to-r from-transparent to-blue-500/5 pointer-events-none" />

      <div className="relative flex items-center gap-5 px-6 py-5">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${accent.iconBg}`}>
          <Icon name={entry.chapter.icon} size={22} className={accent.iconText} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <TrendingUp size={12} className="text-cyan-400 flex-shrink-0" />
            <p className="text-cyan-400 text-xs font-semibold uppercase tracking-wider">המשך ללמוד</p>
          </div>
          <h3 className="font-bold text-slate-100 text-base truncate leading-tight">{entry.lesson.title}</h3>
          <p className="text-slate-400 text-sm mt-0.5 truncate">{entry.chapter.titleHe}</p>

          <div className="mt-2.5 flex items-center gap-3">
            <div className="flex-1 bg-white/[0.08] rounded-full h-1 overflow-hidden max-w-40">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-400 transition-all duration-700"
                style={{ width: `${overall.percentage}%` }}
              />
            </div>
            <span className="text-slate-500 text-xs tabular-nums">{overall.percentage}% הושלם</span>
          </div>
        </div>

        <Button
          variant="primary"
          className="flex-shrink-0 gap-1.5"
          onClick={onContinue}
        >
          המשך
          <ChevronLeft size={16} />
        </Button>
      </div>
    </div>
  );
}

function SectionHeader({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-slate-500">{icon}</span>
      <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest">{title}</h2>
    </div>
  );
}

function RecentCard({ entry, status, onClick }: {
  entry: NonNullable<ReturnType<typeof findLessonById>>;
  status: LessonStatus;
  onClick: () => void;
}) {
  const accent = getChapterAccent(entry.chapter.order);
  return (
    <button
      onClick={onClick}
      className="w-full text-right flex items-center gap-3.5 p-4 bg-white/[0.03] dark:bg-white/[0.03] border border-white/[0.07] rounded-xl hover:border-white/[0.12] hover:bg-white/[0.05] hover:shadow-md hover:-translate-y-px transition-all duration-150 group"
    >
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${accent.iconBg}`}>
        <Icon name={entry.chapter.icon} size={18} className={accent.iconText} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-slate-200 truncate group-hover:text-cyan-300 transition-colors leading-tight">
          {entry.lesson.title}
        </div>
        <div className="text-xs text-slate-500 truncate mt-0.5">{entry.chapter.titleHe}</div>
      </div>
      <div className="flex-shrink-0">
        <StatusBadge status={status} />
      </div>
      <ArrowLeft size={14} className="flex-shrink-0 text-slate-600 group-hover:text-cyan-500 transition-colors" />
    </button>
  );
}

export function DashboardPage() {
  const { curriculum } = useCurriculumStore();
  const learningState = useLearningStore();
  const { editMode } = useUIStore();
  const navigate = useNavigate();
  const [addChapterOpen, setAddChapterOpen] = useState(false);
  const [contentFilter, setContentFilter] = useState<DashboardFilter>('all');

  const { lessonStatuses, bookmarks } = learningState;
  const overall = getOverallProgress(curriculum.chapters, lessonStatuses);
  const continueId = findContinueLesson(curriculum.chapters, learningState);
  const continueEntry = continueId ? findLessonById(curriculum.chapters, continueId) : null;

  const bookmarkedEntries = bookmarks
    .map(id => findLessonById(curriculum.chapters, id))
    .filter(Boolean)
    .slice(0, 4);

  return (
    <div className="page-enter min-h-full dark:bg-[#070b14] bg-slate-50">

      {/* ── Cinematic Hero ────────────────────────────────────────────── */}
      <div className="relative overflow-hidden dark:bg-[#070b14] bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 bg-circuit">
        {/* Ambient glows */}
        <div className="absolute top-0 right-0 w-[520px] h-[520px] dark:bg-blue-600/8 bg-blue-600/20 rounded-full blur-[90px] pointer-events-none" />
        <div className="absolute top-0 left-0 w-[380px] h-[380px] dark:bg-cyan-500/6 bg-cyan-500/15 rounded-full blur-[80px] pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-[300px] h-[300px] dark:bg-violet-600/6 bg-violet-600/12 rounded-full blur-[80px] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent dark:to-[#070b14] to-slate-50 pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-6 pt-10 pb-8">
          {/* Greeting badge */}
          <div className="inline-flex items-center gap-2 dark:bg-cyan-500/10 bg-blue-500/15 dark:border-cyan-400/20 border-blue-400/30 dark:text-cyan-300 text-blue-700 text-xs font-semibold px-4 py-1.5 rounded-full mb-6 tracking-wide border">
            <span className="w-1.5 h-1.5 dark:bg-cyan-400 bg-blue-500 rounded-full" />
            {greeting()} · Modern IT Academy
          </div>

          <div className="flex items-start justify-between gap-8 mb-5 sm:mb-10">
            <div className="flex-1 min-w-0">
              <h1 className="text-4xl sm:text-5xl font-black text-white leading-none tracking-tight mb-2">
                IT Academy
                <span className="dark:text-cyan-400 text-blue-300 text-glow-cyan"> Pro</span>
              </h1>
              <p className="dark:text-slate-400 text-slate-300 text-lg mb-4 sm:mb-8">
                פלטפורמת הלמידה המתקדמת לאנשי IT מקצועיים
              </p>

              <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:gap-3">
                <StatCard value={overall.completedChapters} label="פרקים הושלמו" color="blue" />
                <StatCard value={overall.completedLessons} label="שיעורים הושלמו" color="cyan" />
                <StatCard
                  value={Math.max(0, overall.totalLessons - overall.completedLessons)}
                  label="שיעורים נותרו"
                  color="slate"
                />
              </div>
            </div>

            <div className="relative shrink-0 hidden md:flex flex-col items-center">
              <CircularProgress percentage={overall.percentage} />
              <div className="absolute top-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none">
                <span className="text-3xl font-black text-white leading-none tabular-nums">{overall.percentage}</span>
                <span className="dark:text-cyan-400 text-blue-300 text-sm font-bold leading-none mt-0.5">%</span>
                <span className="text-slate-500 text-xs mt-1">הושלם</span>
              </div>
            </div>
          </div>

          {/* Three Hub Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <HubCard
              icon={<BookOpen size={20} />}
              titleEn="LEARN"
              titleHe="למד"
              description={`תכנית לימודים · ${curriculum.chapters.length} פרקים · ${overall.totalLessons} שיעורים`}
              color="blue"
              active={true}
              onClick={() => {}}
            />
            <HubCard
              icon={<Gamepad2 size={20} />}
              titleEn="PLAY"
              titleHe="שחק"
              description="משחקי איתור תקלות · אתגרים יומיים · לידרבורד"
              color="violet"
              comingSoon={true}
              onClick={() => navigate('/play')}
            />
            <HubCard
              icon={<Briefcase size={20} />}
              titleEn="WORK"
              titleHe="תרגל"
              description="סימולציות תמיכה טכנית · מעבדות וירטואליות"
              color="emerald"
              comingSoon={true}
              onClick={() => navigate('/work')}
            />
          </div>
        </div>
      </div>

      {/* ── Learn Content ─────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">

        {/* Continue learning */}
        {continueEntry && (
          <ContinueLearningCard
            entry={continueEntry}
            overall={overall}
            onContinue={() => navigate(`/chapter/${continueEntry.chapter.id}/lesson/${continueEntry.lesson.id}`)}
          />
        )}

        {/* Daily Challenge + Flashcards widgets */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <DailyChallengeWidget />
          <FlashcardsWidget />
        </div>

        {/* Bookmarks */}
        {bookmarkedEntries.length > 0 && (
          <section>
            <SectionHeader icon={<Bookmark size={15} />} title="מסומנים" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-3">
              {bookmarkedEntries.map(entry => (
                <RecentCard
                  key={entry!.lesson.id}
                  entry={entry!}
                  status={lessonStatuses[entry!.lesson.id] ?? 'not-started'}
                  onClick={() => navigate(`/chapter/${entry!.chapter.id}/lesson/${entry!.lesson.id}`)}
                />
              ))}
            </div>
          </section>
        )}

        {/* Chapter grid */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <SectionHeader icon={<Layers size={15} />} title="תוכנית הלימודים" />
            {editMode && (
              <Button size="sm" variant="primary" onClick={() => setAddChapterOpen(true)}>
                <Plus size={13} />
                הוסף פרק
              </Button>
            )}
          </div>

          {/* Content availability filters */}
          <div className="flex items-center gap-2 mb-5">
            {(Object.keys(FILTER_LABELS) as DashboardFilter[]).map(filter => (
              <button
                key={filter}
                onClick={() => setContentFilter(filter)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 border ${
                  contentFilter === filter
                    ? 'dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/30 bg-blue-500/15 text-blue-700 border-blue-500/30'
                    : 'bg-transparent dark:text-slate-500 text-slate-500 dark:border-slate-700/60 border-slate-300 dark:hover:bg-white/[0.04] hover:bg-slate-100 dark:hover:text-slate-300 hover:text-slate-700'
                }`}
              >
                {filter === 'has-content' && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
                )}
                {filter === 'missing-content' && (
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-500 flex-shrink-0" />
                )}
                {FILTER_LABELS[filter]}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {curriculum.chapters
              .filter(chapter => {
                if (contentFilter === 'all') return true;
                const info = getChapterContentAvailability(chapter);
                if (contentFilter === 'has-content') return info.availability === 'full' || info.availability === 'partial';
                return info.availability === 'none';
              })
              .map((chapter, index) => {
                const cover = getChapterCover(chapter.id);
                const accent = getChapterAccent(chapter.order);
                const progress = getChapterProgress(chapter, lessonStatuses);
                const totalLessons = progress.total;
                const contentInfo = getChapterContentAvailability(chapter);
                const contentDotColor =
                  contentInfo.availability === 'full' ? 'bg-emerald-500' :
                  contentInfo.availability === 'partial' ? 'bg-amber-400' :
                  'bg-slate-600';

                return (
                  <button
                    key={chapter.id}
                    onClick={() => navigate(`/chapter/${chapter.id}`)}
                    className="relative h-56 rounded-2xl overflow-hidden group text-right shadow-lg dark:shadow-black/40 hover:shadow-2xl dark:hover:shadow-black/60 transition-all duration-300 hover:-translate-y-1.5 stagger-card focus-visible:outline-2 dark:focus-visible:outline-cyan-500 focus-visible:outline-cyan-500 focus-visible:outline-offset-2"
                    style={{ animationDelay: `${index * 65}ms` }}
                  >
                    {/* Gradient fallback */}
                    <div className={`absolute inset-0 bg-gradient-to-br ${accent.progressFrom} ${accent.progressTo} opacity-70`} />

                    {/* Cover photo */}
                    {cover && (
                      <img
                        src={cover}
                        alt=""
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.08]"
                        loading="lazy"
                      />
                    )}

                    {/* Progressive dark overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/50 to-black/15" />

                    {/* Hover glow overlay */}
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-gradient-to-t from-cyan-900/20 to-transparent" />

                    {/* Chapter icon */}
                    <div className="absolute top-3.5 right-3.5">
                      <div className="w-9 h-9 rounded-xl bg-black/50 backdrop-blur-md flex items-center justify-center border border-white/15 group-hover:border-white/25 transition-all duration-300">
                        <Icon name={chapter.icon} size={16} className="text-white" />
                      </div>
                    </div>

                    {/* Status badge */}
                    <div className="absolute top-3.5 left-3.5">
                      {progress.percentage === 100 && totalLessons > 0 ? (
                        <span className="inline-flex items-center gap-1 bg-emerald-500/90 backdrop-blur-sm text-white text-xs font-semibold px-2.5 py-1 rounded-lg">
                          <span className="w-1.5 h-1.5 rounded-full bg-white" />
                          הושלם
                        </span>
                      ) : progress.percentage > 0 ? (
                        <span className="inline-flex items-center bg-black/60 backdrop-blur-sm text-white text-xs font-semibold px-2.5 py-1 rounded-lg border border-white/10 tabular-nums">
                          {progress.percentage}%
                        </span>
                      ) : null}
                    </div>

                    {/* Chapter info */}
                    <div className="absolute bottom-0 inset-x-0 p-4">
                      <p className="text-white/40 text-xs font-medium mb-0.5 leading-none">פרק {chapter.order}</p>
                      <h3 className="text-white font-bold text-base leading-tight mb-0.5 truncate">{chapter.titleHe}</h3>
                      <p className="text-white/35 text-xs mb-3 truncate font-mono tracking-tight ltr text-left">{chapter.titleEn}</p>

                      {totalLessons > 0 ? (
                        <>
                          <div className="w-full bg-white/10 rounded-full h-0.5 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-400 transition-all duration-700"
                              style={{ width: `${progress.percentage}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between mt-1.5">
                            <p className="text-white/30 text-xs tabular-nums">
                              {progress.completed} / {totalLessons} שיעורים
                            </p>
                            <span
                              className="inline-flex items-center gap-1"
                              title={buildContentTooltip(contentInfo)}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${contentDotColor}`} />
                              <span className="text-white/25 text-xs tabular-nums">
                                {contentInfo.populatedCount}/{contentInfo.totalCount} תוכן
                              </span>
                            </span>
                          </div>
                        </>
                      ) : (
                        <p className="text-white/25 text-xs italic">טרם נוסף תוכן לימודי</p>
                      )}
                    </div>
                  </button>
                );
              })}
          </div>
        </section>
      </div>

      {addChapterOpen && <ChapterFormModal onClose={() => setAddChapterOpen(false)} />}
    </div>
  );
}
