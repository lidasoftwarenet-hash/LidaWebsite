import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useCurriculumStore } from '../../../store/curriculumStore';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Button } from '../../../components/ui/Button';
import { Pencil, Eye } from 'lucide-react';
import type { Lesson } from '../../../types/curriculum';

interface Props {
  lesson: Lesson;
  editMode: boolean;
}

export function LessonContentTab({ lesson, editMode }: Props) {
  const { updateLesson } = useCurriculumStore();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(lesson.content);
  const [preview, setPreview] = useState(false);

  function handleSave() {
    updateLesson(lesson.id, { content: draft });
    setEditing(false);
  }

  function handleCancel() {
    setDraft(lesson.content);
    setEditing(false);
  }

  if (editing) {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">עריכת תוכן</span>
          <div className="mr-auto flex items-center gap-2">
            <button
              onClick={() => setPreview(!preview)}
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
            >
              {preview ? <Pencil size={13} /> : <Eye size={13} />}
              {preview ? 'עריכה' : 'תצוגה מקדימה'}
            </button>
          </div>
        </div>
        {preview ? (
          <MarkdownContent content={draft} />
        ) : (
          <textarea
            value={draft}
            onChange={e => setDraft(e.target.value)}
            className="w-full min-h-96 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-mono ltr resize-y focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="הקלד Markdown כאן..."
            dir="ltr"
          />
        )}
        <div className="flex gap-2">
          <Button variant="primary" onClick={handleSave}>שמור</Button>
          <Button variant="secondary" onClick={handleCancel}>ביטול</Button>
        </div>
      </div>
    );
  }

  if (!lesson.content) {
    return (
      <EmptyState
        icon="FileText"
        title="אין תוכן לימודי"
        description="תוכן השיעור יתווסף בשלב מאוחר יותר."
        actionLabel={editMode ? 'הוסף תוכן' : undefined}
        onAction={editMode ? () => setEditing(true) : undefined}
      />
    );
  }

  return (
    <div>
      {editMode && (
        <div className="flex justify-end mb-3">
          <Button size="sm" variant="ghost" onClick={() => { setDraft(lesson.content); setEditing(true); }}>
            <Pencil size={14} />
            ערוך תוכן
          </Button>
        </div>
      )}
      <MarkdownContent content={lesson.content} />
    </div>
  );
}

function MarkdownContent({ content }: { content: string }) {
  return (
    <div className="prose-rtl max-w-none">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-6 mb-3">{children}</h1>,
          h2: ({ children }) => <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mt-5 mb-2">{children}</h2>,
          h3: ({ children }) => <h3 className="text-base font-semibold text-slate-700 dark:text-slate-200 mt-4 mb-2">{children}</h3>,
          p: ({ children }) => <p className="text-slate-700 dark:text-slate-300 leading-relaxed mb-3">{children}</p>,
          ul: ({ children }) => <ul className="list-disc list-inside space-y-1 mb-3 text-slate-700 dark:text-slate-300">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal list-inside space-y-1 mb-3 text-slate-700 dark:text-slate-300">{children}</ol>,
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          code: ({ className, children }) => {
            const isBlock = className?.includes('language-');
            if (isBlock) {
              return (
                <pre className="ltr bg-slate-900 dark:bg-slate-950 text-slate-100 rounded-xl p-4 overflow-x-auto text-sm mb-4">
                  <code className="ltr">{children}</code>
                </pre>
              );
            }
            return <code className="ltr bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-1.5 py-0.5 rounded text-sm">{children}</code>;
          },
          blockquote: ({ children }) => (
            <blockquote className="border-r-4 border-blue-400 pr-4 my-3 text-slate-600 dark:text-slate-400 italic">{children}</blockquote>
          ),
          table: ({ children }) => (
            <div className="overflow-x-auto mb-4">
              <table className="w-full border-collapse text-sm">{children}</table>
            </div>
          ),
          th: ({ children }) => <th className="border border-slate-200 dark:border-slate-700 px-3 py-2 bg-slate-50 dark:bg-slate-800 font-medium text-slate-700 dark:text-slate-200 text-right">{children}</th>,
          td: ({ children }) => <td className="border border-slate-200 dark:border-slate-700 px-3 py-2 text-slate-600 dark:text-slate-300 text-right">{children}</td>,
          hr: () => <hr className="border-slate-200 dark:border-slate-700 my-5" />,
          a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">{children}</a>,
          strong: ({ children }) => <strong className="font-semibold text-slate-900 dark:text-white">{children}</strong>,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
