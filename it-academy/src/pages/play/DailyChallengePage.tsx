import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, CheckCircle, XCircle, ArrowLeft, Zap, Clock, Flame } from 'lucide-react';
import { useDailyChallengeStore } from '../../store/dailyChallengeStore';
import { getTodaysChallenge } from '../../lib/dailyChallengeEngine';
import { Button } from '../../components/ui/Button';
import type { DailyChallengeRecord } from '../../types/dailyChallenge';

type PageState = 'question' | 'result';

export function DailyChallengePage() {
  const navigate = useNavigate();
  const { isTodayCompleted, getTodaysRecord, submitAnswer, currentStreak, longestStreak } =
    useDailyChallengeStore();

  const challenge = getTodaysChallenge();
  const alreadyCompleted = isTodayCompleted();
  const existingRecord = getTodaysRecord();

  const [pageState, setPageState] = useState<PageState>(alreadyCompleted ? 'result' : 'question');
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(
    existingRecord?.selectedOptionId ?? null,
  );
  const [result, setResult] = useState<DailyChallengeRecord | null>(existingRecord);

  function handleSubmit() {
    if (!selectedOptionId) return;
    const record = submitAnswer(selectedOptionId);
    setResult(record);
    setPageState('result');
  }

  const difficultyColor =
    challenge.difficulty === 'easy'
      ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
      : challenge.difficulty === 'medium'
      ? 'text-amber-400 bg-amber-500/10 border-amber-500/20'
      : 'text-rose-400 bg-rose-500/10 border-rose-500/20';

  const difficultyLabel =
    challenge.difficulty === 'easy' ? 'קל' : challenge.difficulty === 'medium' ? 'בינוני' : 'קשה';

  return (
    <div className="page-enter min-h-full dark:bg-[#070b14] bg-slate-50">

      {/* ── Hero ──────────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden dark:bg-[#070c10] bg-gradient-to-br from-slate-900 via-cyan-950/60 to-teal-950/40">
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-cyan-600/8 rounded-full blur-[80px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-teal-600/6 rounded-full blur-[70px] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent dark:to-[#070b14] to-slate-50 pointer-events-none" />

        <div className="relative max-w-3xl mx-auto px-6 pt-10 pb-8">
          <button
            onClick={() => navigate('/play')}
            className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-300 text-sm mb-6 transition-colors"
          >
            <ArrowLeft size={16} />
            חזור למשחקים
          </button>

          <div className="inline-flex items-center gap-2 bg-cyan-500/10 border border-cyan-400/20 text-cyan-300 text-xs font-semibold px-4 py-1.5 rounded-full mb-6 tracking-wide">
            <Calendar size={12} />
            DAILY CHALLENGE · אתגר יומי
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-black text-white leading-tight mb-1">{challenge.titleHe}</h1>
              <div className="flex items-center gap-3 mt-2">
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg border ${difficultyColor}`}>
                  {difficultyLabel}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-500 text-xs">
                  <Clock size={11} />
                  {challenge.estimatedMinutes} דקות
                </span>
                <span className="inline-flex items-center gap-1 text-amber-400 text-xs font-semibold">
                  <Zap size={11} />
                  +{challenge.xpReward} XP
                </span>
              </div>
            </div>

            <div className="hidden sm:flex items-center gap-4">
              <div className="text-center">
                <div className="inline-flex items-center gap-1.5 text-orange-400">
                  <Flame size={18} />
                  <span className="text-2xl font-black">{currentStreak}</span>
                </div>
                <p className="text-slate-600 text-[10px] mt-0.5">רצף נוכחי</p>
              </div>
              <div className="text-center">
                <span className="text-2xl font-black text-slate-400">{longestStreak}</span>
                <p className="text-slate-600 text-[10px] mt-0.5">שיא</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Content ───────────────────────────────────────────────────── */}
      <div className="max-w-3xl mx-auto px-6 py-8">
        {pageState === 'question' ? (
          <QuestionView
            challenge={challenge}
            selectedOptionId={selectedOptionId}
            onSelect={setSelectedOptionId}
            onSubmit={handleSubmit}
          />
        ) : (
          <ResultView
            challenge={challenge}
            record={result!}
            onBack={() => navigate('/play')}
          />
        )}
      </div>
    </div>
  );
}

function QuestionView({
  challenge,
  selectedOptionId,
  onSelect,
  onSubmit,
}: {
  challenge: ReturnType<typeof getTodaysChallenge>;
  selectedOptionId: string | null;
  onSelect: (id: string) => void;
  onSubmit: () => void;
}) {
  return (
    <div className="space-y-6 animate-fade-up">
      {challenge.contextHe && (
        <div className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2">הקשר</p>
          <p className="text-slate-300 leading-relaxed">{challenge.contextHe}</p>
        </div>
      )}

      <div className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-5">
        <p className="text-white font-semibold text-lg leading-relaxed">{challenge.questionHe}</p>
      </div>

      <div className="space-y-2.5">
        {challenge.options.map(option => (
          <button
            key={option.id}
            onClick={() => onSelect(option.id)}
            className={`w-full text-right p-4 rounded-xl border transition-all duration-150 ${
              selectedOptionId === option.id
                ? 'bg-cyan-500/15 border-cyan-500/40 text-white'
                : 'bg-white/[0.03] border-white/[0.08] text-slate-300 hover:bg-white/[0.05] hover:border-white/[0.14] hover:text-white'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-colors ${
                  selectedOptionId === option.id
                    ? 'border-cyan-400 bg-cyan-400'
                    : 'border-white/20'
                }`}
              >
                {selectedOptionId === option.id && (
                  <div className="w-2 h-2 rounded-full bg-white" />
                )}
              </div>
              <span className="font-medium">{option.textHe}</span>
            </div>
          </button>
        ))}
      </div>

      <Button
        variant="primary"
        className="w-full justify-center py-3"
        onClick={onSubmit}
        disabled={!selectedOptionId}
      >
        שלח תשובה
      </Button>
    </div>
  );
}

function ResultView({
  challenge,
  record,
  onBack,
}: {
  challenge: ReturnType<typeof getTodaysChallenge>;
  record: DailyChallengeRecord;
  onBack: () => void;
}) {
  return (
    <div className="space-y-6 animate-fade-up">
      {/* Result banner */}
      <div
        className={`flex items-center gap-4 p-5 rounded-2xl border ${
          record.isCorrect
            ? 'bg-emerald-500/10 border-emerald-500/25'
            : 'bg-rose-500/10 border-rose-500/25'
        }`}
      >
        {record.isCorrect ? (
          <CheckCircle size={32} className="text-emerald-400 flex-shrink-0" />
        ) : (
          <XCircle size={32} className="text-rose-400 flex-shrink-0" />
        )}
        <div>
          <p className={`font-black text-xl ${record.isCorrect ? 'text-emerald-300' : 'text-rose-300'}`}>
            {record.isCorrect ? 'תשובה נכונה!' : 'תשובה שגויה'}
          </p>
          {record.isCorrect && record.xpAwarded > 0 && (
            <p className="text-amber-400 font-semibold text-sm mt-0.5">
              +{record.xpAwarded} XP הרווחת
            </p>
          )}
        </div>
      </div>

      {/* Options with correct answer highlighted */}
      <div className="space-y-2.5">
        {challenge.options.map(option => {
          const isCorrect = option.id === challenge.correctOptionId;
          const isSelected = option.id === record.selectedOptionId;
          const isWrongSelection = isSelected && !isCorrect;

          return (
            <div
              key={option.id}
              className={`w-full text-right p-4 rounded-xl border ${
                isCorrect
                  ? 'bg-emerald-500/15 border-emerald-500/35 text-white'
                  : isWrongSelection
                  ? 'bg-rose-500/15 border-rose-500/35 text-slate-300'
                  : 'bg-white/[0.02] border-white/[0.06] text-slate-500'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="flex-shrink-0">
                  {isCorrect ? (
                    <CheckCircle size={18} className="text-emerald-400" />
                  ) : isWrongSelection ? (
                    <XCircle size={18} className="text-rose-400" />
                  ) : (
                    <div className="w-4.5 h-4.5 rounded-full border-2 border-white/10" />
                  )}
                </div>
                <span className="font-medium">{option.textHe}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Explanation */}
      <div className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-5 space-y-3">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">הסבר</p>
        <p className="text-slate-300 leading-relaxed">{challenge.explanationHe}</p>
        {challenge.knowledgeTipHe && (
          <div className="border-t border-white/[0.06] pt-3 mt-3">
            <p className="text-xs font-semibold text-cyan-500 mb-1">טיפ מקצועי</p>
            <p className="text-slate-400 text-sm leading-relaxed">{challenge.knowledgeTipHe}</p>
          </div>
        )}
      </div>

      <Button variant="ghost" className="w-full justify-center gap-2" onClick={onBack}>
        <ArrowLeft size={16} />
        חזור למשחקים
      </Button>
    </div>
  );
}
