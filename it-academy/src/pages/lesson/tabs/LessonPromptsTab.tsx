import { useState } from 'react';
import { useCurriculumStore } from '../../../store/curriculumStore';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Button } from '../../../components/ui/Button';
import { Input, Textarea } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { Sparkles, Copy, Check, Pencil, Trash2, Plus } from 'lucide-react';
import type { Lesson, AIPrompt } from '../../../types/curriculum';

interface Props { lesson: Lesson; editMode: boolean; }

export function LessonPromptsTab({ lesson, editMode }: Props) {
  const { addPrompt, updatePrompt, deletePrompt } = useCurriculumStore();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AIPrompt | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  function handleCopy(prompt: AIPrompt) {
    navigator.clipboard.writeText(prompt.promptText).then(() => {
      setCopiedId(prompt.id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  }

  function handleSave(data: Omit<AIPrompt, 'id'>) {
    if (editing) updatePrompt(lesson.id, editing.id, data);
    else addPrompt(lesson.id, data);
    setFormOpen(false);
    setEditing(null);
  }

  if (lesson.prompts.length === 0) {
    return (
      <EmptyState
        icon="Sparkles"
        title="אין פרומפטים לAI"
        description="פרומפטים מוכנים לשימוש עם Claude ו-ChatGPT יתווספו כאן."
        actionLabel={editMode ? 'הוסף פרומפט' : undefined}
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
            הוסף פרומפט
          </Button>
        </div>
      )}
      {lesson.prompts.map(prompt => (
        <div key={prompt.id} className="border border-slate-200 dark:border-slate-700 rounded-xl p-4">
          <div className="flex items-start gap-3 mb-3">
            <div className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-900/20 flex items-center justify-center flex-shrink-0">
              <Sparkles size={15} className="text-purple-600 dark:text-purple-400" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-slate-800 dark:text-white mb-0.5">{prompt.title}</h3>
              {prompt.description && <p className="text-sm text-slate-500 dark:text-slate-400">{prompt.description}</p>}
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <Button
                size="sm"
                variant={copiedId === prompt.id ? 'primary' : 'secondary'}
                onClick={() => handleCopy(prompt)}
                className="gap-1.5"
              >
                {copiedId === prompt.id ? <><Check size={13} />הועתק</> : <><Copy size={13} />העתק</>}
              </Button>
              {editMode && (
                <>
                  <Button size="sm" variant="ghost" onClick={() => { setEditing(prompt); setFormOpen(true); }}><Pencil size={13} /></Button>
                  <Button size="sm" variant="ghost" className="text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                    onClick={() => { if (confirm(`למחוק "${prompt.title}"?`)) deletePrompt(lesson.id, prompt.id); }}>
                    <Trash2 size={13} />
                  </Button>
                </>
              )}
            </div>
          </div>
          <pre className="ltr bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-lg p-3 text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap font-mono overflow-x-auto">
            {prompt.promptText}
          </pre>
        </div>
      ))}
      {formOpen && (
        <PromptFormModal
          initial={editing ?? undefined}
          onSave={handleSave}
          onClose={() => { setFormOpen(false); setEditing(null); }}
        />
      )}
    </div>
  );
}

function PromptFormModal({ initial, onSave, onClose }: {
  initial?: AIPrompt;
  onSave: (data: Omit<AIPrompt, 'id'>) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [promptText, setPromptText] = useState(initial?.promptText ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  function handleSave() {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = 'שדה חובה';
    if (!promptText.trim()) e.promptText = 'שדה חובה';
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    onSave({ title: title.trim(), description: description.trim(), promptText: promptText.trim() });
  }

  return (
    <Modal open onClose={onClose} title={initial ? 'עריכת פרומפט' : 'הוספת פרומפט'} size="xl">
      <div className="flex flex-col gap-4">
        <Input label="כותרת" value={title} onChange={e => setTitle(e.target.value)} error={errors.title} />
        <Textarea label="תיאור (אופציונלי)" value={description} onChange={e => setDescription(e.target.value)} rows={2} />
        <Textarea
          label="תוכן הפרומפט"
          value={promptText}
          onChange={e => setPromptText(e.target.value)}
          rows={8}
          error={errors.promptText}
          dir="ltr"
          className="ltr font-mono text-sm"
          placeholder="Act as an IT expert..."
        />
        <div className="flex gap-3">
          <Button variant="primary" onClick={handleSave} className="flex-1">{initial ? 'שמור' : 'הוסף'}</Button>
          <Button variant="secondary" onClick={onClose}>ביטול</Button>
        </div>
      </div>
    </Modal>
  );
}
