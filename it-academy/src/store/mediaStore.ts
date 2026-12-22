import { create } from 'zustand';

export interface RecentlyPlayedEntry {
  audioId: string;
  lessonId: string;
  lessonTitle: string;
  chapterId: string;
  chapterTitleHe: string;
  audioTitle: string;
  positionSeconds: number;
  playedAt: string;
}

interface MediaStore {
  playbackSpeed: number;
  currentlyPlayingId: string | null;
  recentlyPlayed: RecentlyPlayedEntry[];
  setPlaybackSpeed: (speed: number) => void;
  setCurrentlyPlaying: (audioId: string | null) => void;
  addRecentlyPlayed: (entry: Omit<RecentlyPlayedEntry, 'playedAt'>) => void;
  updateRecentPosition: (audioId: string, positionSeconds: number) => void;
}

const PLAYBACK_SPEED_KEY = 'mit-academy-audio-speed';
const RECENTLY_PLAYED_KEY = 'mit-academy-recent-audio';
const POSITION_KEY_PREFIX = 'mit-academy-audio-pos:';

export function getSavedPosition(audioId: string): number {
  try {
    const raw = localStorage.getItem(POSITION_KEY_PREFIX + audioId);
    return raw ? parseFloat(raw) : 0;
  } catch {
    return 0;
  }
}

export function savePosition(audioId: string, seconds: number): void {
  try {
    localStorage.setItem(POSITION_KEY_PREFIX + audioId, seconds.toString());
  } catch {
    // ignore
  }
}

export function clearPosition(audioId: string): void {
  try {
    localStorage.removeItem(POSITION_KEY_PREFIX + audioId);
  } catch {
    // ignore
  }
}

function loadPlaybackSpeed(): number {
  try {
    const raw = localStorage.getItem(PLAYBACK_SPEED_KEY);
    return raw ? parseFloat(raw) : 1;
  } catch {
    return 1;
  }
}

function loadRecentlyPlayed(): RecentlyPlayedEntry[] {
  try {
    const raw = localStorage.getItem(RECENTLY_PLAYED_KEY);
    return raw ? (JSON.parse(raw) as RecentlyPlayedEntry[]) : [];
  } catch {
    return [];
  }
}

function persistRecentlyPlayed(entries: RecentlyPlayedEntry[]): void {
  try {
    localStorage.setItem(RECENTLY_PLAYED_KEY, JSON.stringify(entries));
  } catch {
    // ignore
  }
}

export const useMediaStore = create<MediaStore>((set, get) => ({
  playbackSpeed: loadPlaybackSpeed(),
  currentlyPlayingId: null,
  recentlyPlayed: loadRecentlyPlayed(),

  setPlaybackSpeed(speed) {
    try { localStorage.setItem(PLAYBACK_SPEED_KEY, speed.toString()); } catch { /* ignore */ }
    set({ playbackSpeed: speed });
  },

  setCurrentlyPlaying(audioId) {
    set({ currentlyPlayingId: audioId });
  },

  addRecentlyPlayed(entry) {
    const existing = get().recentlyPlayed.filter(e => e.audioId !== entry.audioId);
    const newEntry: RecentlyPlayedEntry = { ...entry, playedAt: new Date().toISOString() };
    const updated = [newEntry, ...existing].slice(0, 20);
    persistRecentlyPlayed(updated);
    set({ recentlyPlayed: updated });
  },

  updateRecentPosition(audioId, positionSeconds) {
    const updated = get().recentlyPlayed.map(e =>
      e.audioId === audioId ? { ...e, positionSeconds } : e
    );
    persistRecentlyPlayed(updated);
    set({ recentlyPlayed: updated });
  },
}));
