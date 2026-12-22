export type RadioCategory = 'it-talks' | 'it-5-minutes' | 'it-stories' | 'interview-radio';

export interface RadioCategoryMeta {
  id: RadioCategory;
  labelHe: string;
  gradient: string;
  textColor: string;
  bgColor: string;
  borderColor: string;
}

export const RADIO_CATEGORIES: RadioCategoryMeta[] = [
  {
    id: 'it-talks',
    labelHe: 'IT Talks',
    gradient: 'from-teal-600 to-cyan-800',
    textColor: 'text-teal-400',
    bgColor: 'bg-teal-500/10',
    borderColor: 'border-teal-500/25',
  },
  {
    id: 'it-5-minutes',
    labelHe: 'IT בחמש דקות',
    gradient: 'from-violet-600 to-purple-800',
    textColor: 'text-violet-400',
    bgColor: 'bg-violet-500/10',
    borderColor: 'border-violet-500/25',
  },
  {
    id: 'it-stories',
    labelHe: 'IT Stories',
    gradient: 'from-amber-600 to-orange-800',
    textColor: 'text-amber-400',
    bgColor: 'bg-amber-500/10',
    borderColor: 'border-amber-500/25',
  },
  {
    id: 'interview-radio',
    labelHe: 'Interview Radio',
    gradient: 'from-rose-600 to-pink-800',
    textColor: 'text-rose-400',
    bgColor: 'bg-rose-500/10',
    borderColor: 'border-rose-500/25',
  },
];

export function getCategoryMeta(id: RadioCategory): RadioCategoryMeta {
  return RADIO_CATEGORIES.find(c => c.id === id) ?? RADIO_CATEGORIES[0];
}

export interface RadioTrack {
  id: string;
  title: string;
  description?: string;
  category: RadioCategory;
  chapterId?: string;
  lessonId?: string;
  fileKey: string;
  fileName: string;
  durationSeconds?: number;
  coverKey?: string;
  language?: 'he' | 'en' | 'mixed';
  createdAt: string;
  isFavorite: boolean;
}

export interface RadioPlaylist {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: string;
}

export interface RadioExportBundle {
  version: 1;
  exportedAt: string;
  tracks: RadioTrack[];
  playlists: RadioPlaylist[];
  blobs: Record<string, { base64: string; mimeType: string }>;
}
