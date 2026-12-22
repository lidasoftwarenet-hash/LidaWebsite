import { useState } from 'react';
import { useCurriculumStore } from '../../../store/curriculumStore';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Button } from '../../../components/ui/Button';
import { Input, Textarea, Select } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { Badge } from '../../../components/ui/Badge';
import { Eye, EyeOff, Pencil, Trash2, Plus } from 'lucide-react';
import type { Lesson, Assessment, AssessmentType } from '../../../types/curriculum';

const TYPE_OPTIONS = [
  { value: 'open', label: 'שאלה פתוחה' },
  { value: 'multiple-choice', label: 'רב-ברירה' },
  { value: 'scenario', label: 'תרחיש לפתרון' },
];

const TYPE_LABELS: Record<AssessmentType, string> = {
  'open': 'פתוחה',
  'multiple-choice': 'רב-ברירה',
  'scenario': 'תרחיש',
};

interface Props { lesson: Lesson; editMode: boolean; }

export function LessonAssessmentTab({ lesson, editMode }: Props) {
  const { addAssessment, updateAssessment, deleteAssessment } = useCurriculumStore();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Assessment | null>(null);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());

  function toggleReveal(id: string) {
    setRevealedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleSave(data: Omit<Assessment, 'id'>) {
    if (editing) updateAssessment(lesson.id, editing.id, data);
    else addAssessment(lesson.id, data);
    setFormOpen(false);
    setEditing(null);
  }

  if (lesson.assessments.length === 0) {
    return (
      <EmptyState
        icon="HelpCircle"
        title="אין שאלות הערכה"
        description="שאלות פתוחות, רב-ברירה ותרחישים לפתרון יתווספו כאן."
        actionLabel={editMode ? 'הוסף שאלה' : undefined}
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
            הוסף שאלה
          </Button>
        </div>
      )}
      {lesson.assessments.map((assessment, idx) => {
        const revealed = revealedIds.has(assessment.id);
        return (
          <div key={assessment.id} className="border border-slate-200 dark:border-slate-700 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0 text-xs font-semibold text-blue-700 dark:text-blue-300">
                {idx + 1}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant="blue">{TYPE_LABELS[assessment.type]}</Badge>
                </div>
                <p className="text-slate-800 dark:text-white font-medium mb-3 leading-relaxed">{assessment.question}</p>

                {assessment.type === 'multiple-choice' && assessment.choices && (
                  <ul className="space-y-2 mb-3">
                    {assessment.choices.map((choice, ci) => (
                      <li key={ci} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                        <span className="w-5 h-5 rounded-full border border-slate-300 dark:border-slate-600 flex items-center justify-center text-xs font-medium text-slate-500">
                          {String.fromCharCode(65 + ci)}
                        </span>
                        {choice}
                      </li>
                    ))}
                  </ul>
                )}

                {(assessment.answer || assessment.explanation) && (
                  <div>
                    <button
                      onClick={() => toggleReveal(assessment.id)}
                      className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors mb-2"
                    >
                      {revealed ? <EyeOff size={13} /> : <Eye size={13} />}
                      {revealed ? 'הסתר תשובה' : 'גלה תשובה'}
                    </button>
                    {revealed && (
                      <div className="bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-200 dark:border-emerald-800 rounded-lg p-3">
                        {assessment.answer && (
                          <div className="mb-1">
                            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">תשובה: </span>
                            <span className="text-sm text-emerald-700 dark:text-emerald-300">{assessment.answer}</span>
                          </div>
                        )}
                        {assessment.explanation && (
                          <div>
                            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">הסבר: </span>
                            <span className="text-sm text-emerald-700 dark:text-emerald-300">{assessment.explanation}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
              {editMode && (
                <div className="flex gap-1 flex-shrink-0">
                  <Button size="sm" variant="ghost" onClick={() => { setEditing(assessment); setFormOpen(true); }}><Pencil size={13} /></Button>
                  <Button size="sm" variant="ghost" className="text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                    onClick={() => { if (confirm('למחוק שאלה זו?')) deleteAssessment(lesson.id, assessment.id); }}>
                    <Trash2 size={13} />
                  </Button>
                </div>
              )}
            </div>
          </div>
        );
      })}
      {formOpen && (
        <AssessmentFormModal
          initial={editing ?? undefined}
          onSave={handleSave}
          onClose={() => { setFormOpen(false); setEditing(null); }}
        />
      )}
    </div>
  );
}

function AssessmentFormModal({ initial, onSave, onClose }: {
  initial?: Assessment;
  onSave: (data: Omit<Assessment, 'id'>) => void;
  onClose: () => void;
}) {
  const [type, setType] = useState<AssessmentType>(initial?.type ?? 'open');
  const [question, setQuestion] = useState(initial?.question ?? '');
  const [choicesText, setChoicesText] = useState(initial?.choices?.join('\n') ?? '');
  const [answer, setAnswer] = useState(initial?.answer ?? '');
  const [explanation, setExplanation] = useState(initial?.explanation ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  function handleSave() {
    const e: Record<string, string> = {};
    if (!question.trim()) e.question = 'שדה חובה';
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    const choices = type === 'multiple-choice'
      ? choicesText.split('\n').map(s => s.trim()).filter(Boolean)
      : undefined;
    onSave({ type, question: question.trim(), choices, answer: answer.trim() || undefined, explanation: explanation.trim() || undefined });
  }

  return (
    <Modal open onClose={onClose} title={initial ? 'עריכת שאלה' : 'הוספת שאלה'} size="xl">
      <div className="flex flex-col gap-4">
        <Select label="סוג שאלה" value={type} onChange={e => setType(e.target.value as AssessmentType)} options={TYPE_OPTIONS} />
        <Textarea label="השאלה" value={question} onChange={e => setQuestion(e.target.value)} rows={3} error={errors.question} />
        {type === 'multiple-choice' && (
          <Textarea
            label="אפשרויות (שורה לכל אפשרות)"
            value={choicesText}
            onChange={e => setChoicesText(e.target.value)}
            rows={4}
            placeholder="אפשרות א&#10;אפשרות ב&#10;אפשרות ג"
          />
        )}
        <Input label="תשובה (אופציונלי)" value={answer} onChange={e => setAnswer(e.target.value)} />
        <Textarea label="הסבר (אופציונלי)" value={explanation} onChange={e => setExplanation(e.target.value)} rows={2} />
        <div className="flex gap-3">
          <Button variant="primary" onClick={handleSave} className="flex-1">{initial ? 'שמור' : 'הוסף'}</Button>
          <Button variant="secondary" onClick={onClose}>ביטול</Button>
        </div>
      </div>
    </Modal>
  );
}
