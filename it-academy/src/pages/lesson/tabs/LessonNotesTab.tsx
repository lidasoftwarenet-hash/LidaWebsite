import { useState, useEffect, useRef } from 'react';
import { useLearningStore } from '../../../store/learningStore';
import { StickyNote } from 'lucide-react';

interface Props {
  lessonId: string;
}

export function LessonNotesTab({ lessonId }: Props) {
  const { lessonNotes, setLessonNote } = useLearningStore();
  const [note, setNote] = useState(lessonNotes[lessonId] ?? '');
  const [saved, setSaved] = useState(true);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setNote(lessonNotes[lessonId] ?? '');
    setSaved(true);
  }, [lessonId]);

  function handleChange(value: string) {
    setNote(value);
    setSaved(false);
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      setLessonNote(lessonId, value);
      setSaved(true);
    }, 800);
  }

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, []);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <StickyNote size={15} className="text-slate-400" />
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">הערות אישיות</span>
        </div>
        <span className={`text-xs transition-colors ${saved ? 'text-emerald-500' : 'text-slate-400'}`}>
          {saved ? 'נשמר' : 'שומר...'}
        </span>
      </div>
      <textarea
        value={note}
        onChange={e => handleChange(e.target.value)}
        className="w-full min-h-72 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-amber-50 dark:bg-amber-900/5 text-slate-800 dark:text-slate-200 text-sm resize-y focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent placeholder:text-slate-400 dark:placeholder:text-slate-500 leading-relaxed"
        placeholder="כתוב כאן את ההערות האישיות שלך עבור שיעור זה. הן נשמרות אוטומטית..."
      />
      <p className="text-xs text-slate-400 dark:text-slate-500">
        ההערות נשמרות אוטומטית ונשארות בין גלישות.
      </p>
    </div>
  );
}
