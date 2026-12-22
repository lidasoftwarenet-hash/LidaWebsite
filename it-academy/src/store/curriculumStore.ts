import { create } from 'zustand';
import type {
  Chapter, Subchapter, Lesson, Curriculum,
  VideoResource, ExternalResource, AIPrompt, Exercise, Assessment,
  AudioResource, RelatedContent,
} from '../types/curriculum';
import { loadCurriculum, saveCurriculum } from '../lib/storage';
import { generateId } from '../lib/ids';

interface CurriculumStore {
  curriculum: Curriculum;

  // Chapter operations
  addChapter: (titleHe: string, titleEn: string, icon: string) => void;
  updateChapter: (chapterId: string, updates: Partial<Pick<Chapter, 'titleHe' | 'titleEn' | 'icon'>>) => void;
  deleteChapter: (chapterId: string) => void;
  reorderChapters: (orderedIds: string[]) => void;

  // Subchapter operations
  addSubchapter: (chapterId: string, title: string) => void;
  updateSubchapter: (subchapterId: string, title: string) => void;
  deleteSubchapter: (subchapterId: string) => void;
  reorderSubchapters: (chapterId: string, orderedIds: string[]) => void;

  // Lesson operations
  addLesson: (subchapterId: string, title: string, description: string) => string;
  updateLesson: (lessonId: string, updates: Partial<Omit<Lesson, 'id' | 'subchapterId' | 'order'>>) => void;
  deleteLesson: (lessonId: string) => void;
  reorderLessons: (subchapterId: string, orderedIds: string[]) => void;

  // Resource operations
  addVideo: (lessonId: string, video: Omit<VideoResource, 'id'>) => void;
  updateVideo: (lessonId: string, videoId: string, updates: Partial<Omit<VideoResource, 'id'>>) => void;
  deleteVideo: (lessonId: string, videoId: string) => void;

  addResource: (lessonId: string, resource: Omit<ExternalResource, 'id'>) => void;
  updateResource: (lessonId: string, resourceId: string, updates: Partial<Omit<ExternalResource, 'id'>>) => void;
  deleteResource: (lessonId: string, resourceId: string) => void;

  addPrompt: (lessonId: string, prompt: Omit<AIPrompt, 'id'>) => void;
  updatePrompt: (lessonId: string, promptId: string, updates: Partial<Omit<AIPrompt, 'id'>>) => void;
  deletePrompt: (lessonId: string, promptId: string) => void;

  addExercise: (lessonId: string, exercise: Omit<Exercise, 'id'>) => void;
  updateExercise: (lessonId: string, exerciseId: string, updates: Partial<Omit<Exercise, 'id'>>) => void;
  deleteExercise: (lessonId: string, exerciseId: string) => void;

  addAssessment: (lessonId: string, assessment: Omit<Assessment, 'id'>) => void;
  updateAssessment: (lessonId: string, assessmentId: string, updates: Partial<Omit<Assessment, 'id'>>) => void;
  deleteAssessment: (lessonId: string, assessmentId: string) => void;

  // Audio operations
  addAudio: (lessonId: string, audio: Omit<AudioResource, 'id'>) => void;
  updateAudio: (lessonId: string, audioId: string, updates: Partial<Omit<AudioResource, 'id'>>) => void;
  deleteAudio: (lessonId: string, audioId: string) => void;

  // Related content
  updateRelatedContent: (lessonId: string, relatedContent: RelatedContent | undefined) => void;

  // Import / Export
  importCurriculum: (incoming: Curriculum, mode: 'full' | 'merge-chapters') => void;
  importChapter: (chapter: Chapter) => void;
}

function persist(curriculum: Curriculum): Curriculum {
  saveCurriculum(curriculum);
  return curriculum;
}

function mapLesson(chapters: Chapter[], lessonId: string, fn: (l: Lesson) => Lesson): Chapter[] {
  return chapters.map(chapter => ({
    ...chapter,
    subchapters: chapter.subchapters.map(sub => ({
      ...sub,
      lessons: sub.lessons.map(lesson => lesson.id === lessonId ? fn(lesson) : lesson),
    })),
  }));
}

export const useCurriculumStore = create<CurriculumStore>((set) => ({
  curriculum: loadCurriculum(),

  addChapter(titleHe, titleEn, icon) {
    set(state => {
      const chapters = state.curriculum.chapters;
      const newChapter: Chapter = {
        id: generateId(),
        order: chapters.length + 1,
        titleHe,
        titleEn,
        icon,
        subchapters: [],
      };
      const updated = { ...state.curriculum, chapters: [...chapters, newChapter] };
      return { curriculum: persist(updated) };
    });
  },

  updateChapter(chapterId, updates) {
    set(state => {
      const chapters = state.curriculum.chapters.map(c =>
        c.id === chapterId ? { ...c, ...updates } : c
      );
      const updated = { ...state.curriculum, chapters };
      return { curriculum: persist(updated) };
    });
  },

  deleteChapter(chapterId) {
    set(state => {
      const chapters = state.curriculum.chapters
        .filter(c => c.id !== chapterId)
        .map((c, i) => ({ ...c, order: i + 1 }));
      const updated = { ...state.curriculum, chapters };
      return { curriculum: persist(updated) };
    });
  },

  reorderChapters(orderedIds) {
    set(state => {
      const map = new Map(state.curriculum.chapters.map(c => [c.id, c]));
      const chapters = orderedIds
        .filter(id => map.has(id))
        .map((id, i) => ({ ...map.get(id)!, order: i + 1 }));
      const updated = { ...state.curriculum, chapters };
      return { curriculum: persist(updated) };
    });
  },

  addSubchapter(chapterId, title) {
    set(state => {
      const chapters = state.curriculum.chapters.map(c => {
        if (c.id !== chapterId) return c;
        const newSub: Subchapter = {
          id: generateId(),
          chapterId,
          order: c.subchapters.length + 1,
          title,
          lessons: [],
        };
        return { ...c, subchapters: [...c.subchapters, newSub] };
      });
      const updated = { ...state.curriculum, chapters };
      return { curriculum: persist(updated) };
    });
  },

  updateSubchapter(subchapterId, title) {
    set(state => {
      const chapters = state.curriculum.chapters.map(c => ({
        ...c,
        subchapters: c.subchapters.map(s =>
          s.id === subchapterId ? { ...s, title } : s
        ),
      }));
      const updated = { ...state.curriculum, chapters };
      return { curriculum: persist(updated) };
    });
  },

  deleteSubchapter(subchapterId) {
    set(state => {
      const chapters = state.curriculum.chapters.map(c => ({
        ...c,
        subchapters: c.subchapters
          .filter(s => s.id !== subchapterId)
          .map((s, i) => ({ ...s, order: i + 1 })),
      }));
      const updated = { ...state.curriculum, chapters };
      return { curriculum: persist(updated) };
    });
  },

  reorderSubchapters(chapterId, orderedIds) {
    set(state => {
      const chapters = state.curriculum.chapters.map(c => {
        if (c.id !== chapterId) return c;
        const map = new Map(c.subchapters.map(s => [s.id, s]));
        const subchapters = orderedIds
          .filter(id => map.has(id))
          .map((id, i) => ({ ...map.get(id)!, order: i + 1 }));
        return { ...c, subchapters };
      });
      const updated = { ...state.curriculum, chapters };
      return { curriculum: persist(updated) };
    });
  },

  addLesson(subchapterId, title, description) {
    const id = generateId();
    set(state => {
      const chapters = state.curriculum.chapters.map(c => ({
        ...c,
        subchapters: c.subchapters.map(s => {
          if (s.id !== subchapterId) return s;
          const newLesson: Lesson = {
            id,
            subchapterId,
            order: s.lessons.length + 1,
            title,
            description,
            content: '',
            videos: [],
            resources: [],
            prompts: [],
            exercises: [],
            assessments: [],
          };
          return { ...s, lessons: [...s.lessons, newLesson] };
        }),
      }));
      const updated = { ...state.curriculum, chapters };
      persist(updated);
      return { curriculum: updated };
    });
    return id;
  },

  updateLesson(lessonId, updates) {
    set(state => {
      const chapters = mapLesson(state.curriculum.chapters, lessonId, l => ({ ...l, ...updates }));
      const updated = { ...state.curriculum, chapters };
      return { curriculum: persist(updated) };
    });
  },

  deleteLesson(lessonId) {
    set(state => {
      const chapters = state.curriculum.chapters.map(c => ({
        ...c,
        subchapters: c.subchapters.map(s => ({
          ...s,
          lessons: s.lessons
            .filter(l => l.id !== lessonId)
            .map((l, i) => ({ ...l, order: i + 1 })),
        })),
      }));
      const updated = { ...state.curriculum, chapters };
      return { curriculum: persist(updated) };
    });
  },

  reorderLessons(subchapterId, orderedIds) {
    set(state => {
      const chapters = state.curriculum.chapters.map(c => ({
        ...c,
        subchapters: c.subchapters.map(s => {
          if (s.id !== subchapterId) return s;
          const map = new Map(s.lessons.map(l => [l.id, l]));
          const lessons = orderedIds
            .filter(id => map.has(id))
            .map((id, i) => ({ ...map.get(id)!, order: i + 1 }));
          return { ...s, lessons };
        }),
      }));
      const updated = { ...state.curriculum, chapters };
      return { curriculum: persist(updated) };
    });
  },

  addVideo(lessonId, video) {
    set(state => {
      const chapters = mapLesson(state.curriculum.chapters, lessonId, l => ({
        ...l, videos: [...l.videos, { id: generateId(), ...video }],
      }));
      return { curriculum: persist({ ...state.curriculum, chapters }) };
    });
  },

  updateVideo(lessonId, videoId, updates) {
    set(state => {
      const chapters = mapLesson(state.curriculum.chapters, lessonId, l => ({
        ...l, videos: l.videos.map(v => v.id === videoId ? { ...v, ...updates } : v),
      }));
      return { curriculum: persist({ ...state.curriculum, chapters }) };
    });
  },

  deleteVideo(lessonId, videoId) {
    set(state => {
      const chapters = mapLesson(state.curriculum.chapters, lessonId, l => ({
        ...l, videos: l.videos.filter(v => v.id !== videoId),
      }));
      return { curriculum: persist({ ...state.curriculum, chapters }) };
    });
  },

  addResource(lessonId, resource) {
    set(state => {
      const chapters = mapLesson(state.curriculum.chapters, lessonId, l => ({
        ...l, resources: [...l.resources, { id: generateId(), ...resource }],
      }));
      return { curriculum: persist({ ...state.curriculum, chapters }) };
    });
  },

  updateResource(lessonId, resourceId, updates) {
    set(state => {
      const chapters = mapLesson(state.curriculum.chapters, lessonId, l => ({
        ...l, resources: l.resources.map(r => r.id === resourceId ? { ...r, ...updates } : r),
      }));
      return { curriculum: persist({ ...state.curriculum, chapters }) };
    });
  },

  deleteResource(lessonId, resourceId) {
    set(state => {
      const chapters = mapLesson(state.curriculum.chapters, lessonId, l => ({
        ...l, resources: l.resources.filter(r => r.id !== resourceId),
      }));
      return { curriculum: persist({ ...state.curriculum, chapters }) };
    });
  },

  addPrompt(lessonId, prompt) {
    set(state => {
      const chapters = mapLesson(state.curriculum.chapters, lessonId, l => ({
        ...l, prompts: [...l.prompts, { id: generateId(), ...prompt }],
      }));
      return { curriculum: persist({ ...state.curriculum, chapters }) };
    });
  },

  updatePrompt(lessonId, promptId, updates) {
    set(state => {
      const chapters = mapLesson(state.curriculum.chapters, lessonId, l => ({
        ...l, prompts: l.prompts.map(p => p.id === promptId ? { ...p, ...updates } : p),
      }));
      return { curriculum: persist({ ...state.curriculum, chapters }) };
    });
  },

  deletePrompt(lessonId, promptId) {
    set(state => {
      const chapters = mapLesson(state.curriculum.chapters, lessonId, l => ({
        ...l, prompts: l.prompts.filter(p => p.id !== promptId),
      }));
      return { curriculum: persist({ ...state.curriculum, chapters }) };
    });
  },

  addExercise(lessonId, exercise) {
    set(state => {
      const chapters = mapLesson(state.curriculum.chapters, lessonId, l => ({
        ...l, exercises: [...l.exercises, { id: generateId(), ...exercise }],
      }));
      return { curriculum: persist({ ...state.curriculum, chapters }) };
    });
  },

  updateExercise(lessonId, exerciseId, updates) {
    set(state => {
      const chapters = mapLesson(state.curriculum.chapters, lessonId, l => ({
        ...l, exercises: l.exercises.map(e => e.id === exerciseId ? { ...e, ...updates } : e),
      }));
      return { curriculum: persist({ ...state.curriculum, chapters }) };
    });
  },

  deleteExercise(lessonId, exerciseId) {
    set(state => {
      const chapters = mapLesson(state.curriculum.chapters, lessonId, l => ({
        ...l, exercises: l.exercises.filter(e => e.id !== exerciseId),
      }));
      return { curriculum: persist({ ...state.curriculum, chapters }) };
    });
  },

  addAssessment(lessonId, assessment) {
    set(state => {
      const chapters = mapLesson(state.curriculum.chapters, lessonId, l => ({
        ...l, assessments: [...l.assessments, { id: generateId(), ...assessment }],
      }));
      return { curriculum: persist({ ...state.curriculum, chapters }) };
    });
  },

  updateAssessment(lessonId, assessmentId, updates) {
    set(state => {
      const chapters = mapLesson(state.curriculum.chapters, lessonId, l => ({
        ...l, assessments: l.assessments.map(a => a.id === assessmentId ? { ...a, ...updates } : a),
      }));
      return { curriculum: persist({ ...state.curriculum, chapters }) };
    });
  },

  deleteAssessment(lessonId, assessmentId) {
    set(state => {
      const chapters = mapLesson(state.curriculum.chapters, lessonId, l => ({
        ...l, assessments: l.assessments.filter(a => a.id !== assessmentId),
      }));
      return { curriculum: persist({ ...state.curriculum, chapters }) };
    });
  },

  addAudio(lessonId, audio) {
    set(state => {
      const chapters = mapLesson(state.curriculum.chapters, lessonId, l => ({
        ...l, audio: [...(l.audio ?? []), { id: generateId(), ...audio }],
      }));
      return { curriculum: persist({ ...state.curriculum, chapters }) };
    });
  },

  updateAudio(lessonId, audioId, updates) {
    set(state => {
      const chapters = mapLesson(state.curriculum.chapters, lessonId, l => ({
        ...l, audio: (l.audio ?? []).map(a => a.id === audioId ? { ...a, ...updates } : a),
      }));
      return { curriculum: persist({ ...state.curriculum, chapters }) };
    });
  },

  deleteAudio(lessonId, audioId) {
    set(state => {
      const chapters = mapLesson(state.curriculum.chapters, lessonId, l => ({
        ...l, audio: (l.audio ?? []).filter(a => a.id !== audioId),
      }));
      return { curriculum: persist({ ...state.curriculum, chapters }) };
    });
  },

  updateRelatedContent(lessonId, relatedContent) {
    set(state => {
      const chapters = mapLesson(state.curriculum.chapters, lessonId, l => ({
        ...l, relatedContent,
      }));
      return { curriculum: persist({ ...state.curriculum, chapters }) };
    });
  },

  importCurriculum(incoming, mode) {
    set(state => {
      let chapters: Chapter[];
      if (mode === 'full') {
        chapters = incoming.chapters;
      } else {
        const existingMap = new Map(state.curriculum.chapters.map(c => [c.id, c]));
        incoming.chapters.forEach(c => existingMap.set(c.id, c));
        chapters = Array.from(existingMap.values()).sort((a, b) => a.order - b.order);
      }
      const updated: Curriculum = { ...state.curriculum, chapters };
      return { curriculum: persist(updated) };
    });
  },

  importChapter(chapter) {
    set(state => {
      const existingIndex = state.curriculum.chapters.findIndex(c => c.id === chapter.id);
      let chapters: Chapter[];
      if (existingIndex >= 0) {
        chapters = state.curriculum.chapters.map(c => c.id === chapter.id ? chapter : c);
      } else {
        chapters = [...state.curriculum.chapters, { ...chapter, order: state.curriculum.chapters.length + 1 }];
      }
      const updated: Curriculum = { ...state.curriculum, chapters };
      return { curriculum: persist(updated) };
    });
  },
}));
