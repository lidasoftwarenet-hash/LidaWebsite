import type { Chapter, Subchapter, Lesson } from '../types/curriculum';

export type ContentAvailability = 'full' | 'partial' | 'none';

export interface ContentAvailabilityInfo {
  availability: ContentAvailability;
  populatedCount: number;
  totalCount: number;
}

export function hasLessonContent(lesson: Lesson): boolean {
  return lesson.content.trim().length > 0;
}

export function getSubchapterContentAvailability(sub: Subchapter): ContentAvailabilityInfo {
  const totalCount = sub.lessons.length;
  if (totalCount === 0) return { availability: 'none', populatedCount: 0, totalCount: 0 };
  const populatedCount = sub.lessons.filter(l => hasLessonContent(l)).length;
  const availability: ContentAvailability =
    populatedCount === 0 ? 'none' :
    populatedCount === totalCount ? 'full' : 'partial';
  return { availability, populatedCount, totalCount };
}

export function getChapterContentAvailability(chapter: Chapter): ContentAvailabilityInfo {
  const allLessons = chapter.subchapters.flatMap(s => s.lessons);
  const totalCount = allLessons.length;
  if (totalCount === 0) return { availability: 'none', populatedCount: 0, totalCount: 0 };
  const populatedCount = allLessons.filter(l => hasLessonContent(l)).length;
  const availability: ContentAvailability =
    populatedCount === 0 ? 'none' :
    populatedCount === totalCount ? 'full' : 'partial';
  return { availability, populatedCount, totalCount };
}

export function buildContentTooltip(info: ContentAvailabilityInfo): string {
  const { availability, populatedCount, totalCount } = info;
  if (totalCount === 0) return 'אין שיעורים';
  if (availability === 'full') return `תוכן זמין לכל השיעורים (${populatedCount}/${totalCount})`;
  if (availability === 'partial') return `תוכן חלקי – ${populatedCount} מתוך ${totalCount} שיעורים`;
  return `אין תוכן לימודי (0/${totalCount} שיעורים)`;
}
