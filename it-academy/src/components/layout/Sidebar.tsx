import { NavLink, useParams } from 'react-router-dom';
import { useCurriculumStore } from '../../store/curriculumStore';
import { useUIStore } from '../../store/uiStore';
import { useLearningStore } from '../../store/learningStore';
import { useProgressionStore } from '../../store/progressionStore';
import { getChapterProgress } from '../../lib/progress';
import { getChapterAccent } from '../../lib/chapterColors';
import { getChapterContentAvailability, getSubchapterContentAvailability, hasLessonContent, buildContentTooltip } from '../../lib/contentAvailability';
import { Icon } from '../../lib/icons';
import { ProgressBar } from '../ui/ProgressBar';
import { getRankForLevel, getXPProgressToNextLevel } from '../../data/progression/ranks';
import {
  X, ChevronDown, ChevronLeft, Home, Download,
  BookOpen, Gamepad2, Briefcase, Trophy, FlaskConical, Lock, Headphones,
} from 'lucide-react';
import { useState } from 'react';

export function Sidebar() {
  const { curriculum } = useCurriculumStore();
  const { sidebarOpen, toggleSidebar } = useUIStore();
  const { lessonStatuses } = useLearningStore();
  const { currentLevel, totalXP } = useProgressionStore();
  const params = useParams();
  const currentRank = getRankForLevel(currentLevel);
  const xpProgress = getXPProgressToNextLevel(totalXP);
  const [expandedChapters, setExpandedChapters] = useState<Set<string>>(
    new Set([params.chapterId ?? ''])
  );

  function toggleChapter(chapterId: string) {
    setExpandedChapters(prev => {
      const next = new Set(prev);
      if (next.has(chapterId)) next.delete(chapterId);
      else next.add(chapterId);
      return next;
    });
  }

  if (!sidebarOpen) return null;

  return (
    <aside className="sidebar-scroll flex flex-col h-full w-64 min-w-64 dark:bg-[#060a11] bg-slate-900 overflow-y-auto border-l dark:border-white/[0.05] border-white/[0.08]">
      {/* ── Logo ──────────────────────────────────────────────────────── */}
      <div className="px-5 py-5 border-b dark:border-white/[0.05] border-white/[0.08]">
        <div className="flex items-center gap-3">
          <button className="lg:hidden text-white" aria-label="סגור תפריט" onClick={toggleSidebar}><X /></button>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/25 flex-shrink-0">
            <BookOpen size={17} className="text-white" />
          </div>
          <div>
            <div className="text-sm font-black text-white leading-tight tracking-tight">Modern IT</div>
            <div className="text-[10px] text-cyan-400/70 leading-tight font-semibold tracking-widest uppercase">Academy Pro</div>
          </div>
        </div>
      </div>

      {/* ── Navigation ────────────────────────────────────────────────── */}
      <nav className="flex flex-col gap-0.5 px-3 py-3 flex-1">

        {/* Home */}
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 border
            ${isActive
              ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/25'
              : 'text-slate-400 hover:bg-white/[0.06] hover:text-white border-transparent'}`
          }
        >
          <Home size={15} className="flex-shrink-0" />
          לוח בקרה
        </NavLink>

        {/* ── LEARN section ─────────────────────────────────────────── */}
        <div className="mt-5 mb-2 px-1">
          <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">
            LEARN · למד
          </span>
        </div>

        {curriculum.chapters.map(chapter => {
          const accent = getChapterAccent(chapter.order);
          const progress = getChapterProgress(chapter, lessonStatuses);
          const isExpanded = expandedChapters.has(chapter.id);
          const isActive = params.chapterId === chapter.id;
          const totalLessons = progress.total;
          const chapterContentInfo = getChapterContentAvailability(chapter);
          const chapterContentDotColor =
            chapterContentInfo.availability === 'full' ? 'bg-emerald-500' :
            chapterContentInfo.availability === 'partial' ? 'bg-amber-400' :
            'bg-slate-600';

          return (
            <div key={chapter.id}>
              <div
                className={`flex items-center gap-2 px-3 py-2 rounded-xl cursor-pointer transition-all duration-150 group border
                  ${isActive
                    ? 'bg-cyan-500/10 border-cyan-500/20'
                    : 'hover:bg-white/[0.05] border-transparent'}`}
              >
                <NavLink
                  to={`/chapter/${chapter.id}`}
                  className={`flex items-center gap-2.5 flex-1 min-w-0 text-sm font-medium
                    ${isActive ? 'text-cyan-300' : 'text-slate-400 group-hover:text-white'}`}
                >
                  <span className={`flex-shrink-0 w-6 h-6 rounded-lg flex items-center justify-center transition-colors ${
                    isActive ? accent.iconBg : 'bg-white/[0.06]'
                  }`}>
                    <Icon name={chapter.icon} size={12} className={isActive ? accent.iconText : 'text-slate-500'} />
                  </span>
                  <span className="flex-1 truncate text-xs leading-snug">{chapter.titleHe}</span>
                  {totalLessons > 0 && progress.percentage === 100 && (
                    <span className="flex-shrink-0 w-3.5 h-3.5 rounded-full bg-emerald-500 flex items-center justify-center">
                      <Icon name="Check" size={8} className="text-white" />
                    </span>
                  )}
                  <span
                    className={`flex-shrink-0 w-1.5 h-1.5 rounded-full ${chapterContentDotColor}`}
                    title={buildContentTooltip(chapterContentInfo)}
                  />
                </NavLink>
                {chapter.subchapters.length > 0 && (
                  <button
                    aria-expanded={isExpanded} aria-label={chapter.titleHe}
                    onClick={() => toggleChapter(chapter.id)}
                    className="p-0.5 rounded text-slate-600 hover:text-slate-400 transition-colors"
                  >
                    {isExpanded ? <ChevronDown size={12} /> : <ChevronLeft size={12} />}
                  </button>
                )}
              </div>

              {/* Sub-lessons */}
              {isExpanded && chapter.subchapters.length > 0 && (
                <div className="mr-5 mt-0.5 mb-1 border-r dark:border-white/[0.05] border-white/[0.08] pr-2">
                  {chapter.subchapters.map(sub => {
                    const subContentInfo = getSubchapterContentAvailability(sub);
                    const subContentDotColor =
                      subContentInfo.availability === 'full' ? 'bg-emerald-500' :
                      subContentInfo.availability === 'partial' ? 'bg-amber-400' :
                      'bg-slate-600';
                    return (
                      <div key={sub.id}>
                        {sub.lessons.length > 0 && (
                          <div className="flex items-center gap-1.5 px-2 pt-2 pb-0.5">
                            <span className="text-[10px] text-slate-600 font-semibold uppercase tracking-wider truncate flex-1">
                              {sub.title}
                            </span>
                            <span
                              className={`flex-shrink-0 w-1.5 h-1.5 rounded-full ${subContentDotColor}`}
                              title={buildContentTooltip(subContentInfo)}
                            />
                          </div>
                        )}
                        {sub.lessons.map(lesson => {
                          const status = lessonStatuses[lesson.id];
                          const lessonHasContent = hasLessonContent(lesson);
                          return (
                            <NavLink
                              key={lesson.id}
                              to={`/chapter/${chapter.id}/lesson/${lesson.id}`}
                              className={({ isActive }) =>
                                `flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-all duration-150
                                ${isActive
                                  ? 'bg-cyan-500/15 text-cyan-300 font-medium'
                                  : 'text-slate-500 hover:bg-white/[0.05] hover:text-slate-200'}`
                              }
                            >
                              <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                                status === 'completed' ? 'bg-emerald-500' :
                                status === 'in-progress' ? accent.dot :
                                status === 'needs-review' ? 'bg-amber-500' :
                                'bg-slate-700'
                              }`} />
                              <span className="flex-1 truncate">{lesson.title}</span>
                              <span
                                className={`flex-shrink-0 w-1.5 h-1.5 rounded-sm ${lessonHasContent ? 'bg-emerald-500' : 'bg-slate-600'}`}
                                title={lessonHasContent ? 'תוכן לימודי זמין' : 'אין תוכן לימודי'}
                              />
                            </NavLink>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Progress bar */}
              {totalLessons > 0 && (
                <div className="px-3 pb-1.5">
                  <ProgressBar
                    percentage={progress.percentage}
                    accentFrom={accent.progressFrom}
                    accentTo={accent.progressTo}
                  />
                </div>
              )}
            </div>
          );
        })}

        {/* ── PLATFORM ─────────────────────────────────────────────────── */}
        <div className="mt-6 mb-2 px-1">
          <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">
            פלטפורמה
          </span>
        </div>

        {/* Media Library */}
        <NavLink
          to="/media"
          className={({ isActive }) =>
            `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 border
            ${isActive
              ? 'bg-teal-500/15 text-teal-300 border-teal-500/25'
              : 'text-slate-400 hover:bg-white/[0.06] hover:text-white border-transparent'}`
          }
        >
          <Headphones size={15} className="flex-shrink-0" />
          Modern IT Radio
        </NavLink>

        {/* PLAY */}
        <NavLink
          to="/play"
          className={({ isActive }) =>
            `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 border
            ${isActive
              ? 'bg-violet-500/15 text-violet-300 border-violet-500/25'
              : 'text-slate-400 hover:bg-white/[0.06] hover:text-white border-transparent'}`
          }
        >
          <Gamepad2 size={15} className="flex-shrink-0" />
          PLAY · שחק
        </NavLink>

        {/* WORK */}
        <NavLink
          to="/work"
          className={({ isActive }) =>
            `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 border
            ${isActive
              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25'
              : 'text-slate-400 hover:bg-white/[0.06] hover:text-white border-transparent'}`
          }
        >
          <Briefcase size={15} className="flex-shrink-0" />
          WORK · תרגל
        </NavLink>

        {/* Profile */}
        <NavLink
          to="/profile"
          className={({ isActive }) =>
            `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 border
            ${isActive
              ? 'bg-amber-500/15 text-amber-300 border-amber-500/25'
              : 'text-slate-400 hover:bg-white/[0.06] hover:text-white border-transparent'}`
          }
        >
          <Trophy size={15} className="flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs">פרופיל</span>
              <span className={`text-[10px] font-black font-mono ${currentRank.colorClass}`}>
                Lv.{currentLevel}
              </span>
            </div>
            <div className="mt-0.5 h-0.5 bg-white/[0.08] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${xpProgress.progressPercent}%`,
                  background: `linear-gradient(90deg, ${currentRank.glowColor}, rgba(255,255,255,0.4))`,
                }}
              />
            </div>
          </div>
        </NavLink>

        {/* Virtual Labs (coming soon) */}
        <button
          disabled
          className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 border border-transparent cursor-not-allowed"
        >
          <FlaskConical size={15} className="flex-shrink-0" />
          <span className="flex-1 text-right">מעבדות וירטואליות</span>
          <span className="inline-flex items-center gap-1 text-[9px] font-bold bg-white/[0.04] text-slate-600 border border-white/[0.06] px-1.5 py-0.5 rounded-md uppercase tracking-wider">
            <Lock size={7} />
            בקרוב
          </span>
        </button>
      </nav>

      {/* ── Bottom ────────────────────────────────────────────────────── */}
      <div className="px-3 py-3 border-t dark:border-white/[0.05] border-white/[0.08]">
        <NavLink
          to="/import-export"
          className={({ isActive }) =>
            `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs transition-all duration-150 border
            ${isActive
              ? 'bg-white/[0.08] text-white border-white/10'
              : 'text-slate-500 hover:bg-white/[0.05] hover:text-slate-300 border-transparent'}`
          }
        >
          <Download size={13} />
          ייצוא / ייבוא
        </NavLink>
      </div>
    </aside>
  );
}
