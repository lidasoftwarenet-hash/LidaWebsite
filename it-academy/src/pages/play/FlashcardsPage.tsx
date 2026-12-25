import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Layers, CheckCircle, RotateCcw, ChevronLeft } from 'lucide-react';
import { useFlashcardStore } from '../../store/flashcardStore';
import { useCurriculumStore } from '../../store/curriculumStore';
import { FLASHCARDS } from '../../data/flashcards/index';
import { Button } from '../../components/ui/Button';
import { getChapterAccent } from '../../lib/chapterColors';
import { Icon } from '../../lib/icons';
import type { FlashcardRating } from '../../types/flashcard';

type SessionState = 'deck-select' | 'session' | 'summary';

const RATING_CONFIG: {
  rating: FlashcardRating;
  labelHe: string;
  colorClass: string;
  bgClass: string;
  borderClass: string;
}[] = [
  { rating: 'again',  labelHe: 'שוב',    colorClass: 'text-rose-400',   bgClass: 'bg-rose-500/10',    borderClass: 'border-rose-500/25' },
  { rating: 'hard',   labelHe: 'קשה',    colorClass: 'text-orange-400', bgClass: 'bg-orange-500/10',  borderClass: 'border-orange-500/25' },
  { rating: 'good',   labelHe: 'טוב',    colorClass: 'text-cyan-400',   bgClass: 'bg-cyan-500/10',    borderClass: 'border-cyan-500/25' },
  { rating: 'easy',   labelHe: 'קל',     colorClass: 'text-emerald-400', bgClass: 'bg-emerald-500/10', borderClass: 'border-emerald-500/25' },
];

export function FlashcardsPage() {
  const navigate = useNavigate();
  const [sessionState, setSessionState] = useState<SessionState>('deck-select');
  const [selectedChapterId, setSelectedChapterId] = useState<string | undefined>(undefined);
  const [sessionCards, setSessionCards] = useState<typeof FLASHCARDS>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [sessionResults, setSessionResults] = useState<{ cardId: string; rating: FlashcardRating }[]>([]);

  const { getDueCards, getDueCount, rateCard, completeSession } = useFlashcardStore();
  const { curriculum } = useCurriculumStore();

  function startSession(chapterId?: string) {
    const dueCards = getDueCards(chapterId);
    if (dueCards.length === 0) return;
    setSelectedChapterId(chapterId);
    setSessionCards(dueCards.slice(0, 20));
    setCurrentIndex(0);
    setIsFlipped(false);
    setSessionResults([]);
    setSessionState('session');
  }

  const handleRate = useCallback(
    (rating: FlashcardRating) => {
      const card = sessionCards[currentIndex];
      rateCard(card.id, rating);
      setSessionResults(prev => [...prev, { cardId: card.id, rating }]);

      if (currentIndex + 1 >= sessionCards.length) {
        completeSession(sessionCards.length);
        setSessionState('summary');
      } else {
        setCurrentIndex(prev => prev + 1);
        setIsFlipped(false);
      }
    },
    [sessionCards, currentIndex, rateCard, completeSession],
  );

  return (
    <div className="page-enter min-h-full dark:bg-[#070b14] bg-slate-50">

      {/* ── Hero ──────────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden dark:bg-[#07100e] bg-gradient-to-br from-slate-900 via-teal-950/50 to-emerald-950/40">
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-teal-600/8 rounded-full blur-[80px] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent dark:to-[#070b14] to-slate-50 pointer-events-none" />

        <div className="relative max-w-3xl mx-auto px-6 pt-10 pb-8">
          <button
            onClick={() => {
              if (sessionState !== 'deck-select') {
                setSessionState('deck-select');
              } else {
                navigate('/play');
              }
            }}
            className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-300 text-sm mb-6 transition-colors"
          >
            <ArrowLeft size={16} />
            {sessionState !== 'deck-select' ? 'בחר חפיסה' : 'חזור למשחקים'}
          </button>

          <div className="inline-flex items-center gap-2 bg-teal-500/10 border border-teal-400/20 text-teal-300 text-xs font-semibold px-4 py-1.5 rounded-full mb-4 tracking-wide">
            <Layers size={12} />
            FLASHCARDS · כרטיסיות למידה
          </div>

          {sessionState === 'deck-select' && (
            <h1 className="text-3xl font-black text-white">בחר חפיסה</h1>
          )}
          {sessionState === 'session' && (
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-black text-white">
                {currentIndex + 1} / {sessionCards.length}
              </h1>
              <div className="h-1.5 flex-1 mx-6 bg-white/[0.06] rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-teal-500 to-emerald-400 rounded-full transition-all duration-300"
                  style={{ width: `${((currentIndex) / sessionCards.length) * 100}%` }}
                />
              </div>
            </div>
          )}
          {sessionState === 'summary' && (
            <h1 className="text-3xl font-black text-white">סשן הושלם!</h1>
          )}
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-6 py-8">
        {sessionState === 'deck-select' && (
          <DeckSelectView
            curriculum={curriculum}
            getDueCount={getDueCount}
            onStart={startSession}
          />
        )}
        {sessionState === 'session' && sessionCards.length > 0 && (
          <SessionView
            card={sessionCards[currentIndex]}
            isFlipped={isFlipped}
            onFlip={() => setIsFlipped(f => !f)}
            onRate={handleRate}
          />
        )}
        {sessionState === 'summary' && (
          <SummaryView
            results={sessionResults}
            onRestart={() => startSession(selectedChapterId)}
            onDone={() => navigate('/play')}
          />
        )}
      </div>
    </div>
  );
}

function DeckSelectView({
  curriculum,
  getDueCount,
  onStart,
}: {
  curriculum: { chapters: { id: string; titleHe: string; order: number; icon: string }[] };
  getDueCount: (chapterId?: string) => number;
  onStart: (chapterId?: string) => void;
}) {
  const totalDue = getDueCount();

  const chaptersWithCards = curriculum.chapters.filter(chapter =>
    FLASHCARDS.some(c => c.chapterId === chapter.id),
  );

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Mixed deck */}
      <button
        onClick={() => totalDue > 0 && onStart(undefined)}
        disabled={totalDue === 0}
        className={`w-full text-right p-5 rounded-2xl border transition-all duration-200 ${
          totalDue > 0
            ? 'bg-teal-500/10 border-teal-500/25 hover:bg-teal-500/15 hover:border-teal-500/40'
            : 'bg-white/[0.02] border-white/[0.06] opacity-50 cursor-not-allowed'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/15 flex items-center justify-center">
              <Layers size={18} className="text-teal-400" />
            </div>
            <div>
              <p className="font-bold text-white">כל הנושאים</p>
              <p className="text-slate-500 text-xs">חזרה מעורבת מכל הפרקים</p>
            </div>
          </div>
          <div className="text-left">
            {totalDue > 0 ? (
              <span className="inline-flex items-center gap-1 bg-teal-500/20 text-teal-300 text-sm font-bold px-3 py-1 rounded-lg">
                {totalDue} לחזרה
              </span>
            ) : (
              <span className="text-slate-600 text-xs">הכל עדכני</span>
            )}
          </div>
        </div>
      </button>

      {/* Per chapter */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {chaptersWithCards.map(chapter => {
          const dueCount = getDueCount(chapter.id);
          const accent = getChapterAccent(chapter.order);
          return (
            <button
              key={chapter.id}
              onClick={() => dueCount > 0 && onStart(chapter.id)}
              disabled={dueCount === 0}
              className={`text-right p-4 rounded-xl border transition-all duration-150 ${
                dueCount > 0
                  ? 'bg-white/[0.03] border-white/[0.08] hover:bg-white/[0.06] hover:border-white/[0.14]'
                  : 'bg-white/[0.02] border-white/[0.05] opacity-50 cursor-not-allowed'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-lg ${accent.iconBg} flex items-center justify-center flex-shrink-0`}>
                  <Icon name={chapter.icon} size={16} className={accent.iconText} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-slate-200 truncate">{chapter.titleHe}</p>
                  <p className="text-slate-600 text-xs mt-0.5">
                    {dueCount > 0 ? `${dueCount} לחזרה` : 'הכל עדכני'}
                  </p>
                </div>
                {dueCount > 0 && (
                  <ChevronLeft size={14} className="text-slate-500 flex-shrink-0" />
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SessionView({
  card,
  isFlipped,
  onFlip,
  onRate,
}: {
  card: typeof FLASHCARDS[0];
  isFlipped: boolean;
  onFlip: () => void;
  onRate: (rating: FlashcardRating) => void;
}) {
  return (
    <div className="animate-fade-up space-y-5">
      {/* 3D Flip Card */}
      <div role="button" tabIndex={0} aria-pressed={isFlipped} className="flashcard-container cursor-pointer" onClick={onFlip}
        onKeyDown={event => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onFlip();
          }
        }}>
        <div className={`flashcard-inner h-full ${isFlipped ? 'is-flipped' : ''}`}>
          {/* Front */}
          <div className="flashcard-face bg-white/[0.04] border border-white/[0.1] rounded-2xl p-6 flex flex-col items-center justify-center text-center">
            <div className="w-8 h-8 rounded-lg bg-teal-500/15 flex items-center justify-center mb-4">
              <Layers size={16} className="text-teal-400" />
            </div>
            <p className="text-white font-semibold text-lg leading-relaxed">{card.frontHe}</p>
            {card.frontEn && (
              <p className="text-slate-500 text-sm font-mono mt-2 ltr text-left">{card.frontEn}</p>
            )}
            <p className="text-slate-600 text-xs mt-4">לחץ לגלות את התשובה</p>
          </div>
          {/* Back */}
          <div className="flashcard-back bg-teal-900/20 border border-teal-500/20 rounded-2xl p-6 flex flex-col items-center justify-center text-center">
            <p className="text-white leading-relaxed">{card.backHe}</p>
            {card.backEn && (
              <p className="text-slate-400 text-sm font-mono mt-3 ltr text-left">{card.backEn}</p>
            )}
            <div className="flex flex-wrap gap-1.5 mt-4 justify-center">
              {card.tags.slice(0, 4).map(tag => (
                <span key={tag} className="text-[10px] font-mono bg-white/[0.05] text-slate-500 px-2 py-0.5 rounded">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Rating buttons */}
      {isFlipped && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 animate-fade-up">
          {RATING_CONFIG.map(({ rating, labelHe, colorClass, bgClass, borderClass }) => (
            <button
              key={rating}
              onClick={() => onRate(rating)}
              className={`py-3 rounded-xl border font-bold text-sm transition-all duration-150 hover:scale-[1.03] ${colorClass} ${bgClass} ${borderClass}`}
            >
              {labelHe}
            </button>
          ))}
        </div>
      )}

      {!isFlipped && (
        <button
          onClick={onFlip}
          className="w-full py-3 rounded-xl border border-white/[0.08] bg-white/[0.03] text-slate-400 font-semibold text-sm hover:bg-white/[0.06] transition-colors"
        >
          הצג תשובה
        </button>
      )}
    </div>
  );
}

function SummaryView({
  results,
  onRestart,
  onDone,
}: {
  results: { cardId: string; rating: FlashcardRating }[];
  onRestart: () => void;
  onDone: () => void;
}) {
  const counts = results.reduce(
    (acc, r) => {
      acc[r.rating] = (acc[r.rating] ?? 0) + 1;
      return acc;
    },
    {} as Record<FlashcardRating, number>,
  );

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="text-center py-6">
        <CheckCircle size={48} className="text-emerald-400 mx-auto mb-3" />
        <p className="text-white font-black text-2xl">{results.length} כרטיסים נסקרו</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {RATING_CONFIG.map(({ rating, labelHe, colorClass, bgClass, borderClass }) => (
          <div key={rating} className={`text-center p-4 rounded-xl border ${bgClass} ${borderClass}`}>
            <p className={`text-2xl font-black ${colorClass}`}>{counts[rating] ?? 0}</p>
            <p className="text-slate-500 text-xs mt-0.5">{labelHe}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-3">
        <Button variant="ghost" className="flex-1 justify-center gap-2" onClick={onRestart}>
          <RotateCcw size={15} />
          סשן חדש
        </Button>
        <Button variant="primary" className="flex-1 justify-center" onClick={onDone}>
          סיום
        </Button>
      </div>
    </div>
  );
}
