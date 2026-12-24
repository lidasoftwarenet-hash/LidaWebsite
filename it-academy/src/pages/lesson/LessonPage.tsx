import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { useCurriculumStore } from '../../store/curriculumStore';
import { useLearningStore } from '../../store/learningStore';
import { useUIStore } from '../../store/uiStore';
import { findLessonById, getAdjacentLessons } from '../../lib/progress';
import { getChapterAccent } from '../../lib/chapterColors';
import { hasLessonContent } from '../../lib/contentAvailability';
import { Home, ChevronLeft, Bookmark, BookmarkCheck, ArrowRight, ArrowLeft, Headphones, Video, BookOpen } from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import { LessonContentTab } from './tabs/LessonContentTab';
import { LessonVideosTab } from './tabs/LessonVideosTab';
import { LessonAudioTab } from './tabs/LessonAudioTab';
import { LessonRelatedTab } from './tabs/LessonRelatedTab';
import { LessonResourcesTab } from './tabs/LessonResourcesTab';
import { LessonPromptsTab } from './tabs/LessonPromptsTab';
import { LessonExercisesTab } from './tabs/LessonExercisesTab';
import { LessonAssessmentTab } from './tabs/LessonAssessmentTab';
import { LessonNotesTab } from './tabs/LessonNotesTab';
import { useState, useEffect } from 'react';
import type { LessonStatus } from '../../types/curriculum';

const TABS = [
  { id: 'content', label: 'תוכן' },
  { id: 'videos', label: 'סרטונים' },
  { id: 'audio', label: 'שמע' },
  { id: 'resources', label: 'משאבים' },
  { id: 'prompts', label: 'פרומפטים' },
  { id: 'exercises', label: 'תרגילים' },
  { id: 'assessment', label: 'הערכה' },
  { id: 'notes', label: 'הערות' },
  { id: 'related', label: 'קשור' },
] as const;

type TabId = typeof TABS[number]['id'];

const STATUS_OPTIONS: { value: LessonStatus; label: string }[] = [
  { value: 'not-started', label: 'לא התחיל' },
  { value: 'in-progress', label: 'בתהליך' },
  { value: 'completed', label: 'הושלם' },
  { value: 'needs-review', label: 'לסקירה' },
];

export function LessonPage() {
  const { lessonId } = useParams<{ chapterId: string; lessonId: string }>();
  const { curriculum } = useCurriculumStore();
  const { lessonStatuses, setLessonStatus, toggleBookmark, bookmarks, recordRecentlyOpened } = useLearningStore();
  const { editMode } = useUIStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<TabId>('content');

  const [size, setSize] = useState(() => {
    const stored = Number(localStorage.getItem('mit-reader-size'));
    return stored >= 16 && stored <= 26 ? stored : 18;
  });
  const [focus, setFocus] = useState(() => localStorage.getItem('mit-reader-focus') === 'true');
  useEffect(() => {
    localStorage.setItem('mit-reader-size', String(size));
    localStorage.setItem('mit-reader-focus', String(focus));
  }, [size, focus]);

  const entry = lessonId ? findLessonById(curriculum.chapters, lessonId) : null;
  const { prev, next } = lessonId ? getAdjacentLessons(curriculum.chapters, lessonId) : { prev: null, next: null };

  useEffect(() => {
    if (lessonId) recordRecentlyOpened(lessonId);
  }, [lessonId]);

  useEffect(() => {
    const stateTab = (location.state as { tab?: string } | null)?.tab;
    if (stateTab && TABS.some(t => t.id === stateTab)) {
      setActiveTab(stateTab as TabId);
    } else {
      setActiveTab('content');
    }
  }, [lessonId]);

  if (!entry || !lessonId) {
    return (
      <div className="flex items-center justify-center h-full">
        <EmptyState icon="BookOpen" title="שיעור לא נמצא" description="השיעור שחיפשת לא קיים." />
      </div>
    );
  }

  const { lesson, subchapter, chapter } = entry;
  const accent = getChapterAccent(chapter.order);
  const status = lessonStatuses[lesson.id] ?? 'not-started';
  const isBookmarked = bookmarks.includes(lesson.id);

  function tabHasBadge(tabId: TabId): boolean {
    switch (tabId) {
      case 'videos': return lesson.videos.length > 0;
      case 'audio': return (lesson.audio?.length ?? 0) > 0;
      case 'resources': return lesson.resources.length > 0;
      case 'prompts': return lesson.prompts.length > 0;
      case 'exercises': return lesson.exercises.length > 0;
      case 'assessment': return lesson.assessments.length > 0;
      default: return false;
    }
  }

  function navigateToLesson(l: typeof prev) {
    if (!l) return;
    const found = findLessonById(curriculum.chapters, l.id);
    if (found) navigate(`/chapter/${found.chapter.id}/lesson/${l.id}`);
  }

  return (
    <div className="lesson page-enter" data-focus={focus && activeTab === 'content' && !editMode}
      style={{ '--reading-size': size + 'px' } as React.CSSProperties}>
      {/* ── Lesson hero bar ──────────────────────────────────────────── */}
      <div className={`relative bg-gradient-to-r ${accent.progressFrom} ${accent.progressTo} overflow-hidden`}>
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 to-black/70" />
        <div className="relative max-w-4xl mx-auto px-6 py-6">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-xs text-white/50 mb-4 flex-wrap">
            <Link to="/" className="flex items-center gap-1 hover:text-white transition-colors">
              <Home size={12} />
              לוח בקרה
            </Link>
            <ChevronLeft size={11} className="text-white/30" />
            <Link to={`/chapter/${chapter.id}`} className="hover:text-white transition-colors">
              {chapter.titleHe}
            </Link>
            <ChevronLeft size={11} className="text-white/30" />
            <span className="text-white/80 font-medium truncate">{lesson.title}</span>
          </nav>

          {/* Title row */}
          <div className="flex max-sm:flex-col items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <p className="text-white/50 text-xs font-medium mb-1">{subchapter.title}</p>
              <h1 dir="auto" className="text-2xl font-black text-white leading-tight mb-1 text-right">{lesson.title}</h1>
              {lesson.description && (
                <p className="text-white/60 text-sm font-light">{lesson.description}</p>
              )}
              <div className="flex items-center gap-4 mt-2">
                <span className={`flex items-center gap-1 text-xs ${hasLessonContent(lesson) ? 'text-emerald-400' : 'text-white/[0.2]'}`}>
                  <BookOpen size={11} />
                  תוכן
                </span>
                <span className={`flex items-center gap-1 text-xs ${(lesson.audio?.length ?? 0) > 0 ? 'text-teal-400' : 'text-white/[0.2]'}`}>
                  <Headphones size={11} />
                  שמע
                </span>
                <span className={`flex items-center gap-1 text-xs ${lesson.videos.length > 0 ? 'text-blue-400' : 'text-white/[0.2]'}`}>
                  <Video size={11} />
                  וידאו
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0 pt-0.5">
              <button
                onClick={() => toggleBookmark(lesson.id)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white/60 hover:text-amber-400 transition-all duration-150 active:scale-90 border border-white/10"
                title={isBookmarked ? 'הסר סימניה' : 'הוסף סימניה'}
              >
                {isBookmarked ? <BookmarkCheck size={17} className="text-amber-400" /> : <Bookmark size={17} />}
              </button>
              <select
                value={status}
                onChange={e => setLessonStatus(lesson.id, e.target.value as LessonStatus)}
                aria-label="מצב לימוד" className="text-xs rounded-xl bg-white/10 border border-white/15 text-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-white/30 transition-colors cursor-pointer backdrop-blur-sm"
              >
                {STATUS_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value} className="bg-slate-900 text-white">{opt.label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* ── Tabs + content ───────────────────────────────────────────── */}
      <div className="lesson-body max-w-4xl mx-auto px-6 py-6">
        <div className="bg-white dark:bg-slate-900/80 rounded-2xl border border-slate-200 dark:border-slate-700/60 overflow-hidden mb-5 shadow-sm">
          <div className="lesson-tabs flex overflow-x-auto border-b border-slate-100 dark:border-slate-700/40">
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-shrink-0 px-4 py-3.5 text-sm font-medium transition-all duration-150 whitespace-nowrap relative
                  ${activeTab === tab.id
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                  }`}
              >
                {tab.label}
                {tabHasBadge(tab.id) && (
                  <span className={`w-1.5 h-1.5 rounded-full ${accent.dot} absolute top-3 left-2`} />
                )}
                {activeTab === tab.id && (
                  <span className="absolute bottom-0 inset-x-0 h-0.5 bg-blue-500 rounded-t-full" />
                )}
              </button>
            ))}
          </div>

          {activeTab === 'content' && !editMode && (
            <div className="reader-tools flex items-center justify-between px-3 text-sm text-blue-600 dark:text-cyan-300">
              <button aria-pressed={focus} onClick={() => setFocus(!focus)}>
                <BookOpen size={17} />{focus ? 'יציאה מקריאה' : 'מצב קריאה'}
              </button>
              <div className="flex items-center" dir="ltr">
                <button aria-label="הקטנת טקסט" disabled={size <= 16} onClick={() => setSize(size - 2)}>A−</button>
                <output>{size}</output>
                <button aria-label="הגדלת טקסט" disabled={size >= 26} onClick={() => setSize(size + 2)}>A+</button>
              </div>
            </div>
          )}
          <div className="lesson-panel p-5">
            {activeTab === 'content' && <LessonContentTab lesson={lesson} editMode={editMode} />}
            {activeTab === 'videos' && <LessonVideosTab lesson={lesson} editMode={editMode} />}
            {activeTab === 'audio' && (
              <LessonAudioTab
                lesson={lesson}
                editMode={editMode}
                chapterId={chapter.id}
                chapterTitleHe={chapter.titleHe}
              />
            )}
            {activeTab === 'resources' && <LessonResourcesTab lesson={lesson} editMode={editMode} />}
            {activeTab === 'prompts' && <LessonPromptsTab lesson={lesson} editMode={editMode} />}
            {activeTab === 'exercises' && <LessonExercisesTab lesson={lesson} editMode={editMode} />}
            {activeTab === 'assessment' && <LessonAssessmentTab lesson={lesson} editMode={editMode} />}
            {activeTab === 'notes' && <LessonNotesTab lessonId={lesson.id} />}
            {activeTab === 'related' && <LessonRelatedTab lesson={lesson} chapter={chapter} />}
          </div>
        </div>

        {/* Prev / Next */}
        <div className="lesson-links flex items-center justify-between gap-4">
          {prev ? (
            <button
              onClick={() => navigateToLesson(prev)}
              className="flex items-center gap-2.5 text-sm text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors group bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/60 rounded-xl px-4 py-2.5 hover:border-blue-300 dark:hover:border-blue-600 hover:shadow-sm"
            >
              <ArrowRight size={15} className="group-hover:-translate-x-0.5 transition-transform flex-shrink-0" />
              <div className="text-right">
                <div className="text-xs text-slate-400 dark:text-slate-500">הקודם</div>
                <div className="font-semibold text-slate-700 dark:text-slate-200 truncate max-w-44">{prev.title}</div>
              </div>
            </button>
          ) : <div />}

          {next ? (
            <button
              onClick={() => navigateToLesson(next)}
              className="flex items-center gap-2.5 text-sm text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors group text-left bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/60 rounded-xl px-4 py-2.5 hover:border-blue-300 dark:hover:border-blue-600 hover:shadow-sm"
            >
              <div className="text-left">
                <div className="text-xs text-slate-400 dark:text-slate-500">הבא</div>
                <div className="font-semibold text-slate-700 dark:text-slate-200 truncate max-w-44">{next.title}</div>
              </div>
              <ArrowLeft size={15} className="group-hover:translate-x-0.5 transition-transform flex-shrink-0" />
            </button>
          ) : <div />}
        </div>
      </div>
    </div>
  );
}
