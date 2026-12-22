import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from '../ui/Modal';
import { Input, Textarea } from '../ui/Input';
import { Button } from '../ui/Button';
import { useCurriculumStore } from '../../store/curriculumStore';
import type { Lesson } from '../../types/curriculum';

interface LessonFormModalProps {
  subchapterId: string;
  chapterId: string;
  lesson?: Lesson;
  onClose: () => void;
}

export function LessonFormModal({ subchapterId, chapterId, lesson, onClose }: LessonFormModalProps) {
  const { addLesson, updateLesson } = useCurriculumStore();
  const navigate = useNavigate();
  const [title, setTitle] = useState(lesson?.title ?? '');
  const [description, setDescription] = useState(lesson?.description ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = 'כותרת השיעור היא שדה חובה';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleSubmit(openLesson = false) {
    if (!validate()) return;
    if (lesson) {
      updateLesson(lesson.id, { title: title.trim(), description: description.trim() });
      onClose();
    } else {
      const newId = addLesson(subchapterId, title.trim(), description.trim());
      onClose();
      if (openLesson) navigate(`/chapter/${chapterId}/lesson/${newId}`);
    }
  }

  return (
    <Modal open onClose={onClose} title={lesson ? 'עריכת שיעור' : 'הוספת שיעור חדש'} size="lg">
      <div className="flex flex-col gap-4">
        <Input
          label="כותרת השיעור"
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="לדוגמה: מבוא ל-CPU"
          error={errors.title}
          autoFocus
        />
        <Textarea
          label="תיאור קצר (אופציונלי)"
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="תיאור קצר של השיעור..."
          rows={3}
        />
        <div className="flex gap-3 pt-2">
          <Button variant="primary" onClick={() => handleSubmit(false)} className="flex-1">
            {lesson ? 'שמור שינויים' : 'הוסף שיעור'}
          </Button>
          {!lesson && (
            <Button variant="secondary" onClick={() => handleSubmit(true)}>
              הוסף ופתח
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>ביטול</Button>
        </div>
      </div>
    </Modal>
  );
}
