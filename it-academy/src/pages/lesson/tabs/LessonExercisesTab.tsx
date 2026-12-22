import { useState } from 'react';
import { useCurriculumStore } from '../../../store/curriculumStore';
import { useLearningStore } from '../../../store/learningStore';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Button } from '../../../components/ui/Button';
import { Input, Textarea } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { CheckSquare, Square, Pencil, Trash2, Plus } from 'lucide-react';
import type { Lesson, Exercise } from '../../../types/curriculum';

interface Props { lesson: Lesson; editMode: boolean; }

export function LessonExercisesTab({ lesson, editMode }: Props) {
  const { addExercise, updateExercise, deleteExercise } = useCurriculumStore();
  const { exerciseCompletions, toggleExerciseCompletion } = useLearningStore();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Exercise | null>(null);

  function handleSave(data: Omit<Exercise, 'id'>) {
    if (editing) updateExercise(lesson.id, editing.id, data);
    else addExercise(lesson.id, data);
    setFormOpen(false);
    setEditing(null);
  }

  const completed = lesson.exercises.filter(e => exerciseCompletions[e.id]).length;

  if (lesson.exercises.length === 0) {
    return (
      <EmptyState
        icon="Dumbbell"
        title="אין תרגילים"
        description="תרגילים מעשיים עם הוראות ותוצאות צפויות יתווספו כאן."
        actionLabel={editMode ? 'הוסף תרגיל' : undefined}
        onAction={editMode ? () => setFormOpen(true) : undefined}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-500 dark:text-slate-400">
          הושלמו {completed} מתוך {lesson.exercises.length} תרגילים
        </span>
        {editMode && (
          <Button size="sm" variant="primary" onClick={() => { setEditing(null); setFormOpen(true); }}>
            <Plus size={14} />
            הוסף תרגיל
          </Button>
        )}
      </div>

      {lesson.exercises.map(exercise => {
        const done = exerciseCompletions[exercise.id] ?? false;
        return (
          <div
            key={exercise.id}
            className={`border rounded-xl p-4 transition-colors ${done
              ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/10'
              : 'border-slate-200 dark:border-slate-700'
            }`}
          >
            <div className="flex items-start gap-3">
              <button
                onClick={() => toggleExerciseCompletion(exercise.id)}
                className="mt-0.5 flex-shrink-0 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
              >
                {done ? <CheckSquare size={20} className="text-emerald-600 dark:text-emerald-400" /> : <Square size={20} />}
              </button>
              <div className="flex-1 min-w-0">
                <h3 className={`font-semibold mb-2 ${done ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-800 dark:text-white'}`}>
                  {exercise.title}
                </h3>
                {exercise.instructions && (
                  <div className="mb-3">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">הוראות</p>
                    <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{exercise.instructions}</p>
                  </div>
                )}
                {exercise.requirements && (
                  <div className="mb-3">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">דרישות</p>
                    <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{exercise.requirements}</p>
                  </div>
                )}
                {exercise.expectedResults && (
                  <div className="border-t border-slate-100 dark:border-slate-800 pt-3 mt-2">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">תוצאות צפויות</p>
                    <p className="text-sm text-slate-600 dark:text-slate-400 whitespace-pre-wrap">{exercise.expectedResults}</p>
                  </div>
                )}
              </div>
              {editMode && (
                <div className="flex gap-1 flex-shrink-0">
                  <Button size="sm" variant="ghost" onClick={() => { setEditing(exercise); setFormOpen(true); }}><Pencil size={13} /></Button>
                  <Button size="sm" variant="ghost" className="text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                    onClick={() => { if (confirm(`למחוק "${exercise.title}"?`)) deleteExercise(lesson.id, exercise.id); }}>
                    <Trash2 size={13} />
                  </Button>
                </div>
              )}
            </div>
          </div>
        );
      })}

      {formOpen && (
        <ExerciseFormModal
          initial={editing ?? undefined}
          onSave={handleSave}
          onClose={() => { setFormOpen(false); setEditing(null); }}
        />
      )}
    </div>
  );
}

function ExerciseFormModal({ initial, onSave, onClose }: {
  initial?: Exercise;
  onSave: (data: Omit<Exercise, 'id'>) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [instructions, setInstructions] = useState(initial?.instructions ?? '');
  const [requirements, setRequirements] = useState(initial?.requirements ?? '');
  const [expectedResults, setExpectedResults] = useState(initial?.expectedResults ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  function handleSave() {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = 'שדה חובה';
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    onSave({ title: title.trim(), instructions: instructions.trim(), requirements: requirements.trim(), expectedResults: expectedResults.trim() });
  }

  return (
    <Modal open onClose={onClose} title={initial ? 'עריכת תרגיל' : 'הוספת תרגיל'} size="xl">
      <div className="flex flex-col gap-4">
        <Input label="כותרת התרגיל" value={title} onChange={e => setTitle(e.target.value)} error={errors.title} />
        <Textarea label="הוראות" value={instructions} onChange={e => setInstructions(e.target.value)} rows={3} />
        <Textarea label="דרישות" value={requirements} onChange={e => setRequirements(e.target.value)} rows={3} />
        <Textarea label="תוצאות צפויות" value={expectedResults} onChange={e => setExpectedResults(e.target.value)} rows={3} />
        <div className="flex gap-3">
          <Button variant="primary" onClick={handleSave} className="flex-1">{initial ? 'שמור' : 'הוסף'}</Button>
          <Button variant="secondary" onClick={onClose}>ביטול</Button>
        </div>
      </div>
    </Modal>
  );
}
