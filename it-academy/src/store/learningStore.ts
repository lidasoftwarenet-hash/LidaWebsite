import { create } from 'zustand';
import type { LessonStatus, LearningState } from '../types/curriculum';
import { loadLearningState, saveLearningState } from '../lib/storage';
import { useProgressionStore } from './progressionStore';

const MAX_RECENT = 10;

interface LearningStore extends LearningState {
  setLessonStatus: (lessonId: string, status: LessonStatus) => void;
  setLessonNote: (lessonId: string, note: string) => void;
  toggleBookmark: (lessonId: string) => void;
  toggleExerciseCompletion: (exerciseId: string) => void;
  recordRecentlyOpened: (lessonId: string) => void;
  clearAllProgress: () => void;
  restoreState: (state: LearningState) => void;
}

function persist(state: LearningState): LearningState {
  saveLearningState(state);
  return state;
}

const loaded = loadLearningState();

export const useLearningStore = create<LearningStore>((set) => ({
  ...loaded,

  setLessonStatus(lessonId, status) {
    set(state => {
      const updated: LearningState = {
        ...state,
        lessonStatuses: { ...state.lessonStatuses, [lessonId]: status },
      };
      return persist(updated);
    });
    if (status === 'completed') {
      useProgressionStore.getState().awardXP({
        type: 'lesson_completed',
        key: `lesson:${lessonId}`,
        labelHe: 'שיעור הושלם',
      });
    }
  },

  setLessonNote(lessonId, note) {
    set(state => {
      const updated: LearningState = {
        ...state,
        lessonNotes: { ...state.lessonNotes, [lessonId]: note },
      };
      return persist(updated);
    });
  },

  toggleBookmark(lessonId) {
    set(state => {
      const bookmarks = state.bookmarks.includes(lessonId)
        ? state.bookmarks.filter(id => id !== lessonId)
        : [...state.bookmarks, lessonId];
      const updated: LearningState = { ...state, bookmarks };
      return persist(updated);
    });
  },

  toggleExerciseCompletion(exerciseId) {
    set(state => {
      const exerciseCompletions = {
        ...state.exerciseCompletions,
        [exerciseId]: !state.exerciseCompletions[exerciseId],
      };
      const updated: LearningState = { ...state, exerciseCompletions };
      return persist(updated);
    });
  },

  recordRecentlyOpened(lessonId) {
    set(state => {
      const filtered = state.recentlyOpened.filter(id => id !== lessonId);
      const recentlyOpened = [lessonId, ...filtered].slice(0, MAX_RECENT);
      const updated: LearningState = { ...state, recentlyOpened };
      return persist(updated);
    });
  },

  clearAllProgress() {
    const fresh: LearningState = {
      lessonStatuses: {},
      lessonNotes: {},
      exerciseCompletions: {},
      bookmarks: [],
      recentlyOpened: [],
    };
    set(persist(fresh));
  },

  restoreState(incoming) {
    set(persist(incoming));
  },
}));
