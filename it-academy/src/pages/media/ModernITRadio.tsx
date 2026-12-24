import { useState, useRef, useEffect } from 'react';
import {
  Radio, Upload, Download, Plus, Heart, History, ListMusic,
  Trash2, Pencil, X, Music, Check, Play,
} from 'lucide-react';
import { useRadioStore } from '../../store/radioStore';
import { useCurriculumStore } from '../../store/curriculumStore';
import { TrackCard } from '../../components/radio/TrackCard';
import { getAudioBlob, saveAudioBlob, deleteAudioBlob, exportBlobsAsBase64, importBlobsFromBase64 } from '../../lib/mediaStorage';
import { clearCachedCoverUrl, getCachedCoverUrl, setCachedCoverUrl } from '../../lib/coverCache';
import { generateId } from '../../lib/ids';
import { RADIO_CATEGORIES, getCategoryMeta } from '../../types/radio';
import type { RadioTrack, RadioCategory, RadioPlaylist } from '../../types/radio';
import type { RadioExportBundle } from '../../types/radio';

type MainTab = 'all' | 'favorites' | 'history' | 'playlists';


function downloadJson(data: object, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ─────────────────────────────────────────────
// Upload / Edit Modal
// ─────────────────────────────────────────────

interface TrackFormModalProps {
  mode: 'add' | 'edit';
  initial?: RadioTrack;
  chapters: { id: string; titleHe: string; subchapters: { lessons: { id: string; title: string }[] }[] }[];
  onClose: () => void;
  onSave: (data: {
    track: Omit<RadioTrack, 'id' | 'fileKey' | 'fileName' | 'createdAt' | 'isFavorite'> & { durationSeconds?: number };
    audioFile?: File;
    coverFile?: File | null;
    clearCover?: boolean;
  }) => Promise<void>;
}

function TrackFormModal({ mode, initial, chapters, onClose, onSave }: TrackFormModalProps) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [category, setCategory] = useState<RadioCategory>(initial?.category ?? 'it-talks');
  const [language, setLanguage] = useState<'he' | 'en' | 'mixed'>(initial?.language ?? 'he');
  const [chapterId, setChapterId] = useState(initial?.chapterId ?? '');
  const [lessonId, setLessonId] = useState(initial?.lessonId ?? '');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [clearCover, setClearCover] = useState(false);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [isDraggingAudio, setIsDraggingAudio] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const audioInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const selectedChapter = chapters.find(c => c.id === chapterId);
  const lessonsInChapter = selectedChapter?.subchapters.flatMap(s => s.lessons) ?? [];

  function handleAudioDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDraggingAudio(false);
    const file = e.dataTransfer.files[0];
    if (file && /audio\//i.test(file.type)) {
      setAudioFile(file);
      if (!title) setTitle(file.name.replace(/\.[^.]+$/, ''));
    }
  }

  function handleAudioFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setAudioFile(file);
    if (file && !title) setTitle(file.name.replace(/\.[^.]+$/, ''));
  }

  function handleCoverFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setCoverFile(file);
    setClearCover(false);
    if (file) {
      const url = URL.createObjectURL(file);
      setCoverPreview(url);
    } else {
      setCoverPreview(null);
    }
  }

  async function handleSave() {
    const errs: Record<string, string> = {};
    if (!title.trim()) errs.title = 'שדה חובה';
    if (mode === 'add' && !audioFile) errs.audio = 'נדרש קובץ שמע';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setIsSaving(true);
    try {
      await onSave({
        track: {
          title: title.trim(),
          description: description.trim() || undefined,
          category,
          language,
          chapterId: chapterId || undefined,
          lessonId: lessonId || undefined,
        },
        audioFile: audioFile ?? undefined,
        coverFile,
        clearCover,
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-[#0d1424] border border-white/[0.1] rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 flex items-center justify-between px-5 py-4 border-b border-white/[0.08] bg-[#0d1424] z-10">
          <h2 className="text-base font-bold text-white">
            {mode === 'add' ? 'העלאת קובץ שמע' : 'עריכת פרק'}
          </h2>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-500 hover:text-white transition-colors">
            <X size={16} />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-4">

          {/* Audio file (add mode only) */}
          {mode === 'add' && (
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">קובץ שמע *</label>
              <div
                onDragOver={(e) => { e.preventDefault(); setIsDraggingAudio(true); }}
                onDragLeave={() => setIsDraggingAudio(false)}
                onDrop={handleAudioDrop}
                onClick={() => audioInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
                  isDraggingAudio
                    ? 'border-teal-500/60 bg-teal-500/[0.06]'
                    : errors.audio
                    ? 'border-rose-500/40 bg-rose-500/[0.03]'
                    : 'border-white/[0.1] hover:border-teal-500/40 hover:bg-white/[0.02]'
                }`}
              >
                <Upload size={20} className="text-slate-500 mx-auto mb-2" />
                {audioFile ? (
                  <p className="text-sm text-teal-400 font-medium">{audioFile.name}</p>
                ) : (
                  <>
                    <p className="text-sm text-slate-400">גרור קובץ MP3, WAV או M4A</p>
                    <p className="text-xs text-slate-600 mt-1">או לחץ לבחירה</p>
                  </>
                )}
              </div>
              {errors.audio && <p className="text-xs text-rose-400 mt-1">{errors.audio}</p>}
              <input
                ref={audioInputRef}
                type="file"
                accept="audio/mp3,audio/mpeg,audio/wav,audio/m4a,audio/*"
                onChange={handleAudioFileChange}
                className="hidden"
              />
            </div>
          )}

          {/* Cover image */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">תמונת כריכה (אופציונלי)</label>
            <div className="flex items-center gap-3">
              <div
                onClick={() => coverInputRef.current?.click()}
                className="w-16 h-16 rounded-xl border-2 border-dashed border-white/[0.1] hover:border-teal-500/40 flex items-center justify-center cursor-pointer overflow-hidden transition-colors flex-shrink-0"
              >
                {coverPreview ? (
                  <img src={coverPreview} alt="cover" className="w-full h-full object-cover" />
                ) : (
                  <Music size={20} className="text-slate-600" />
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <button
                  onClick={() => coverInputRef.current?.click()}
                  className="text-xs text-teal-400 hover:text-teal-300 transition-colors text-right"
                >
                  {coverPreview || (mode === 'edit' && initial?.coverKey && !clearCover) ? 'שנה תמונה' : 'העלה תמונה'}
                </button>
                {(coverPreview || (mode === 'edit' && initial?.coverKey && !clearCover)) && (
                  <button
                    onClick={() => { setCoverFile(null); setCoverPreview(null); if (mode === 'edit') setClearCover(true); }}
                    className="text-xs text-slate-500 hover:text-rose-400 transition-colors text-right"
                  >
                    הסר תמונה
                  </button>
                )}
              </div>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleCoverFileChange}
                className="hidden"
              />
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">כותרת *</label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="שם הפרק"
              className={`w-full text-sm bg-white/[0.05] border rounded-xl px-3 py-2.5 text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-teal-500/50 ${errors.title ? 'border-rose-500/40' : 'border-white/[0.1]'}`}
            />
            {errors.title && <p className="text-xs text-rose-400 mt-1">{errors.title}</p>}
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">תיאור (אופציונלי)</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={2}
              placeholder="תיאור קצר של הפרק..."
              className="w-full text-sm bg-white/[0.05] border border-white/[0.1] rounded-xl px-3 py-2.5 text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-teal-500/50 resize-none"
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">קטגוריה</label>
            <div className="grid grid-cols-2 gap-2">
              {RADIO_CATEGORIES.map(cat => {
                const isSelected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setCategory(cat.id)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                      isSelected
                        ? `${cat.bgColor} ${cat.textColor} ${cat.borderColor}`
                        : 'bg-white/[0.03] border-white/[0.08] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {isSelected && <Check size={12} />}
                    {cat.labelHe}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Language */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">שפה</label>
            <select
              value={language}
              onChange={e => setLanguage(e.target.value as 'he' | 'en' | 'mixed')}
              className="w-full text-sm bg-white/[0.05] border border-white/[0.1] rounded-xl px-3 py-2.5 text-white focus:outline-none"
            >
              <option value="he">עברית</option>
              <option value="en">English</option>
              <option value="mixed">עברית / English</option>
            </select>
          </div>

          {/* Chapter */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">פרק קורס (אופציונלי)</label>
            <select
              value={chapterId}
              onChange={e => { setChapterId(e.target.value); setLessonId(''); }}
              className="w-full text-sm bg-white/[0.05] border border-white/[0.1] rounded-xl px-3 py-2.5 text-white focus:outline-none"
            >
              <option value="">ללא שיוך לפרק</option>
              {chapters.map(ch => (
                <option key={ch.id} value={ch.id}>{ch.titleHe}</option>
              ))}
            </select>
          </div>

          {/* Lesson (conditional) */}
          {chapterId && lessonsInChapter.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">שיעור (אופציונלי)</label>
              <select
                value={lessonId}
                onChange={e => setLessonId(e.target.value)}
                className="w-full text-sm bg-white/[0.05] border border-white/[0.1] rounded-xl px-3 py-2.5 text-white focus:outline-none"
              >
                <option value="">ללא שיוך לשיעור</option>
                {lessonsInChapter.map(lesson => (
                  <option key={lesson.id} value={lesson.id}>{lesson.title}</option>
                ))}
              </select>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="flex-1 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? 'שומר...' : mode === 'add' ? 'העלה' : 'שמור שינויים'}
            </button>
            <button
              onClick={onClose}
              disabled={isSaving}
              className="px-5 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.08] text-slate-300 text-sm font-semibold transition-colors"
            >
              ביטול
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────

export function ModernITRadio() {
  const { tracks, playlists, history, addTrack, updateTrack, deleteTrack, createPlaylist, deletePlaylist, renamePlaylist, playTrack, restoreTracks } = useRadioStore();
  const { curriculum } = useCurriculumStore();

  const [mainTab, setMainTab] = useState<MainTab>('all');
  const [categoryFilter, setCategoryFilter] = useState<RadioCategory | null>(null);
  const [chapterFilter, setChapterFilter] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [editingTrackId, setEditingTrackId] = useState<string | null>(null);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [renamingPlaylistId, setRenamingPlaylistId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  const chapters = curriculum.chapters;

  // Filtered track list for "All" tab
  const filteredTracks = tracks.filter(t => {
    if (categoryFilter && t.category !== categoryFilter) return false;
    if (chapterFilter && t.chapterId !== chapterFilter) return false;
    return true;
  });

  const filteredIds = filteredTracks.map(t => t.id);
  const favoriteTracks = tracks.filter(t => t.isFavorite);
  const historyTracks = history.map(id => tracks.find(t => t.id === id)).filter(Boolean) as RadioTrack[];

  const chaptersWithTracks = chapters.filter(ch =>
    tracks.some(t => t.chapterId === ch.id)
  );

  const editingTrack = editingTrackId ? tracks.find(t => t.id === editingTrackId) : undefined;

  async function handleAddTrack(data: Parameters<TrackFormModalProps['onSave']>[0]) {
    if (!data.audioFile) return;
    const id = generateId();
    const fileKey = `radio:${id}`;

    await saveAudioBlob(fileKey, data.audioFile);

    let coverKey: string | undefined;
    if (data.coverFile) {
      coverKey = `cover:${id}`;
      await saveAudioBlob(coverKey, data.coverFile);
    }

    // Try to get duration
    let durationSeconds: number | undefined;
    try {
      durationSeconds = await new Promise<number>((resolve) => {
        const audio = new Audio();
        const url = URL.createObjectURL(data.audioFile!);
        audio.onloadedmetadata = () => {
          URL.revokeObjectURL(url);
          resolve(audio.duration);
        };
        audio.onerror = () => { URL.revokeObjectURL(url); resolve(0); };
        audio.src = url;
      });
    } catch {
      durationSeconds = 0;
    }

    const track: RadioTrack = {
      id,
      fileKey,
      fileName: data.audioFile.name,
      coverKey,
      isFavorite: false,
      createdAt: new Date().toISOString(),
      durationSeconds: durationSeconds > 0 ? durationSeconds : undefined,
      ...data.track,
    };

    addTrack(track);
    setShowUpload(false);
  }

  async function handleEditTrack(data: Parameters<TrackFormModalProps['onSave']>[0]) {
    if (!editingTrackId) return;
    const existing = tracks.find(t => t.id === editingTrackId);
    if (!existing) return;

    let coverKey = existing.coverKey;

    if (data.clearCover && existing.coverKey) {
      await deleteAudioBlob(existing.coverKey);
      clearCachedCoverUrl(existing.coverKey);
      coverKey = undefined;
    } else if (data.coverFile) {
      if (existing.coverKey) {
        clearCachedCoverUrl(existing.coverKey);
      }
      const newCoverKey = `cover:${editingTrackId}`;
      await saveAudioBlob(newCoverKey, data.coverFile);
      coverKey = newCoverKey;
    }

    updateTrack(editingTrackId, { ...data.track, coverKey });
    setEditingTrackId(null);
  }

  async function handleDeleteTrack(trackId: string) {
    if (!confirm('למחוק פרק זה?')) return;
    const track = tracks.find(t => t.id === trackId);
    if (track) {
      await deleteAudioBlob(track.fileKey).catch(() => {});
      if (track.coverKey) {
        await deleteAudioBlob(track.coverKey).catch(() => {});
        clearCachedCoverUrl(track.coverKey);
      }
    }
    deleteTrack(trackId);
  }

  async function handleExport() {
    setIsExporting(true);
    try {
      const blobKeys: string[] = [];
      for (const track of tracks) {
        blobKeys.push(track.fileKey);
        if (track.coverKey) blobKeys.push(track.coverKey);
      }
      const blobs = await exportBlobsAsBase64(blobKeys);
      const bundle: RadioExportBundle = {
        version: 1,
        exportedAt: new Date().toISOString(),
        tracks,
        playlists,
        blobs,
      };
      downloadJson(bundle, `modern-it-radio-${Date.now()}.json`);
    } finally {
      setIsExporting(false);
    }
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const bundle = JSON.parse(text) as RadioExportBundle;
      if (bundle.version !== 1 || !Array.isArray(bundle.tracks)) {
        alert('קובץ לא תקין');
        return;
      }
      await importBlobsFromBase64(bundle.blobs ?? {});
      restoreTracks(bundle.tracks, bundle.playlists ?? []);
      alert(`יובאו ${bundle.tracks.length} פרקים בהצלחה`);
    } catch {
      alert('שגיאה בייבוא הקובץ');
    }
    e.target.value = '';
  }

  function handleCreatePlaylist() {
    if (!newPlaylistName.trim()) return;
    createPlaylist(newPlaylistName.trim());
    setNewPlaylistName('');
  }

  function handlePlayPlaylist(playlist: RadioPlaylist) {
    if (playlist.trackIds.length === 0) return;
    playTrack(playlist.trackIds[0], playlist.trackIds);
  }

  const selectedPlaylist = playlists.find(p => p.id === selectedPlaylistId);
  const selectedPlaylistTracks = selectedPlaylist
    ? (selectedPlaylist.trackIds.map(id => tracks.find(t => t.id === id)).filter(Boolean) as RadioTrack[])
    : [];

  return (
    <div className="page-enter">
      {/* Hero */}
      <div className="bg-gradient-to-b from-[#0a1628] to-[#070b14] border-b border-white/[0.06]">
        <div className="max-w-6xl mx-auto px-6 py-8">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-teal-500 to-cyan-600 flex items-center justify-center shadow-lg shadow-teal-500/25">
                <Radio size={22} className="text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-black text-white tracking-tight">Modern IT Radio</h1>
                <p className="text-sm text-slate-500">
                  {tracks.length > 0
                    ? `${tracks.length} פרקים · ${RADIO_CATEGORIES.filter(c => tracks.some(t => t.category === c.id)).length} קטגוריות`
                    : 'העלה פרקים ותתחיל להאזין'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => importInputRef.current?.click()}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-slate-400 hover:text-white hover:bg-white/[0.06] border border-white/[0.08] transition-all"
              >
                <Download size={14} />
                ייבוא
              </button>
              <button
                onClick={handleExport}
                disabled={isExporting || tracks.length === 0}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-slate-400 hover:text-white hover:bg-white/[0.06] border border-white/[0.08] transition-all disabled:opacity-40"
              >
                <Download size={14} className="rotate-180" />
                {isExporting ? 'מייצא...' : 'ייצוא'}
              </button>
              <button
                onClick={() => setShowUpload(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-teal-600 hover:bg-teal-500 text-white transition-colors shadow-lg shadow-teal-900/40"
              >
                <Plus size={15} />
                העלה פרק
              </button>
            </div>
          </div>

          {/* Category cards */}
          {tracks.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
              {RADIO_CATEGORIES.map(cat => {
                const count = tracks.filter(t => t.category === cat.id).length;
                const isSelected = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => { setCategoryFilter(isSelected ? null : cat.id); setMainTab('all'); setChapterFilter(null); }}
                    className={`relative overflow-hidden rounded-xl p-4 text-right border transition-all duration-200 ${
                      isSelected
                        ? 'border-white/20 scale-[0.98]'
                        : 'border-white/[0.07] hover:border-white/[0.14]'
                    }`}
                  >
                    <div className={`absolute inset-0 bg-gradient-to-br ${cat.gradient} opacity-${isSelected ? '30' : '15'} transition-opacity`} />
                    <div className="relative">
                      <p className={`text-sm font-bold ${cat.textColor}`}>{cat.labelHe}</p>
                      <p className="text-xl font-black text-white mt-1">{count}</p>
                      <p className="text-[10px] text-slate-500">פרקים</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-6">

        {/* Tab bar */}
        <div className="flex overflow-x-auto whitespace-nowrap items-center gap-1 mb-6 border-b border-white/[0.07] pb-0">
          {([
            { id: 'all', label: 'הכל', icon: <Radio size={13} /> },
            { id: 'favorites', label: 'מועדפים', icon: <Heart size={13} /> },
            { id: 'history', label: 'היסטוריה', icon: <History size={13} /> },
            { id: 'playlists', label: 'פלייליסטים', icon: <ListMusic size={13} /> },
          ] as { id: MainTab; label: string; icon: React.ReactNode }[]).map(tab => (
            <button
              key={tab.id}
              onClick={() => setMainTab(tab.id)}
              className={`shrink-0 flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium transition-all relative ${
                mainTab === tab.id
                  ? 'text-teal-400'
                  : 'text-slate-500 hover:text-slate-200'
              }`}
            >
              {tab.icon}
              {tab.label}
              {mainTab === tab.id && (
                <span className="absolute bottom-0 inset-x-0 h-0.5 bg-teal-500 rounded-t-full" />
              )}
            </button>
          ))}
        </div>

        {/* ALL tab */}
        {mainTab === 'all' && (
          <>
            {/* Chapter filter */}
            {chaptersWithTracks.length > 1 && (
              <div className="flex flex-wrap gap-2 mb-5">
                <button
                  onClick={() => setChapterFilter(null)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                    !chapterFilter
                      ? 'bg-teal-500/15 text-teal-400 border-teal-500/30'
                      : 'bg-white/[0.03] text-slate-400 border-white/[0.08] hover:text-slate-200'
                  }`}
                >
                  כל הפרקים
                </button>
                {chaptersWithTracks.map(ch => (
                  <button
                    key={ch.id}
                    onClick={() => setChapterFilter(ch.id === chapterFilter ? null : ch.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                      chapterFilter === ch.id
                        ? 'bg-teal-500/15 text-teal-400 border-teal-500/30'
                        : 'bg-white/[0.03] text-slate-400 border-white/[0.08] hover:text-slate-200'
                    }`}
                  >
                    {ch.titleHe}
                  </button>
                ))}
              </div>
            )}

            {filteredTracks.length === 0 ? (
              <EmptyState onUpload={() => setShowUpload(true)} hasFilters={!!(categoryFilter || chapterFilter)} />
            ) : (
              <div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {filteredTracks.map(track => (
                  <TrackCard
                    key={track.id}
                    track={track}
                    playlists={playlists}
                    onEdit={setEditingTrackId}
                    onDelete={handleDeleteTrack}
                    contextIds={filteredIds}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* FAVORITES tab */}
        {mainTab === 'favorites' && (
          <>
            {favoriteTracks.length === 0 ? (
              <div className="text-center py-16 text-slate-500">
                <Heart size={40} className="mx-auto mb-3 opacity-30" />
                <p className="font-semibold text-slate-400">אין מועדפים עדיין</p>
                <p className="text-sm mt-1">לחץ על ♥ על כרטיס פרק כדי להוסיף למועדפים</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {favoriteTracks.map(track => (
                  <TrackCard
                    key={track.id}
                    track={track}
                    playlists={playlists}
                    onEdit={setEditingTrackId}
                    onDelete={handleDeleteTrack}
                    contextIds={favoriteTracks.map(t => t.id)}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* HISTORY tab */}
        {mainTab === 'history' && (
          <>
            {historyTracks.length === 0 ? (
              <div className="text-center py-16 text-slate-500">
                <History size={40} className="mx-auto mb-3 opacity-30" />
                <p className="font-semibold text-slate-400">אין היסטוריית האזנה</p>
                <p className="text-sm mt-1">פרקים שהאזנת להם יופיעו כאן</p>
              </div>
            ) : (
              <div className="space-y-2">
                {historyTracks.map((track, index) => (
                  <HistoryRow
                    key={`${track.id}-${index}`}
                    track={track}
                    onPlay={() => playTrack(track.id, historyTracks.map(t => t.id))}
                    onEdit={setEditingTrackId}
                    onDelete={handleDeleteTrack}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* PLAYLISTS tab */}
        {mainTab === 'playlists' && (
          <div>
            {/* Create playlist */}
            <div className="flex gap-2 mb-6">
              <input
                type="text"
                value={newPlaylistName}
                onChange={e => setNewPlaylistName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleCreatePlaylist()}
                placeholder="שם הפלייליסט החדש..."
                className="flex-1 text-sm bg-white/[0.05] border border-white/[0.1] rounded-xl px-3 py-2.5 text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-teal-500/50"
              />
              <button
                onClick={handleCreatePlaylist}
                disabled={!newPlaylistName.trim()}
                className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-semibold transition-colors disabled:opacity-40"
              >
                <Plus size={15} />
              </button>
            </div>

            {/* Playlist detail view */}
            {selectedPlaylistId && selectedPlaylist ? (
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <button
                    onClick={() => setSelectedPlaylistId(null)}
                    className="text-xs text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    ← חזרה
                  </button>
                  <h3 className="text-lg font-bold text-white">{selectedPlaylist.name}</h3>
                  <span className="text-xs text-slate-500">{selectedPlaylist.trackIds.length} פרקים</span>
                </div>
                {selectedPlaylistTracks.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">הפלייליסט ריק. הוסף פרקים דרך תפריט הפרק.</p>
                ) : (
                  <div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {selectedPlaylistTracks.map(track => (
                      <TrackCard
                        key={track.id}
                        track={track}
                        playlists={playlists}
                        onEdit={setEditingTrackId}
                        onDelete={handleDeleteTrack}
                        contextIds={selectedPlaylistTracks.map(t => t.id)}
                      />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <>
                {playlists.length === 0 ? (
                  <div className="text-center py-16 text-slate-500">
                    <ListMusic size={40} className="mx-auto mb-3 opacity-30" />
                    <p className="font-semibold text-slate-400">אין פלייליסטים עדיין</p>
                    <p className="text-sm mt-1">צור פלייליסט חדש למעלה</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {playlists.map(pl => (
                      <PlaylistCard
                        key={pl.id}
                        playlist={pl}
                        tracks={tracks}
                        isRenaming={renamingPlaylistId === pl.id}
                        renameValue={renameValue}
                        onRenameChange={setRenameValue}
                        onStartRename={() => { setRenamingPlaylistId(pl.id); setRenameValue(pl.name); }}
                        onConfirmRename={() => { renamePlaylist(pl.id, renameValue.trim() || pl.name); setRenamingPlaylistId(null); }}
                        onPlay={() => handlePlayPlaylist(pl)}
                        onDelete={() => deletePlaylist(pl.id)}
                        onOpen={() => setSelectedPlaylistId(pl.id)}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Upload modal */}
      {showUpload && (
        <TrackFormModal
          mode="add"
          chapters={chapters}
          onClose={() => setShowUpload(false)}
          onSave={handleAddTrack}
        />
      )}

      {/* Edit modal */}
      {editingTrackId && editingTrack && (
        <TrackFormModal
          mode="edit"
          initial={editingTrack}
          chapters={chapters}
          onClose={() => setEditingTrackId(null)}
          onSave={handleEditTrack}
        />
      )}

      {/* Hidden import input */}
      <input
        ref={importInputRef}
        type="file"
        accept="application/json"
        onChange={handleImport}
        className="hidden"
      />
    </div>
  );
}

// ─────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────

function EmptyState({ onUpload, hasFilters }: { onUpload: () => void; hasFilters: boolean }) {
  if (hasFilters) {
    return (
      <div className="text-center py-20 text-slate-500">
        <Music size={48} className="mx-auto mb-4 opacity-20" />
        <p className="font-semibold text-slate-400">אין פרקים בסינון זה</p>
        <p className="text-sm mt-1">נסה לשנות את הסינון</p>
      </div>
    );
  }
  return (
    <div className="text-center py-20">
      <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-teal-600 to-cyan-700 flex items-center justify-center mx-auto mb-5 shadow-2xl shadow-teal-900/50">
        <Radio size={32} className="text-white" />
      </div>
      <h2 className="text-xl font-bold text-white mb-2">Modern IT Radio</h2>
      <p className="text-slate-500 text-sm mb-6 max-w-xs mx-auto">
        העלה פרקים, פודקאסטים ושיחות IT — ותתחיל לבנות את ספריית השמע שלך
      </p>
      <button
        onClick={onUpload}
        className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-semibold transition-colors shadow-lg shadow-teal-900/40"
      >
        <Upload size={16} />
        העלה פרק ראשון
      </button>
    </div>
  );
}

interface HistoryRowProps {
  track: RadioTrack;
  onPlay: () => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}

function HistoryRow({ track, onPlay, onEdit, onDelete }: HistoryRowProps) {
  const categoryMeta = getCategoryMeta(track.category);
  const [coverUrl, setCoverUrl] = useState<string | null>(
    track.coverKey ? (getCachedCoverUrl(track.coverKey) ?? null) : null
  );

  useEffect(() => {
    if (!track.coverKey || getCachedCoverUrl(track.coverKey)) return;
    getAudioBlob(track.coverKey).then(blob => {
      if (blob) {
        const url = URL.createObjectURL(blob);
        setCachedCoverUrl(track.coverKey!, url);
        setCoverUrl(url);
      }
    });
  }, [track.coverKey]);

  return (
    <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/[0.07] hover:bg-white/[0.05] group transition-colors">
      <div className="relative flex-shrink-0">
        {coverUrl ? (
          <img src={coverUrl} alt={track.title} className="w-10 h-10 rounded-lg object-cover" />
        ) : (
          <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${categoryMeta.gradient} flex items-center justify-center`}>
            <span className="text-white text-xs font-black">{track.title.slice(0, 2).toUpperCase()}</span>
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-white truncate">{track.title}</p>
        <span className={`text-[10px] font-bold ${categoryMeta.textColor}`}>{categoryMeta.labelHe}</span>
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={onPlay} className="p-2 text-slate-400 hover:text-white transition-colors"><Play size={14} /></button>
        <button onClick={() => onEdit(track.id)} className="p-2 text-slate-400 hover:text-white transition-colors"><Pencil size={13} /></button>
        <button onClick={() => onDelete(track.id)} className="p-2 text-slate-400 hover:text-rose-400 transition-colors"><Trash2 size={13} /></button>
      </div>
    </div>
  );
}

interface PlaylistCardProps {
  playlist: RadioPlaylist;
  tracks: RadioTrack[];
  isRenaming: boolean;
  renameValue: string;
  onRenameChange: (v: string) => void;
  onStartRename: () => void;
  onConfirmRename: () => void;
  onPlay: () => void;
  onDelete: () => void;
  onOpen: () => void;
}

function PlaylistCard({ playlist, tracks, isRenaming, renameValue, onRenameChange, onStartRename, onConfirmRename, onPlay, onDelete, onOpen }: PlaylistCardProps) {
  const playlistTracks = playlist.trackIds
    .slice(0, 4)
    .map(id => tracks.find(t => t.id === id))
    .filter(Boolean) as RadioTrack[];

  return (
    <div
      onClick={onOpen}
      className="bg-white/[0.03] border border-white/[0.07] hover:border-white/[0.12] hover:bg-white/[0.05] rounded-2xl p-4 cursor-pointer transition-all group"
    >
      {/* Mini grid of covers */}
      <div className="grid grid-cols-2 gap-1 w-16 h-16 rounded-xl overflow-hidden mb-3">
        {playlistTracks.length > 0 ? playlistTracks.slice(0, 4).map((t, i) => {
          const cm = getCategoryMeta(t.category);
          return (
            <div key={i} className={`bg-gradient-to-br ${cm.gradient}`} />
          );
        }) : <div className="col-span-2 row-span-2 bg-white/[0.06] flex items-center justify-center"><ListMusic size={20} className="text-slate-600" /></div>}
      </div>

      {isRenaming ? (
        <input
          autoFocus
          value={renameValue}
          onChange={e => onRenameChange(e.target.value)}
          onBlur={onConfirmRename}
          onKeyDown={e => { if (e.key === 'Enter') onConfirmRename(); e.stopPropagation(); }}
          onClick={e => e.stopPropagation()}
          className="w-full text-sm font-bold bg-transparent border-b border-teal-500/50 text-white focus:outline-none pb-0.5"
        />
      ) : (
        <h3 className="text-sm font-bold text-white truncate">{playlist.name}</h3>
      )}
      <p className="text-xs text-slate-500 mt-0.5">{playlist.trackIds.length} פרקים</p>

      <div className="flex items-center gap-1 mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={(e) => { e.stopPropagation(); onPlay(); }} className="p-1.5 rounded-lg text-slate-400 hover:text-white transition-colors"><Play size={14} /></button>
        <button onClick={(e) => { e.stopPropagation(); onStartRename(); }} className="p-1.5 rounded-lg text-slate-400 hover:text-white transition-colors"><Pencil size={13} /></button>
        <button onClick={(e) => { e.stopPropagation(); if (confirm(`למחוק "${playlist.name}"?`)) onDelete(); }} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 transition-colors"><Trash2 size={13} /></button>
      </div>
    </div>
  );
}

