export type LessonStatus = 'not-started' | 'in-progress' | 'completed' | 'needs-review';

export type AudioSourceType = 'external-url' | 'local-file';

export interface AudioResource {
  id: string;
  title: string;
  sourceType: AudioSourceType;
  url?: string;
  fileKey?: string;
  fileName?: string;
  durationSeconds?: number;
  description?: string;
  language?: 'he' | 'en' | 'mixed';
  isNotebookLM?: boolean;
}

export interface RelatedContent {
  flashcardChapterId?: string;
  troubleshootingCategory?: string;
  battleCategory?: string;
  dailyChallengeChapterId?: string;
}

export interface VideoResource {
  id: string;
  title: string;
  url: string;
  description: string;
  durationMinutes?: number;
}

export interface ExternalResource {
  id: string;
  title: string;
  url: string;
  type: 'documentation' | 'article' | 'course' | 'download' | 'other';
  description: string;
}

export interface AIPrompt {
  id: string;
  title: string;
  description: string;
  promptText: string;
}

export interface Exercise {
  id: string;
  title: string;
  instructions: string;
  requirements: string;
  expectedResults: string;
}

export type AssessmentType = 'open' | 'multiple-choice' | 'scenario';

export interface Assessment {
  id: string;
  type: AssessmentType;
  question: string;
  choices?: string[];
  answer?: string;
  explanation?: string;
}

export interface Lesson {
  id: string;
  subchapterId: string;
  order: number;
  title: string;
  description: string;
  content: string;
  videos: VideoResource[];
  resources: ExternalResource[];
  prompts: AIPrompt[];
  exercises: Exercise[];
  assessments: Assessment[];
  audio?: AudioResource[];
  relatedContent?: RelatedContent;
}

export interface Subchapter {
  id: string;
  chapterId: string;
  order: number;
  title: string;
  lessons: Lesson[];
}

export interface Chapter {
  id: string;
  order: number;
  titleHe: string;
  titleEn: string;
  icon: string;
  subchapters: Subchapter[];
}

export interface Curriculum {
  version: number;
  exportedAt: string;
  chapters: Chapter[];
}

export interface LearningState {
  lessonStatuses: Record<string, LessonStatus>;
  lessonNotes: Record<string, string>;
  exerciseCompletions: Record<string, boolean>;
  bookmarks: string[];
  recentlyOpened: string[];
}
