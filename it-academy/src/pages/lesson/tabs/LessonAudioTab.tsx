import { useState, useRef } from 'react';
import { useCurriculumStore } from '../../../store/curriculumStore';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Button } from '../../../components/ui/Button';
import { Input, Textarea } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { AudioPlayer } from '../../../components/media/AudioPlayer';
import { saveAudioBlob, deleteAudioBlob } from '../../../lib/mediaStorage';
import { generateId } from '../../../lib/ids';
import { Trash2, Plus, Link, Upload } from 'lucide-react';
import type { Lesson, AudioResource } from '../../../types/curriculum';

interface Props {
  lesson: Lesson;
  editMode: boolean;
  chapterId: string;
  chapterTitleHe: string;
}

export function LessonAudioTab({ lesson, editMode, chapterId, chapterTitleHe }: Props) {
  const { addAudio, deleteAudio } = useCurriculumStore();
  const [formOpen, setFormOpen] = useState(false);

  const audioList = lesson.audio ?? [];

  async function handleDelete(audio: AudioResource) {
    if (!confirm(`למחוק את "${audio.title}"?`)) return;
    if (audio.sourceType === 'local-file' && audio.fileKey) {
      try { await deleteAudioBlob(audio.fileKey); } catch { /* ignore */ }
    }
    deleteAudio(lesson.id, audio.id);
  }

  if (audioList.length === 0) {
    return (
      <div>
        {editMode && (
          <div className="flex justify-end mb-4">
            <Button size="sm" variant="primary" onClick={() => setFormOpen(true)}>
              <Plus size={14} />
              הוסף שמע
            </Button>
          </div>
        )}
        <EmptyState
          icon="Headphones"
          title="אין תוכן שמע"
          description="ניתן להוסיף פרקי פודקאסט, שיעורי שמע וקבצי MP3 לשיעור זה."
          actionLabel={editMode ? 'הוסף שמע' : undefined}
          onAction={editMode ? () => setFormOpen(true) : undefined}
        />
        {formOpen && (
          <AddAudioModal
            lessonId={lesson.id}
            onClose={() => setFormOpen(false)}
            onAdd={(data) => { addAudio(lesson.id, data); setFormOpen(false); }}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {editMode && (
        <div className="flex justify-end">
          <Button size="sm" variant="primary" onClick={() => setFormOpen(true)}>
            <Plus size={14} />
            הוסף שמע
          </Button>
        </div>
      )}

      {audioList.map(audio => (
        <div key={audio.id} className="relative">
          <AudioPlayer
            audio={audio}
            lessonId={lesson.id}
            lessonTitle={lesson.title}
            chapterId={chapterId}
            chapterTitleHe={chapterTitleHe}
          />
          {editMode && (
            <button
              onClick={() => handleDelete(audio)}
              className="max-sm:static sm:absolute sm:top-3 sm:left-14 p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 transition-colors"
              title="מחק"
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      ))}

      {formOpen && (
        <AddAudioModal
          lessonId={lesson.id}
          onClose={() => setFormOpen(false)}
          onAdd={(data) => { addAudio(lesson.id, data); setFormOpen(false); }}
        />
      )}
    </div>
  );
}

interface AddAudioModalProps {
  lessonId: string;
  onClose: () => void;
  onAdd: (data: Omit<AudioResource, 'id'>) => void;
}

function AddAudioModal({ onClose, onAdd }: AddAudioModalProps) {
  const [mode, setMode] = useState<'url' | 'file'>('url');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [language, setLanguage] = useState<'he' | 'en' | 'mixed'>('he');
  const [isNotebookLM, setIsNotebookLM] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleSave() {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = 'שדה חובה';
    if (mode === 'url' && !url.trim()) e.url = 'שדה חובה';
    if (mode === 'file' && !selectedFile) e.file = 'נדרש לבחור קובץ';
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    if (mode === 'url') {
      onAdd({
        title: title.trim(),
        sourceType: 'external-url',
        url: url.trim(),
        description: description.trim() || undefined,
        language,
        isNotebookLM: isNotebookLM || undefined,
      });
    } else {
      setIsUploading(true);
      try {
        const fileKey = generateId();
        await saveAudioBlob(fileKey, selectedFile!);
        onAdd({
          title: title.trim(),
          sourceType: 'local-file',
          fileKey,
          fileName: selectedFile!.name,
          description: description.trim() || undefined,
          language,
        });
      } catch {
        setErrors({ file: 'שגיאה בשמירת הקובץ' });
      } finally {
        setIsUploading(false);
      }
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setSelectedFile(file);
    if (file && !title) setTitle(file.name.replace(/\.[^.]+$/, ''));
  }

  return (
    <Modal open onClose={onClose} title="הוספת תוכן שמע" size="lg">
      <div className="flex flex-col gap-4">
        {/* Mode selector */}
        <div className="flex gap-2">
          <button
            onClick={() => setMode('url')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border text-sm font-semibold transition-colors ${
              mode === 'url'
                ? 'bg-teal-500/15 border-teal-500/30 text-teal-400'
                : 'bg-white/[0.03] border-white/[0.08] text-slate-400 hover:text-slate-200'
            }`}
          >
            <Link size={14} />
            קישור חיצוני
          </button>
          <button
            onClick={() => setMode('file')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border text-sm font-semibold transition-colors ${
              mode === 'file'
                ? 'bg-teal-500/15 border-teal-500/30 text-teal-400'
                : 'bg-white/[0.03] border-white/[0.08] text-slate-400 hover:text-slate-200'
            }`}
          >
            <Upload size={14} />
            קובץ MP3
          </button>
        </div>

        <Input label="כותרת" value={title} onChange={e => setTitle(e.target.value)} error={errors.title} />

        {mode === 'url' ? (
          <div className="flex flex-col gap-3">
            <Input
              label="קישור לשמע (URL)"
              value={url}
              onChange={e => setUrl(e.target.value)}
              error={errors.url}
              dir="ltr"
              className="ltr"
              placeholder="https://..."
            />
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="notebooklm"
                checked={isNotebookLM}
                onChange={e => setIsNotebookLM(e.target.checked)}
                className="w-4 h-4 rounded"
              />
              <label htmlFor="notebooklm" className="text-sm text-slate-300 cursor-pointer">
                פודקאסט NotebookLM
              </label>
            </div>
          </div>
        ) : (
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">קובץ MP3</label>
            <div
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-colors ${
                errors.file ? 'border-rose-500/40' : 'border-white/[0.1] hover:border-teal-500/40'
              }`}
            >
              <Upload size={20} className="text-slate-500 mx-auto mb-2" />
              {selectedFile ? (
                <span className="text-sm text-teal-400 font-medium">{selectedFile.name}</span>
              ) : (
                <span className="text-sm text-slate-500">לחץ לבחירת קובץ MP3</span>
              )}
            </div>
            {errors.file && <p className="text-xs text-rose-400 mt-1">{errors.file}</p>}
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/mp3,audio/mpeg,audio/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
        )}

        <Textarea label="תיאור (אופציונלי)" value={description} onChange={e => setDescription(e.target.value)} rows={2} />

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1.5">שפה</label>
          <select
            value={language}
            onChange={e => setLanguage(e.target.value as 'he' | 'en' | 'mixed')}
            className="w-full text-sm rounded-xl bg-white/[0.05] border border-white/[0.1] text-white px-3 py-2 focus:outline-none"
          >
            <option value="he">עברית</option>
            <option value="en">English</option>
            <option value="mixed">עברית / English</option>
          </select>
        </div>

        <div className="flex gap-3">
          <Button variant="primary" onClick={handleSave} className="flex-1" disabled={isUploading}>
            {isUploading ? 'שומר...' : 'הוסף'}
          </Button>
          <Button variant="secondary" onClick={onClose} disabled={isUploading}>ביטול</Button>
        </div>
      </div>
    </Modal>
  );
}
