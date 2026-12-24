import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { Icon, CHAPTER_ICON_OPTIONS } from '../../lib/icons';
import { useCurriculumStore } from '../../store/curriculumStore';
import type { Chapter } from '../../types/curriculum';

interface ChapterFormModalProps {
  chapter?: Chapter;
  onClose: () => void;
}

export function ChapterFormModal({ chapter, onClose }: ChapterFormModalProps) {
  const { addChapter, updateChapter } = useCurriculumStore();
  const [titleHe, setTitleHe] = useState(chapter?.titleHe ?? '');
  const [titleEn, setTitleEn] = useState(chapter?.titleEn ?? '');
  const [icon, setIcon] = useState(chapter?.icon ?? 'BookOpen');
  const [errors, setErrors] = useState<Record<string, string>>({});

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!titleHe.trim()) e.titleHe = 'שם הפרק בעברית הוא שדה חובה';
    if (!titleEn.trim()) e.titleEn = 'שם הפרק באנגלית הוא שדה חובה';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleSubmit() {
    if (!validate()) return;
    if (chapter) {
      updateChapter(chapter.id, { titleHe: titleHe.trim(), titleEn: titleEn.trim(), icon });
    } else {
      addChapter(titleHe.trim(), titleEn.trim(), icon);
    }
    onClose();
  }

  return (
    <Modal open onClose={onClose} title={chapter ? 'עריכת פרק' : 'הוספת פרק חדש'}>
      <div className="flex flex-col gap-4">
        <Input
          label="שם הפרק בעברית"
          value={titleHe}
          onChange={e => setTitleHe(e.target.value)}
          placeholder="לדוגמה: חומרה מודרנית"
          error={errors.titleHe}
          dir="rtl"
        />
        <Input
          label="שם הפרק באנגלית"
          value={titleEn}
          onChange={e => setTitleEn(e.target.value)}
          placeholder="e.g. Modern Hardware"
          error={errors.titleEn}
          dir="ltr"
          className="ltr"
        />
        <div>
          <label className="text-sm font-medium text-stone-700 dark:text-stone-300 block mb-2">אייקון</label>
          <div className="grid grid-cols-5 sm:grid-cols-7 gap-2">
            {CHAPTER_ICON_OPTIONS.map(name => (
              <button
                key={name}
                type="button"
                onClick={() => setIcon(name)}
                className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-150 active:scale-95 ${
                  icon === name
                    ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 ring-2 ring-blue-500'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-500 dark:text-stone-400 hover:bg-stone-200 dark:hover:bg-stone-700'
                }`}
              >
                <Icon name={name} size={18} />
              </button>
            ))}
          </div>
        </div>
        <div className="flex gap-3 pt-2">
          <Button variant="primary" onClick={handleSubmit} className="flex-1">
            {chapter ? 'שמור שינויים' : 'הוסף פרק'}
          </Button>
          <Button variant="secondary" onClick={onClose}>ביטול</Button>
        </div>
      </div>
    </Modal>
  );
}
