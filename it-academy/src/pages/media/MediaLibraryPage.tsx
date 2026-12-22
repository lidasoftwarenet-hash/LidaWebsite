import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCurriculumStore } from '../../store/curriculumStore';
import { useMediaStore, getSavedPosition } from '../../store/mediaStore';
import { AudioPlayer } from '../../components/media/AudioPlayer';
import { EmptyState } from '../../components/ui/EmptyState';
import { Headphones, Clock, ArrowLeft, Mic } from 'lucide-react';
import type { AudioResource, Chapter } from '../../types/curriculum';
import type { RecentlyPlayedEntry } from '../../store/mediaStore';

interface AudioEntry {
  audio: AudioResource;
  lessonId: string;
  lessonTitle: string;
  chapterId: string;
  chapterTitleHe: string;
}

type RecentEntry = RecentlyPlayedEntry & { audioEntry: AudioEntry };

function collectAllAudio(chapters: Chapter[]): AudioEntry[] {
  const result: AudioEntry[] = [];
  for (const chapter of chapters) {
    for (const sub of chapter.subchapters) {
      for (const lesson of sub.lessons) {
        for (const audio of (lesson.audio ?? [])) {
          result.push({
            audio,
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            chapterId: chapter.id,
            chapterTitleHe: chapter.titleHe,
          });
        }
      }
    }
  }
  return result;
}

function formatPlayedAt(isoString: string): string {
  const diffMins = Math.floor((Date.now() - new Date(isoString).getTime()) / 60000);
  if (diffMins < 1) return 'עכשיו';
  if (diffMins < 60) return `לפני ${diffMins} דקות`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `לפני ${diffHours} שעות`;
  return `לפני ${Math.floor(diffHours / 24)} ימים`;
}

function formatTime(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function MediaLibraryPage() {
  const { curriculum } = useCurriculumStore();
  const { recentlyPlayed } = useMediaStore();
  const navigate = useNavigate();
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);

  const allAudio = collectAllAudio(curriculum.chapters);

  const chaptersWithAudio = curriculum.chapters.filter(ch =>
    ch.subchapters.some(sub => sub.lessons.some(l => (l.audio?.length ?? 0) > 0))
  );

  const filteredEntries = selectedChapterId
    ? allAudio.filter(e => e.chapterId === selectedChapterId)
    : allAudio;

  const groupedByChapter = chaptersWithAudio
    .filter(ch => !selectedChapterId || ch.id === selectedChapterId)
    .map(chapter => {
      const entries = filteredEntries.filter(e => e.chapterId === chapter.id);
      const lessonGroups = entries.reduce<{ lessonId: string; lessonTitle: string; audios: AudioEntry[] }[]>(
        (acc, entry) => {
          const existing = acc.find(g => g.lessonId === entry.lessonId);
          if (existing) {
            existing.audios.push(entry);
          } else {
            acc.push({ lessonId: entry.lessonId, lessonTitle: entry.lessonTitle, audios: [entry] });
          }
          return acc;
        },
        []
      );
      return { chapter, lessonGroups };
    })
    .filter(g => g.lessonGroups.length > 0);

  const recentEntries = recentlyPlayed.slice(0, 5).reduce<RecentEntry[]>((acc, rp) => {
    const found = allAudio.find(a => a.audio.id === rp.audioId);
    if (found) acc.push({ ...rp, audioEntry: found });
    return acc;
  }, []);

  const heroContent = (
    <div className="bg-gradient-to-r from-teal-900/40 to-slate-900/60 border-b border-white/[0.06]">
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-teal-500/20 border border-teal-500/20 flex items-center justify-center">
            <Headphones size={20} className="text-teal-400" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">ספריית מדיה</h1>
            <p className="text-sm text-slate-400">
              {allAudio.length > 0
                ? `${allAudio.length} קבצי שמע · ${chaptersWithAudio.length} פרקים`
                : 'פודקאסטים, הרצאות שמע וקבצי MP3'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  if (allAudio.length === 0) {
    return (
      <div className="page-enter">
        {heroContent}
        <div className="max-w-4xl mx-auto px-6 py-10">
          <EmptyState
            icon="Headphones"
            title="אין תוכן שמע"
            description="ניתן להוסיף שמע לשיעורים דרך עמוד השיעור במצב עריכה."
          />
        </div>
      </div>
    );
  }

  return (
    <div className="page-enter">
      {heroContent}

      <div className="max-w-4xl mx-auto px-6 py-6 space-y-8">

        {/* Recently Played */}
        {recentEntries.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-3">
              <Clock size={13} className="text-slate-500" />
              <h2 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">האזנה אחרונה</h2>
            </div>
            <div className="space-y-2">
              {recentEntries.map(entry => {
                const savedPos = getSavedPosition(entry.audioId);
                return (
                  <button
                    key={entry.audioId}
                    onClick={() => navigate(`/chapter/${entry.chapterId}/lesson/${entry.lessonId}`, { state: { tab: 'audio' } })}
                    className="w-full text-right flex items-center gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/[0.07] hover:bg-white/[0.06] hover:border-white/[0.12] transition-all duration-150 group"
                  >
                    <div className="w-9 h-9 rounded-xl bg-teal-500/10 flex items-center justify-center flex-shrink-0">
                      {entry.audioEntry.audio.isNotebookLM
                        ? <Mic size={15} className="text-teal-400" />
                        : <Headphones size={15} className="text-teal-400" />
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{entry.audioTitle}</p>
                      <p className="text-xs text-slate-500 truncate">{entry.lessonTitle} · {entry.chapterTitleHe}</p>
                    </div>
                    <div className="text-left flex-shrink-0 text-xs">
                      {savedPos > 0 && (
                        <div className="text-amber-500/70 mb-0.5">מ-{formatTime(savedPos)}</div>
                      )}
                      <div className="text-slate-600">{formatPlayedAt(entry.playedAt)}</div>
                    </div>
                    <ArrowLeft size={14} className="text-slate-600 group-hover:text-slate-400 flex-shrink-0 transition-colors" />
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Chapter filter */}
        {chaptersWithAudio.length > 1 && (
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedChapterId(null)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                !selectedChapterId
                  ? 'bg-teal-500/15 text-teal-400 border-teal-500/30'
                  : 'bg-white/[0.03] text-slate-400 border-white/[0.08] hover:text-slate-200'
              }`}
            >
              הכל ({allAudio.length})
            </button>
            {chaptersWithAudio.map(ch => {
              const count = allAudio.filter(e => e.chapterId === ch.id).length;
              return (
                <button
                  key={ch.id}
                  onClick={() => setSelectedChapterId(ch.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                    selectedChapterId === ch.id
                      ? 'bg-teal-500/15 text-teal-400 border-teal-500/30'
                      : 'bg-white/[0.03] text-slate-400 border-white/[0.08] hover:text-slate-200'
                  }`}
                >
                  {ch.titleHe} ({count})
                </button>
              );
            })}
          </div>
        )}

        {/* Audio list grouped by chapter */}
        {groupedByChapter.map(({ chapter, lessonGroups }) => (
          <section key={chapter.id}>
            <h2 className="text-sm font-bold text-slate-400 mb-4 flex items-center gap-2">
              <span className="w-1 h-4 rounded-full bg-teal-500/60 flex-shrink-0" />
              {chapter.titleHe}
            </h2>
            <div className="space-y-5">
              {lessonGroups.map(({ lessonId, lessonTitle, audios }) => (
                <div key={lessonId}>
                  <button
                    onClick={() => navigate(`/chapter/${chapter.id}/lesson/${lessonId}`, { state: { tab: 'audio' } })}
                    className="text-xs text-slate-500 hover:text-slate-300 transition-colors mb-2.5 flex items-center gap-1"
                  >
                    <span>{lessonTitle}</span>
                    <ArrowLeft size={10} />
                  </button>
                  <div className="space-y-3">
                    {audios.map(entry => (
                      <AudioPlayer
                        key={entry.audio.id}
                        audio={entry.audio}
                        lessonId={lessonId}
                        lessonTitle={lessonTitle}
                        chapterId={chapter.id}
                        chapterTitleHe={chapter.titleHe}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}

      </div>
    </div>
  );
}
