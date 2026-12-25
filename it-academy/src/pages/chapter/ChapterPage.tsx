import { useParams, useNavigate, Link } from 'react-router-dom';
import { useCurriculumStore } from '../../store/curriculumStore';
import { useLearningStore } from '../../store/learningStore';
import { useUIStore } from '../../store/uiStore';
import { getChapterProgress } from '../../lib/progress';
import { getChapterAccent } from '../../lib/chapterColors';
import { getChapterCover } from '../../lib/chapterCovers';
import { getSubchapterContentAvailability, hasLessonContent, buildContentTooltip } from '../../lib/contentAvailability';
import { Icon } from '../../lib/icons';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { StatusBadge, ContentAvailabilityDot } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { ChapterFormModal } from '../../components/edit/ChapterFormModal';
import { SubchapterFormModal } from '../../components/edit/SubchapterFormModal';
import { LessonFormModal } from '../../components/edit/LessonFormModal';
import { Plus, Pencil, Trash2, ChevronLeft, Home } from 'lucide-react';
import { useState } from 'react';

export function ChapterPage() {
  const { chapterId } = useParams<{ chapterId: string }>();
  const { curriculum, deleteChapter, deleteSubchapter, deleteLesson } = useCurriculumStore();
  const { lessonStatuses } = useLearningStore();
  const { editMode } = useUIStore();
  const navigate = useNavigate();

  const [editChapterOpen, setEditChapterOpen] = useState(false);
  const [addSubchapterOpen, setAddSubchapterOpen] = useState(false);
  const [editSubchapterId, setEditSubchapterId] = useState<string | null>(null);
  const [addLessonSubchapterId, setAddLessonSubchapterId] = useState<string | null>(null);
  const [editLessonId, setEditLessonId] = useState<string | null>(null);

  const chapter = curriculum.chapters.find(c => c.id === chapterId);
  if (!chapter) {
    return (
      <div className="flex items-center justify-center h-full">
        <EmptyState icon="BookOpen" title="פרק לא נמצא" description="הפרק שחיפשת לא קיים." />
      </div>
    );
  }

  const accent = getChapterAccent(chapter.order);
  const cover = getChapterCover(chapter.id);
  const progress = getChapterProgress(chapter, lessonStatuses);

  function handleDeleteChapter() {
    if (confirm(`למחוק את הפרק "${chapter!.titleHe}"?`)) {
      deleteChapter(chapter!.id);
      navigate('/');
    }
  }

  function handleDeleteSubchapter(subId: string, title: string) {
    if (confirm(`למחוק את תת-הפרק "${title}"?`)) deleteSubchapter(subId);
  }

  function handleDeleteLesson(lessonId: string, title: string) {
    if (confirm(`למחוק את השיעור "${title}"?`)) deleteLesson(lessonId);
  }

  const editingSubchapter = editSubchapterId
    ? chapter.subchapters.find(s => s.id === editSubchapterId) ?? null
    : null;

  const editingLesson = editLessonId
    ? chapter.subchapters.flatMap(s => s.lessons).find(l => l.id === editLessonId) ?? null
    : null;

  return (
    <div className="chapter page-enter">
      {/* ── Chapter hero ───────────────────────────────────────────── */}
      <div className="relative h-52 overflow-hidden">
        {/* Gradient fallback */}
        <div className={`absolute inset-0 bg-gradient-to-br ${accent.progressFrom} ${accent.progressTo} opacity-70`} />
        {/* Cover photo */}
        {cover && (
          <img src={cover} alt="" className="absolute inset-0 w-full h-full object-cover" />
        )}
        {/* Dark overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/20" />

        {/* Breadcrumb */}
        <nav className="absolute top-5 inset-x-0 max-w-5xl mx-auto px-6">
          <div className="flex items-center gap-2 text-xs text-white/60">
            <Link to="/" className="flex items-center gap-1 hover:text-white transition-colors">
              <Home size={12} />
              לוח בקרה
            </Link>
            <ChevronLeft size={11} className="text-white/30" />
            <span className="text-white/90 font-medium">{chapter.titleHe}</span>
          </div>
        </nav>

        {/* Chapter info at bottom */}
        <div className="absolute bottom-0 inset-x-0 max-w-5xl mx-auto px-6 pb-5">
          <div className="flex items-end gap-4">
            <div className="w-14 h-14 rounded-2xl bg-black/40 backdrop-blur-md flex items-center justify-center border border-white/15 flex-shrink-0">
              <Icon name={chapter.icon} size={26} className="text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white/50 text-xs font-medium mb-0.5">פרק {chapter.order}</p>
              <h1 className="text-2xl font-black text-white leading-tight truncate">{chapter.titleHe}</h1>
              <p className="text-white/50 text-sm font-light">{chapter.titleEn}</p>
            </div>
            {editMode && (
              <div className="flex items-center gap-2 flex-shrink-0 pb-0.5">
                <Button size="sm" variant="ghost" className="bg-white/10 hover:bg-white/20 text-white border-0" onClick={() => setEditChapterOpen(true)}>
                  <Pencil size={13} />
                </Button>
                <Button size="sm" variant="ghost" className="bg-red-500/20 hover:bg-red-500/30 text-red-300 border-0" onClick={handleDeleteChapter}>
                  <Trash2 size={13} />
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Progress bar under hero ─────────────────────────────────── */}
      {progress.total > 0 && (
        <div className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800/60">
          <div className="max-w-5xl mx-auto px-6 py-3">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
              <span>{progress.completed} מתוך {progress.total} שיעורים הושלמו</span>
              <span className="font-semibold tabular-nums">{progress.percentage}%</span>
            </div>
            <ProgressBar
              percentage={progress.percentage}
              size="md"
              accentFrom={accent.progressFrom}
              accentTo={accent.progressTo}
            />
          </div>
        </div>
      )}

      {/* ── Subchapters ──────────────────────────────────────────────── */}
      <div className="max-w-5xl mx-auto px-6 py-7">
        <div className="space-y-4">
          {chapter.subchapters.length === 0 && !editMode && (
            <EmptyState
              icon="BookOpen"
              title="אין תוכן עדיין"
              description="לפרק זה טרם נוספו תת-פרקים ושיעורים."
            />
          )}
          {chapter.subchapters.length === 0 && editMode && (
            <EmptyState
              icon="BookOpen"
              title="אין תת-פרקים"
              description="הוסף תת-פרק כדי להתחיל לארגן שיעורים."
              actionLabel="הוסף תת-פרק"
              onAction={() => setAddSubchapterOpen(true)}
            />
          )}

          {chapter.subchapters.map(sub => {
            const subContentInfo = getSubchapterContentAvailability(sub);
            return (
            <div key={sub.id} className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/60 rounded-2xl overflow-hidden shadow-sm">
              {/* Subchapter header */}
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-700/40 bg-slate-50/80 dark:bg-slate-800/30">
                <div className="flex items-center gap-2.5">
                  <div className={`w-1.5 h-5 rounded-full ${accent.dot}`} />
                  <h2 className="font-semibold text-slate-800 dark:text-slate-200 text-sm">{sub.title}</h2>
                  {subContentInfo.totalCount > 0 && (
                    <span
                      className="inline-flex items-center gap-1 text-xs text-slate-400 dark:text-slate-500"
                      title={buildContentTooltip(subContentInfo)}
                    >
                      <ContentAvailabilityDot {...subContentInfo} />
                      <span className="tabular-nums">{subContentInfo.populatedCount}/{subContentInfo.totalCount}</span>
                    </span>
                  )}
                </div>
                {editMode && (
                  <div className="flex items-center gap-1.5">
                    <Button size="sm" variant="ghost" onClick={() => setAddLessonSubchapterId(sub.id)}>
                      <Plus size={13} /> שיעור
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditSubchapterId(sub.id)}>
                      <Pencil size={13} />
                    </Button>
                    <Button size="sm" variant="ghost" className="text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                      onClick={() => handleDeleteSubchapter(sub.id, sub.title)}>
                      <Trash2 size={13} />
                    </Button>
                  </div>
                )}
              </div>

              {sub.lessons.length === 0 ? (
                <div className="px-5 py-6 text-xs text-slate-400 dark:text-slate-500 italic text-center">
                  אין שיעורים בתת-פרק זה עדיין
                </div>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {sub.lessons.map((lesson, lessonIndex) => {
                    const status = lessonStatuses[lesson.id] ?? 'not-started';
                    const lessonHasContent = hasLessonContent(lesson);
                    return (
                      <li key={lesson.id}>
                        <div
                          className="lesson-row flex items-center gap-4 px-5 py-3.5 group hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                          onClick={() => navigate(`/chapter/${chapter.id}/lesson/${lesson.id}`)}
                        >
                          {/* Lesson number */}
                          <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-semibold text-slate-500 dark:text-slate-400 flex-shrink-0">
                            {lessonIndex + 1}
                          </span>

                          {/* Status dot (learning progress) */}
                          <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                            status === 'completed' ? 'bg-emerald-500' :
                            status === 'in-progress' ? accent.dot :
                            status === 'needs-review' ? 'bg-amber-500' :
                            'bg-stone-200 dark:bg-stone-700'
                          }`} />

                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors leading-tight">
                              {lesson.title}
                            </div>
                            {lesson.description && (
                              <div className="text-xs text-slate-400 dark:text-slate-500 truncate mt-0.5">
                                {lesson.description}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-2 flex-shrink-0">
                            {/* Content availability indicator (not learning status) */}
                            <span
                              className={`w-2 h-2 rounded-sm flex-shrink-0 ${lessonHasContent ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`}
                              title={lessonHasContent ? 'תוכן לימודי זמין' : 'אין תוכן לימודי'}
                            />
                            <StatusBadge status={status} />
                            {editMode && (
                              <>
                                <Button size="sm" variant="ghost" onClick={e => { e.stopPropagation(); setEditLessonId(lesson.id); }}>
                                  <Pencil size={12} />
                                </Button>
                                <Button size="sm" variant="ghost" className="text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                                  onClick={e => { e.stopPropagation(); handleDeleteLesson(lesson.id, lesson.title); }}>
                                  <Trash2 size={12} />
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
          })}

          {editMode && chapter.subchapters.length > 0 && (
            <Button variant="secondary" className="w-full" onClick={() => setAddSubchapterOpen(true)}>
              <Plus size={15} />
              הוסף תת-פרק
            </Button>
          )}
        </div>
      </div>

      {/* Modals */}
      {editChapterOpen && <ChapterFormModal chapter={chapter} onClose={() => setEditChapterOpen(false)} />}
      {addSubchapterOpen && <SubchapterFormModal chapterId={chapter.id} onClose={() => setAddSubchapterOpen(false)} />}
      {editingSubchapter && (
        <SubchapterFormModal chapterId={chapter.id} subchapter={editingSubchapter} onClose={() => setEditSubchapterId(null)} />
      )}
      {addLessonSubchapterId && (
        <LessonFormModal subchapterId={addLessonSubchapterId} chapterId={chapter.id} onClose={() => setAddLessonSubchapterId(null)} />
      )}
      {editingLesson && (
        <LessonFormModal subchapterId={editingLesson.subchapterId} chapterId={chapter.id} lesson={editingLesson} onClose={() => setEditLessonId(null)} />
      )}
    </div>
  );
}
