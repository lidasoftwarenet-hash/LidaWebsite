import type { Chapter, Lesson } from '../types/curriculum';
import type { LessonStatus, LearningState } from '../types/curriculum';

export interface ChapterProgress {
  total: number;
  completed: number;
  inProgress: number;
  percentage: number;
}

export function getAllLessons(chapter: Chapter): Lesson[] {
  return chapter.subchapters.flatMap(s => s.lessons);
}

export function getChapterProgress(chapter: Chapter, statuses: Record<string, LessonStatus>): ChapterProgress {
  const lessons = getAllLessons(chapter);
  const total = lessons.length;
  if (total === 0) return { total: 0, completed: 0, inProgress: 0, percentage: 0 };
  const completed = lessons.filter(l => statuses[l.id] === 'completed').length;
  const inProgress = lessons.filter(l => statuses[l.id] === 'in-progress').length;
  return { total, completed, inProgress, percentage: Math.round((completed / total) * 100) };
}

export interface OverallProgress {
  totalLessons: number;
  completedLessons: number;
  totalChapters: number;
  completedChapters: number;
  percentage: number;
}

export function getOverallProgress(chapters: Chapter[], statuses: Record<string, LessonStatus>): OverallProgress {
  let totalLessons = 0;
  let completedLessons = 0;
  let completedChapters = 0;

  for (const chapter of chapters) {
    const progress = getChapterProgress(chapter, statuses);
    totalLessons += progress.total;
    completedLessons += progress.completed;
    if (progress.total > 0 && progress.completed === progress.total) {
      completedChapters++;
    }
  }

  return {
    totalLessons,
    completedLessons,
    totalChapters: chapters.length,
    completedChapters,
    percentage: totalLessons === 0 ? 0 : Math.round((completedLessons / totalLessons) * 100),
  };
}

export function findContinueLesson(chapters: Chapter[], state: LearningState): string | null {
  // Last in-progress lesson first
  for (const id of state.recentlyOpened) {
    if (state.lessonStatuses[id] === 'in-progress') return id;
  }
  // First not-started lesson in order
  for (const chapter of chapters) {
    for (const sub of chapter.subchapters) {
      for (const lesson of sub.lessons) {
        const s = state.lessonStatuses[lesson.id];
        if (!s || s === 'not-started') return lesson.id;
      }
    }
  }
  return null;
}

export function findLessonById(chapters: Chapter[], lessonId: string) {
  for (const chapter of chapters) {
    for (const sub of chapter.subchapters) {
      const lesson = sub.lessons.find(l => l.id === lessonId);
      if (lesson) return { lesson, subchapter: sub, chapter };
    }
  }
  return null;
}

export function getAdjacentLessons(chapters: Chapter[], lessonId: string): { prev: Lesson | null; next: Lesson | null } {
  const allLessons: Lesson[] = chapters.flatMap(c => c.subchapters.flatMap(s => s.lessons));
  const index = allLessons.findIndex(l => l.id === lessonId);
  if (index === -1) return { prev: null, next: null };
  return {
    prev: index > 0 ? allLessons[index - 1] : null,
    next: index < allLessons.length - 1 ? allLessons[index + 1] : null,
  };
}
