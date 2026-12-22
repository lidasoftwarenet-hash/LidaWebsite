import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, BookOpen, Sparkles, ExternalLink } from 'lucide-react';
import { useUIStore } from '../../store/uiStore';
import { useCurriculumStore } from '../../store/curriculumStore';

interface SearchResult {
  type: 'lesson' | 'prompt' | 'resource';
  title: string;
  subtitle: string;
  chapterId: string;
  lessonId: string;
}

export function SearchOverlay() {
  const { searchOpen, setSearchOpen } = useUIStore();
  const { curriculum } = useCurriculumStore();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (searchOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [searchOpen]);

  function search(q: string): SearchResult[] {
    if (!q.trim()) return [];
    const lower = q.toLowerCase();
    const results: SearchResult[] = [];

    for (const chapter of curriculum.chapters) {
      for (const sub of chapter.subchapters) {
        for (const lesson of sub.lessons) {
          if (
            lesson.title.toLowerCase().includes(lower) ||
            lesson.description.toLowerCase().includes(lower) ||
            lesson.content.toLowerCase().includes(lower)
          ) {
            results.push({
              type: 'lesson',
              title: lesson.title,
              subtitle: `${chapter.titleHe} › ${sub.title}`,
              chapterId: chapter.id,
              lessonId: lesson.id,
            });
          }
          for (const prompt of lesson.prompts) {
            if (prompt.title.toLowerCase().includes(lower) || prompt.promptText.toLowerCase().includes(lower)) {
              results.push({
                type: 'prompt',
                title: prompt.title,
                subtitle: lesson.title,
                chapterId: chapter.id,
                lessonId: lesson.id,
              });
            }
          }
          for (const resource of lesson.resources) {
            if (resource.title.toLowerCase().includes(lower) || resource.description.toLowerCase().includes(lower)) {
              results.push({
                type: 'resource',
                title: resource.title,
                subtitle: lesson.title,
                chapterId: chapter.id,
                lessonId: lesson.id,
              });
            }
          }
        }
      }
    }
    return results.slice(0, 20);
  }

  const results = search(query);

  function handleSelect(result: SearchResult) {
    navigate(`/chapter/${result.chapterId}/lesson/${result.lessonId}`);
    setSearchOpen(false);
  }

  if (!searchOpen) return null;

  const TypeIcon = { lesson: BookOpen, prompt: Sparkles, resource: ExternalLink };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4" dir="rtl">
      <div className="absolute inset-0 bg-stone-950/60 backdrop-blur-sm" onClick={() => setSearchOpen(false)} />
      <div className="relative w-full max-w-xl bg-white dark:bg-stone-900 rounded-2xl shadow-2xl shadow-stone-950/30 border border-stone-200 dark:border-stone-800 overflow-hidden animate-fade-up">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-stone-100 dark:border-stone-800">
          <Search size={16} className="text-stone-400 flex-shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="חיפוש בפרקים, שיעורים, משאבים..."
            className="flex-1 bg-transparent text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none text-sm"
          />
          <button
            onClick={() => setSearchOpen(false)}
            className="p-1 rounded-md text-stone-400 hover:text-stone-600 dark:hover:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          >
            <X size={15} />
          </button>
        </div>

        {query && (
          <div className="max-h-96 overflow-y-auto">
            {results.length === 0 ? (
              <div className="py-10 text-center text-sm text-stone-400">
                לא נמצאו תוצאות עבור "{query}"
              </div>
            ) : (
              <ul className="p-2">
                {results.map((result, i) => {
                  const Icon = TypeIcon[result.type];
                  return (
                    <li key={i}>
                      <button
                        onClick={() => handleSelect(result)}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-right hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors"
                      >
                        <div className="w-8 h-8 rounded-lg bg-stone-100 dark:bg-stone-800 flex items-center justify-center flex-shrink-0">
                          <Icon size={14} className="text-stone-500 dark:text-stone-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-stone-800 dark:text-stone-100 truncate">{result.title}</div>
                          <div className="text-xs text-stone-500 dark:text-stone-400 truncate">{result.subtitle}</div>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {!query && (
          <div className="py-8 text-center text-sm text-stone-400">
            התחל להקליד לחיפוש
          </div>
        )}
      </div>
    </div>
  );
}
