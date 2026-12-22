import { useState } from 'react';
import { useCurriculumStore } from '../../../store/curriculumStore';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Button } from '../../../components/ui/Button';
import { Input, Textarea, Select } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { Badge } from '../../../components/ui/Badge';
import { ExternalLink, Pencil, Trash2, Plus } from 'lucide-react';
import type { Lesson, ExternalResource } from '../../../types/curriculum';

const RESOURCE_TYPE_OPTIONS = [
  { value: 'documentation', label: 'תיעוד רשמי' },
  { value: 'article', label: 'מאמר' },
  { value: 'course', label: 'קורס' },
  { value: 'download', label: 'הורדה' },
  { value: 'other', label: 'אחר' },
];

const TYPE_VARIANTS: Record<string, 'blue' | 'green' | 'purple' | 'amber' | 'default'> = {
  documentation: 'blue',
  article: 'green',
  course: 'purple',
  download: 'amber',
  other: 'default',
};

const TYPE_LABELS: Record<string, string> = {
  documentation: 'תיעוד',
  article: 'מאמר',
  course: 'קורס',
  download: 'הורדה',
  other: 'אחר',
};

interface Props { lesson: Lesson; editMode: boolean; }

export function LessonResourcesTab({ lesson, editMode }: Props) {
  const { addResource, updateResource, deleteResource } = useCurriculumStore();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ExternalResource | null>(null);

  function handleSave(data: Omit<ExternalResource, 'id'>) {
    if (editing) updateResource(lesson.id, editing.id, data);
    else addResource(lesson.id, data);
    setFormOpen(false);
    setEditing(null);
  }

  if (lesson.resources.length === 0) {
    return (
      <EmptyState
        icon="ExternalLink"
        title="אין משאבים"
        description="קישורים למסמכים, מאמרים, קורסים ועוד יתווספו כאן."
        actionLabel={editMode ? 'הוסף משאב' : undefined}
        onAction={editMode ? () => setFormOpen(true) : undefined}
      />
    );
  }

  return (
    <div className="space-y-3">
      {editMode && (
        <div className="flex justify-end">
          <Button size="sm" variant="primary" onClick={() => { setEditing(null); setFormOpen(true); }}>
            <Plus size={14} />
            הוסף משאב
          </Button>
        </div>
      )}
      {lesson.resources.map(resource => (
        <div key={resource.id} className="flex items-start gap-3 p-4 border border-stone-200 dark:border-stone-700 rounded-xl hover:border-stone-300 dark:hover:border-stone-600 transition-colors">
          <div className="w-9 h-9 rounded-lg bg-stone-100 dark:bg-stone-800 flex items-center justify-center flex-shrink-0">
            <ExternalLink size={16} className="text-stone-500 dark:text-stone-400" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <a href={resource.url} target="_blank" rel="noopener noreferrer" className="font-medium text-stone-800 dark:text-stone-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors truncate">
                {resource.title}
              </a>
              <Badge variant={TYPE_VARIANTS[resource.type] ?? 'default'}>{TYPE_LABELS[resource.type]}</Badge>
            </div>
            {resource.description && <p className="text-sm text-stone-500 dark:text-stone-400 mb-1">{resource.description}</p>}
            <a href={resource.url} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 ltr w-fit">
              {resource.url.length > 60 ? resource.url.slice(0, 60) + '...' : resource.url}
              <ExternalLink size={10} />
            </a>
          </div>
          {editMode && (
            <div className="flex gap-1 flex-shrink-0">
              <Button size="sm" variant="ghost" onClick={() => { setEditing(resource); setFormOpen(true); }}><Pencil size={13} /></Button>
              <Button size="sm" variant="ghost" className="text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                onClick={() => { if (confirm(`למחוק "${resource.title}"?`)) deleteResource(lesson.id, resource.id); }}>
                <Trash2 size={13} />
              </Button>
            </div>
          )}
        </div>
      ))}
      {formOpen && (
        <ResourceFormModal
          initial={editing ?? undefined}
          onSave={handleSave}
          onClose={() => { setFormOpen(false); setEditing(null); }}
        />
      )}
    </div>
  );
}

function ResourceFormModal({ initial, onSave, onClose }: {
  initial?: ExternalResource;
  onSave: (data: Omit<ExternalResource, 'id'>) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [url, setUrl] = useState(initial?.url ?? '');
  const [type, setType] = useState<ExternalResource['type']>(initial?.type ?? 'documentation');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  function handleSave() {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = 'שדה חובה';
    if (!url.trim()) e.url = 'שדה חובה';
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    onSave({ title: title.trim(), url: url.trim(), type, description: description.trim() });
  }

  return (
    <Modal open onClose={onClose} title={initial ? 'עריכת משאב' : 'הוספת משאב'} size="lg">
      <div className="flex flex-col gap-4">
        <Input label="כותרת" value={title} onChange={e => setTitle(e.target.value)} error={errors.title} />
        <Input label="כתובת URL" value={url} onChange={e => setUrl(e.target.value)} error={errors.url} dir="ltr" className="ltr" placeholder="https://..." />
        <Select label="סוג" value={type} onChange={e => setType(e.target.value as ExternalResource['type'])} options={RESOURCE_TYPE_OPTIONS} />
        <Textarea label="תיאור (אופציונלי)" value={description} onChange={e => setDescription(e.target.value)} rows={2} />
        <div className="flex gap-3">
          <Button variant="primary" onClick={handleSave} className="flex-1">{initial ? 'שמור' : 'הוסף'}</Button>
          <Button variant="secondary" onClick={onClose}>ביטול</Button>
        </div>
      </div>
    </Modal>
  );
}
