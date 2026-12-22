import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { useCurriculumStore } from '../../store/curriculumStore';
import type { Subchapter } from '../../types/curriculum';

interface SubchapterFormModalProps {
  chapterId: string;
  subchapter?: Subchapter;
  onClose: () => void;
}

export function SubchapterFormModal({ chapterId, subchapter, onClose }: SubchapterFormModalProps) {
  const { addSubchapter, updateSubchapter } = useCurriculumStore();
  const [title, setTitle] = useState(subchapter?.title ?? '');
  const [error, setError] = useState('');

  function handleSubmit() {
    if (!title.trim()) { setError('שם תת-הפרק הוא שדה חובה'); return; }
    if (subchapter) {
      updateSubchapter(subchapter.id, title.trim());
    } else {
      addSubchapter(chapterId, title.trim());
    }
    onClose();
  }

  return (
    <Modal open onClose={onClose} title={subchapter ? 'עריכת תת-פרק' : 'הוספת תת-פרק'}>
      <div className="flex flex-col gap-4">
        <Input
          label="שם תת-הפרק"
          value={title}
          onChange={e => setTitle(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') handleSubmit(); }}
          placeholder="לדוגמה: מבוא לרכיבים"
          error={error}
          autoFocus
        />
        <div className="flex gap-3">
          <Button variant="primary" onClick={handleSubmit} className="flex-1">
            {subchapter ? 'שמור' : 'הוסף'}
          </Button>
          <Button variant="secondary" onClick={onClose}>ביטול</Button>
        </div>
      </div>
    </Modal>
  );
}
