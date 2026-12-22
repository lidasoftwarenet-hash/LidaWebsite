import { useRef, useState } from 'react';
import { useCurriculumStore } from '../../store/curriculumStore';
import { useLearningStore } from '../../store/learningStore';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Input';
import type { Curriculum, LearningState } from '../../types/curriculum';
import { Download, Upload, AlertCircle, CheckCircle, FileText, ChevronLeft, Home } from 'lucide-react';
import { Link } from 'react-router-dom';

type ImportMode = 'full' | 'merge-chapters' | 'single-chapter';

function parseCurriculumJson(json: string): { curriculum: Curriculum; learningState?: LearningState } {
  const parsed = JSON.parse(json);
  if (parsed.curriculum) {
    return { curriculum: parsed.curriculum, learningState: parsed.learningState };
  }
  if (parsed.chapters && typeof parsed.version === 'number') {
    return { curriculum: parsed as Curriculum };
  }
  throw new Error('פורמט JSON לא תקין');
}

export function ImportExportPage() {
  const { curriculum, importCurriculum, importChapter } = useCurriculumStore();
  const learningStore = useLearningStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [importMode, setImportMode] = useState<ImportMode>('merge-chapters');
  const [preview, setPreview] = useState<{ curriculum: Curriculum; learningState?: LearningState } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [selectedChapterId, setSelectedChapterId] = useState<string>('');

  function exportAll() {
    const data = {
      curriculum,
      learningState: {
        lessonStatuses: learningStore.lessonStatuses,
        lessonNotes: learningStore.lessonNotes,
        exerciseCompletions: learningStore.exerciseCompletions,
        bookmarks: learningStore.bookmarks,
        recentlyOpened: learningStore.recentlyOpened,
      },
      exportedAt: new Date().toISOString(),
    };
    downloadJson(data, `mit-academy-backup-${dateStamp()}.json`);
  }

  function exportCurriculumOnly() {
    downloadJson(curriculum, `mit-academy-curriculum-${dateStamp()}.json`);
  }

  function downloadJson(data: unknown, filename: string) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setPreview(null);
    setSuccess(null);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const result = parseCurriculumJson(evt.target?.result as string);
        setPreview(result);
        if (result.curriculum.chapters.length > 0) {
          setSelectedChapterId(result.curriculum.chapters[0].id);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'שגיאה בקריאת הקובץ');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function handleImport() {
    if (!preview) return;
    try {
      if (importMode === 'full') {
        importCurriculum(preview.curriculum, 'full');
        if (preview.learningState) learningStore.restoreState(preview.learningState);
        setSuccess(`יובאו ${preview.curriculum.chapters.length} פרקים. הגיבוי שוחזר במלואו.`);
      } else if (importMode === 'merge-chapters') {
        importCurriculum(preview.curriculum, 'merge-chapters');
        setSuccess(`מוזגו ${preview.curriculum.chapters.length} פרקים. ההתקדמות האישית נשמרה.`);
      } else if (importMode === 'single-chapter') {
        const chapter = preview.curriculum.chapters.find(c => c.id === selectedChapterId);
        if (!chapter) { setError('פרק לא נמצא'); return; }
        importChapter(chapter);
        setSuccess(`הפרק "${chapter.titleHe}" יובא בהצלחה.`);
      }
      setPreview(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה בייבוא');
    }
  }

  const importModeOptions = [
    { value: 'merge-chapters', label: 'מיזוג פרקים — עדכן קיימים, הוסף חדשים (מומלץ)' },
    { value: 'single-chapter', label: 'ייבוא פרק בודד' },
    { value: 'full', label: 'שחזור מלא — החלף הכל כולל התקדמות' },
  ];

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 sm:px-6">
      <nav className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 mb-6">
        <Link to="/" className="flex items-center gap-1 hover:text-blue-600 transition-colors">
          <Home size={13} />
          לוח בקרה
        </Link>
        <ChevronLeft size={13} className="text-slate-300 dark:text-slate-600" />
        <span className="text-slate-800 dark:text-slate-200 font-medium">ייצוא / ייבוא</span>
      </nav>

      <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">ייצוא / ייבוא</h1>
      <p className="text-slate-500 dark:text-slate-400 text-sm mb-8">
        גבה את תוכן הלימודים ואת ההתקדמות שלך, או ייבא תוכן חדש.
      </p>

      {/* Export */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 mb-5">
        <div className="flex items-center gap-2 mb-4">
          <Download size={16} className="text-blue-500" />
          <h2 className="font-semibold text-slate-800 dark:text-white">ייצוא</h2>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <Button variant="primary" onClick={exportAll} className="flex-1 justify-center">
            <Download size={15} />
            גיבוי מלא (תוכן + התקדמות)
          </Button>
          <Button variant="secondary" onClick={exportCurriculumOnly} className="flex-1 justify-center">
            <FileText size={15} />
            תוכנית לימודים בלבד
          </Button>
        </div>
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-3">
          גיבוי מלא כולל את כל הפרקים, השיעורים, ההתקדמות, הסימניות וההערות האישיות.
        </p>
      </section>

      {/* Import */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <Upload size={16} className="text-emerald-500" />
          <h2 className="font-semibold text-slate-800 dark:text-white">ייבוא</h2>
        </div>

        <div className="flex flex-col gap-4">
          <Select
            label="אופן הייבוא"
            value={importMode}
            onChange={e => setImportMode(e.target.value as ImportMode)}
            options={importModeOptions}
          />

          <div>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block mb-2">קובץ JSON</label>
            <button
              onClick={() => fileRef.current?.click()}
              className="w-full border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-6 text-center hover:border-blue-400 dark:hover:border-blue-600 transition-colors"
            >
              <Upload size={20} className="text-slate-400 mx-auto mb-2" />
              <p className="text-sm text-slate-500 dark:text-slate-400">לחץ לבחירת קובץ</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">JSON בלבד</p>
            </button>
            <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleFileChange} />
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-700 dark:text-red-400">
              <AlertCircle size={16} className="flex-shrink-0" />
              {error}
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2 p-3 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg text-sm text-emerald-700 dark:text-emerald-400">
              <CheckCircle size={16} className="flex-shrink-0" />
              {success}
            </div>
          )}

          {preview && (
            <div className="border border-slate-200 dark:border-slate-700 rounded-xl p-4">
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">תצוגה מקדימה</h3>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500 dark:text-slate-400">פרקים</span>
                  <span className="font-medium text-slate-800 dark:text-white">{preview.curriculum.chapters.length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500 dark:text-slate-400">שיעורים</span>
                  <span className="font-medium text-slate-800 dark:text-white">
                    {preview.curriculum.chapters.reduce((sum, c) => sum + c.subchapters.reduce((s2, sub) => s2 + sub.lessons.length, 0), 0)}
                  </span>
                </div>
                {preview.learningState && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400">כולל מצב התקדמות</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">כן</span>
                  </div>
                )}
              </div>

              {importMode === 'single-chapter' && preview.curriculum.chapters.length > 0 && (
                <div className="mt-3">
                  <Select
                    label="בחר פרק לייבוא"
                    value={selectedChapterId}
                    onChange={e => setSelectedChapterId(e.target.value)}
                    options={preview.curriculum.chapters.map(c => ({ value: c.id, label: `${c.titleHe} — ${c.titleEn}` }))}
                  />
                </div>
              )}

              {importMode === 'full' && (
                <div className="mt-3 p-2.5 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg text-xs text-amber-700 dark:text-amber-400">
                  שחזור מלא ידרוס את כל התוכן וההתקדמות הקיימים.
                </div>
              )}

              <Button variant="primary" className="w-full justify-center mt-4" onClick={handleImport}>
                <Upload size={15} />
                ייבא עכשיו
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* Schema reference */}
      <section className="mt-5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <FileText size={15} className="text-slate-400" />
          <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">מבנה JSON</h2>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
          בעת הפקת תוכן חיצוני, השתמש במבנה הבא. מזהי הפרקים חייבים להיות יציבים (slugs).
        </p>
        <pre className="ltr bg-slate-900 dark:bg-slate-950 text-slate-200 text-xs rounded-xl p-4 overflow-x-auto">
{`{
  "version": 1,
  "chapters": [
    {
      "id": "modern-hardware",
      "order": 1,
      "titleHe": "חומרה מודרנית",
      "titleEn": "Modern Hardware",
      "icon": "Cpu",
      "subchapters": [
        {
          "id": "sub-id",
          "chapterId": "modern-hardware",
          "order": 1,
          "title": "שם תת-פרק",
          "lessons": [
            {
              "id": "lesson-id",
              "subchapterId": "sub-id",
              "order": 1,
              "title": "כותרת שיעור",
              "description": "",
              "content": "# Markdown content",
              "videos": [],
              "resources": [],
              "prompts": [],
              "exercises": [],
              "assessments": []
            }
          ]
        }
      ]
    }
  ]
}`}
        </pre>
      </section>
    </div>
  );
}

function dateStamp(): string {
  return new Date().toISOString().slice(0, 10);
}
