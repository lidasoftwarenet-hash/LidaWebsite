import { useState } from 'react';
import { useCurriculumStore } from '../../../store/curriculumStore';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Button } from '../../../components/ui/Button';
import { Input, Textarea } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { PlayCircle, ExternalLink, Pencil, Trash2, Plus, Clock } from 'lucide-react';
import type { Lesson, VideoResource } from '../../../types/curriculum';

function getYouTubeId(url: string): string | null {
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/);
  return match ? match[1] : null;
}

interface Props { lesson: Lesson; editMode: boolean; }

export function LessonVideosTab({ lesson, editMode }: Props) {
  const { addVideo, updateVideo, deleteVideo } = useCurriculumStore();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<VideoResource | null>(null);

  function handleSave(data: Omit<VideoResource, 'id'>) {
    if (editing) {
      updateVideo(lesson.id, editing.id, data);
    } else {
      addVideo(lesson.id, data);
    }
    setFormOpen(false);
    setEditing(null);
  }

  function handleEdit(video: VideoResource) {
    setEditing(video);
    setFormOpen(true);
  }

  function handleDelete(videoId: string, title: string) {
    if (confirm(`למחוק את הסרטון "${title}"?`)) deleteVideo(lesson.id, videoId);
  }

  if (lesson.videos.length === 0) {
    return (
      <EmptyState
        icon="PlayCircle"
        title="אין סרטונים"
        description="סרטוני YouTube ומשאבי וידאו יתווספו לשיעור זה."
        actionLabel={editMode ? 'הוסף סרטון' : undefined}
        onAction={editMode ? () => setFormOpen(true) : undefined}
      />
    );
  }

  return (
    <div className="space-y-4">
      {editMode && (
        <div className="flex justify-end">
          <Button size="sm" variant="primary" onClick={() => { setEditing(null); setFormOpen(true); }}>
            <Plus size={14} />
            הוסף סרטון
          </Button>
        </div>
      )}
      {lesson.videos.map(video => {
        const ytId = getYouTubeId(video.url);
        return (
          <div key={video.id} className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
            {ytId && (
              <div className="aspect-video bg-slate-900">
                <iframe
                  src={`https://www.youtube.com/embed/${ytId}`}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  title={video.title}
                />
              </div>
            )}
            <div className="p-4">
              <div className="flex items-start gap-3">
                {!ytId && <PlayCircle size={20} className="text-slate-400 flex-shrink-0 mt-0.5" />}
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-slate-800 dark:text-white mb-1">{video.title}</h3>
                  {video.description && <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">{video.description}</p>}
                  <div className="flex items-center gap-3 text-xs text-slate-400 dark:text-slate-500">
                    {video.durationMinutes && (
                      <span className="flex items-center gap-1"><Clock size={12} />{video.durationMinutes} דקות</span>
                    )}
                    <a href={video.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline">
                      <ExternalLink size={12} />
                      פתח ב-YouTube
                    </a>
                  </div>
                </div>
                {editMode && (
                  <div className="flex gap-1 flex-shrink-0">
                    <Button size="sm" variant="ghost" onClick={() => handleEdit(video)}><Pencil size={13} /></Button>
                    <Button size="sm" variant="ghost" className="text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20" onClick={() => handleDelete(video.id, video.title)}>
                      <Trash2 size={13} />
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
      {formOpen && (
        <VideoFormModal
          initial={editing ?? undefined}
          onSave={handleSave}
          onClose={() => { setFormOpen(false); setEditing(null); }}
        />
      )}
    </div>
  );
}

function VideoFormModal({ initial, onSave, onClose }: {
  initial?: VideoResource;
  onSave: (data: Omit<VideoResource, 'id'>) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [url, setUrl] = useState(initial?.url ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [duration, setDuration] = useState(initial?.durationMinutes?.toString() ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  function handleSave() {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = 'שדה חובה';
    if (!url.trim()) e.url = 'שדה חובה';
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    onSave({ title: title.trim(), url: url.trim(), description: description.trim(), durationMinutes: duration ? Number(duration) : undefined });
  }

  return (
    <Modal open onClose={onClose} title={initial ? 'עריכת סרטון' : 'הוספת סרטון'} size="lg">
      <div className="flex flex-col gap-4">
        <Input label="כותרת" value={title} onChange={e => setTitle(e.target.value)} error={errors.title} />
        <Input label="קישור YouTube" value={url} onChange={e => setUrl(e.target.value)} error={errors.url} dir="ltr" className="ltr" placeholder="https://www.youtube.com/watch?v=..." />
        <Textarea label="תיאור (אופציונלי)" value={description} onChange={e => setDescription(e.target.value)} rows={2} />
        <Input label="משך בדקות (אופציונלי)" value={duration} onChange={e => setDuration(e.target.value)} type="number" min="0" dir="ltr" className="ltr w-32" />
        <div className="flex gap-3">
          <Button variant="primary" onClick={handleSave} className="flex-1">{initial ? 'שמור' : 'הוסף'}</Button>
          <Button variant="secondary" onClick={onClose}>ביטול</Button>
        </div>
      </div>
    </Modal>
  );
}
