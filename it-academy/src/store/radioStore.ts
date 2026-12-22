import { create } from 'zustand';
import type { RadioTrack, RadioPlaylist } from '../types/radio';
import { generateId } from '../lib/ids';

const STORE_KEY = 'mit-academy-radio-library';
const HISTORY_KEY = 'mit-academy-radio-history';

interface StoredData {
  tracks: RadioTrack[];
  playlists: RadioPlaylist[];
}

function shuffleArray<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function loadStoredData(): StoredData {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return raw ? (JSON.parse(raw) as StoredData) : { tracks: [], playlists: [] };
  } catch {
    return { tracks: [], playlists: [] };
  }
}

function persistData(tracks: RadioTrack[], playlists: RadioPlaylist[]): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ tracks, playlists }));
  } catch {
    // ignore storage errors
  }
}

function loadHistory(): string[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function persistHistory(history: string[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch {
    // ignore storage errors
  }
}

export interface RadioStore {
  tracks: RadioTrack[];
  playlists: RadioPlaylist[];
  currentTrackId: string | null;
  queue: string[];
  queueIndex: number;
  shuffle: boolean;
  history: string[];

  addTrack: (track: RadioTrack) => void;
  updateTrack: (id: string, updates: Partial<Omit<RadioTrack, 'id' | 'fileKey' | 'createdAt'>>) => void;
  deleteTrack: (id: string) => void;
  toggleFavorite: (id: string) => void;

  playTrack: (trackId: string, contextIds?: string[]) => void;
  playNext: () => void;
  playPrev: () => void;
  stopPlayback: () => void;
  toggleShuffle: () => void;

  createPlaylist: (name: string) => string;
  deletePlaylist: (id: string) => void;
  renamePlaylist: (id: string, name: string) => void;
  addToPlaylist: (playlistId: string, trackId: string) => void;
  removeFromPlaylist: (playlistId: string, trackId: string) => void;

  addToHistory: (trackId: string) => void;
  restoreTracks: (tracks: RadioTrack[], playlists: RadioPlaylist[]) => void;
}

const { tracks: initialTracks, playlists: initialPlaylists } = loadStoredData();

export const useRadioStore = create<RadioStore>((set, get) => ({
  tracks: initialTracks,
  playlists: initialPlaylists,
  currentTrackId: null,
  queue: [],
  queueIndex: 0,
  shuffle: false,
  history: loadHistory(),

  addTrack(track) {
    const tracks = [...get().tracks, track];
    persistData(tracks, get().playlists);
    set({ tracks });
  },

  updateTrack(id, updates) {
    const tracks = get().tracks.map(t => (t.id === id ? { ...t, ...updates } : t));
    persistData(tracks, get().playlists);
    set({ tracks });
  },

  deleteTrack(id) {
    const tracks = get().tracks.filter(t => t.id !== id);
    const playlists = get().playlists.map(p => ({
      ...p,
      trackIds: p.trackIds.filter(tid => tid !== id),
    }));
    persistData(tracks, playlists);
    const queue = get().queue.filter(qid => qid !== id);
    const currentTrackId = get().currentTrackId === id ? null : get().currentTrackId;
    set({ tracks, playlists, queue, currentTrackId });
  },

  toggleFavorite(id) {
    const tracks = get().tracks.map(t =>
      t.id === id ? { ...t, isFavorite: !t.isFavorite } : t
    );
    persistData(tracks, get().playlists);
    set({ tracks });
  },

  playTrack(trackId, contextIds) {
    const allIds = contextIds ?? get().tracks.map(t => t.id);
    let queue = [...allIds];
    if (get().shuffle) {
      const others = queue.filter(id => id !== trackId);
      queue = [trackId, ...shuffleArray(others)];
    }
    const queueIndex = queue.indexOf(trackId);
    set({ currentTrackId: trackId, queue, queueIndex });
    get().addToHistory(trackId);
  },

  playNext() {
    const { queue, queueIndex } = get();
    if (queue.length === 0) return;
    const nextIndex = (queueIndex + 1) % queue.length;
    set({ currentTrackId: queue[nextIndex], queueIndex: nextIndex });
    get().addToHistory(queue[nextIndex]);
  },

  playPrev() {
    const { queue, queueIndex } = get();
    if (queue.length === 0) return;
    const prevIndex = (queueIndex - 1 + queue.length) % queue.length;
    set({ currentTrackId: queue[prevIndex], queueIndex: prevIndex });
  },

  stopPlayback() {
    set({ currentTrackId: null });
  },

  toggleShuffle() {
    const { shuffle, queue, currentTrackId } = get();
    const newShuffle = !shuffle;
    if (newShuffle && currentTrackId) {
      const others = queue.filter(id => id !== currentTrackId);
      set({ shuffle: newShuffle, queue: [currentTrackId, ...shuffleArray(others)], queueIndex: 0 });
    } else {
      set({ shuffle: newShuffle });
    }
  },

  createPlaylist(name) {
    const id = generateId();
    const playlist: RadioPlaylist = { id, name, trackIds: [], createdAt: new Date().toISOString() };
    const playlists = [...get().playlists, playlist];
    persistData(get().tracks, playlists);
    set({ playlists });
    return id;
  },

  deletePlaylist(id) {
    const playlists = get().playlists.filter(p => p.id !== id);
    persistData(get().tracks, playlists);
    set({ playlists });
  },

  renamePlaylist(id, name) {
    const playlists = get().playlists.map(p => (p.id === id ? { ...p, name } : p));
    persistData(get().tracks, playlists);
    set({ playlists });
  },

  addToPlaylist(playlistId, trackId) {
    const playlists = get().playlists.map(p =>
      p.id === playlistId && !p.trackIds.includes(trackId)
        ? { ...p, trackIds: [...p.trackIds, trackId] }
        : p
    );
    persistData(get().tracks, playlists);
    set({ playlists });
  },

  removeFromPlaylist(playlistId, trackId) {
    const playlists = get().playlists.map(p =>
      p.id === playlistId
        ? { ...p, trackIds: p.trackIds.filter(id => id !== trackId) }
        : p
    );
    persistData(get().tracks, playlists);
    set({ playlists });
  },

  addToHistory(trackId) {
    const history = [trackId, ...get().history.filter(id => id !== trackId)].slice(0, 50);
    persistHistory(history);
    set({ history });
  },

  restoreTracks(newTracks, newPlaylists) {
    const existingIds = new Set(get().tracks.map(t => t.id));
    const existingPlaylistIds = new Set(get().playlists.map(p => p.id));
    const mergedTracks = [...get().tracks, ...newTracks.filter(t => !existingIds.has(t.id))];
    const mergedPlaylists = [...get().playlists, ...newPlaylists.filter(p => !existingPlaylistIds.has(p.id))];
    persistData(mergedTracks, mergedPlaylists);
    set({ tracks: mergedTracks, playlists: mergedPlaylists });
  },
}));
