import { useReducer, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Zap, Heart, Timer, Pause, Play, RotateCcw,
  ArrowRight, Trophy, Target, Flame, ChevronRight,
  BookOpen, XCircle, CheckCircle, Swords,
} from 'lucide-react';
import type { BattleGameState, BattleMode, BattleQuestion } from '../../types/battleMode';
import {
  BATTLE_MODE_CONFIGS,
  buildQuestionPool,
  getComboMultiplier,
  calculatePoints,
  isGameOverCondition,
  getTodayString,
  XP_EVENT_FOR_MODE,
} from '../../lib/battleEngine';
import {
  playCorrectSound,
  playWrongSound,
  playComboSound,
  playCountdownTickSound,
  playCountdownGoSound,
  playGameOverSound,
  playVictorySound,
} from '../../lib/battleSounds';
import { useBattleStore } from '../../store/battleStore';
import { useProgressionStore } from '../../store/progressionStore';
import { Button } from '../../components/ui/Button';

// ── State & Reducer ──────────────────────────────────────────────────────────

type Action =
  | { type: 'SELECT_MODE'; mode: BattleMode }
  | { type: 'COUNTDOWN_TICK' }
  | { type: 'SELECT_OPTION'; optionId: string }
  | { type: 'SUBMIT_ANSWER' }
  | { type: 'NEXT_QUESTION' }
  | { type: 'TIMER_TICK' }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | { type: 'SHOW_REVIEW' }
  | { type: 'BACK_TO_RESULT' }
  | { type: 'RESET' };

function getInitialState(): BattleGameState {
  return {
    phase: 'mode-select',
    mode: null,
    questions: [],
    currentQuestionIndex: 0,
    selectedOptionId: null,
    isAnswered: false,
    score: 0,
    lives: 0,
    timeRemaining: null,
    currentCombo: 0,
    maxCombo: 0,
    mistakes: [],
    correctCount: 0,
    countdownValue: 3,
    sessionResult: null,
  };
}

function battleReducer(state: BattleGameState, action: Action): BattleGameState {
  switch (action.type) {
    case 'SELECT_MODE': {
      const config = BATTLE_MODE_CONFIGS[action.mode];
      const questions = buildQuestionPool(action.mode);
      return {
        ...getInitialState(),
        phase: 'countdown',
        mode: action.mode,
        questions,
        lives: config.lives ?? 0,
        timeRemaining: config.timeLimit,
        countdownValue: 3,
      };
    }

    case 'COUNTDOWN_TICK': {
      const next = state.countdownValue - 1;
      if (next <= 0) {
        return { ...state, phase: 'playing', countdownValue: 0 };
      }
      return { ...state, countdownValue: next };
    }

    case 'SELECT_OPTION': {
      if (state.isAnswered) return state;
      return { ...state, selectedOptionId: action.optionId };
    }

    case 'SUBMIT_ANSWER': {
      if (!state.selectedOptionId || state.isAnswered) return state;
      const currentQuestion = state.questions[state.currentQuestionIndex];
      const isCorrect = state.selectedOptionId === currentQuestion.correctOptionId;
      const newCombo = isCorrect ? state.currentCombo + 1 : 0;
      const newLives = !isCorrect && state.lives > 0 ? state.lives - 1 : state.lives;
      const pointsEarned = isCorrect ? calculatePoints(newCombo) : 0;
      const newMistakes = isCorrect
        ? state.mistakes
        : [...state.mistakes, { question: currentQuestion, selectedOptionId: state.selectedOptionId }];

      return {
        ...state,
        isAnswered: true,
        selectedOptionId: state.selectedOptionId,
        currentCombo: newCombo,
        maxCombo: Math.max(state.maxCombo, newCombo),
        score: state.score + pointsEarned,
        lives: newLives,
        mistakes: newMistakes,
        correctCount: state.correctCount + (isCorrect ? 1 : 0),
      };
    }

    case 'NEXT_QUESTION': {
      const gameOver = isGameOverCondition(state);
      if (gameOver) {
        return { ...state, phase: 'result' };
      }
      return {
        ...state,
        currentQuestionIndex: state.currentQuestionIndex + 1,
        selectedOptionId: null,
        isAnswered: false,
      };
    }

    case 'TIMER_TICK': {
      if (state.timeRemaining === null) return state;
      const newTime = state.timeRemaining - 1;
      if (newTime <= 0) {
        return { ...state, timeRemaining: 0, phase: 'result' };
      }
      return { ...state, timeRemaining: newTime };
    }

    case 'PAUSE':
      return { ...state, phase: 'paused' };

    case 'RESUME':
      return { ...state, phase: 'playing' };

    case 'SHOW_REVIEW':
      return { ...state, phase: 'review' };

    case 'BACK_TO_RESULT':
      return { ...state, phase: 'result' };

    case 'RESET':
      return getInitialState();

    default:
      return state;
  }
}

// ── Sub-components ───────────────────────────────────────────────────────────

interface ModeCardProps {
  mode: BattleMode;
  highScore?: number;
  onSelect: () => void;
}

function ModeCard({ mode, highScore, onSelect }: ModeCardProps) {
  const config = BATTLE_MODE_CONFIGS[mode];
  const colorMap: Record<BattleMode, { border: string; icon: string; badge: string }> = {
    speed: { border: 'border-yellow-500/20', icon: 'text-yellow-400', badge: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' },
    survival: { border: 'border-rose-500/20', icon: 'text-rose-400', badge: 'bg-rose-500/10 text-rose-400 border-rose-500/20' },
    expert: { border: 'border-violet-500/20', icon: 'text-violet-400', badge: 'bg-violet-500/10 text-violet-400 border-violet-500/20' },
    practice: { border: 'border-teal-500/20', icon: 'text-teal-400', badge: 'bg-teal-500/10 text-teal-400 border-teal-500/20' },
  };
  const modeIcon: Record<BattleMode, React.ReactNode> = {
    speed: <Timer size={22} className={colorMap[mode].icon} />,
    survival: <Heart size={22} className={colorMap[mode].icon} />,
    expert: <Swords size={22} className={colorMap[mode].icon} />,
    practice: <BookOpen size={22} className={colorMap[mode].icon} />,
  };

  return (
    <button
      onClick={onSelect}
      className={`relative overflow-hidden text-right w-full rounded-2xl bg-white/[0.03] border ${colorMap[mode].border} p-5 group transition-all duration-200 hover:bg-white/[0.06] hover:scale-[1.01] active:scale-[0.99]`}
    >
      <div className="shimmer-effect absolute inset-0 pointer-events-none" />
      <div className="flex items-start gap-4">
        <div className="w-11 h-11 rounded-xl bg-white/[0.05] flex items-center justify-center flex-shrink-0">
          {modeIcon[mode]}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h3 className="font-bold text-white text-base">{config.titleHe}</h3>
            {highScore !== undefined && (
              <span className="text-xs font-mono text-slate-400 flex items-center gap-1">
                <Trophy size={11} className="text-amber-400" />
                {highScore.toLocaleString()}
              </span>
            )}
          </div>
          <p className="text-xs font-mono text-slate-500 ltr text-left mb-2">{config.titleEn}</p>
          <p className="text-sm text-slate-400 leading-relaxed">{config.descriptionHe}</p>
          <div className="flex items-center gap-2 mt-3">
            {config.timeLimit && (
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-lg border ${colorMap[mode].badge}`}>
                {config.timeLimit}s
              </span>
            )}
            {config.lives && (
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-lg border ${colorMap[mode].badge}`}>
                {config.lives} חיים
              </span>
            )}
            {config.questionCount && (
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-lg border ${colorMap[mode].badge}`}>
                {config.questionCount} שאלות
              </span>
            )}
            {config.expertOnly && (
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-lg border ${colorMap[mode].badge}`}>
                מומחה בלבד
              </span>
            )}
          </div>
        </div>
      </div>
    </button>
  );
}

function CountdownView({ value }: { value: number }) {
  const displayText = value === 0 ? 'GO!' : value.toString();
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div
        key={displayText}
        className={`animate-countdown-pop text-[120px] sm:text-[160px] font-black leading-none select-none ${
          value === 0 ? 'text-emerald-400' : 'text-white'
        }`}
        style={{ textShadow: value === 0 ? '0 0 60px rgba(16,185,129,0.6)' : '0 0 60px rgba(255,255,255,0.3)' }}
      >
        {displayText}
      </div>
    </div>
  );
}

interface GameHeaderProps {
  mode: BattleMode;
  score: number;
  lives: number;
  timeRemaining: number | null;
  currentCombo: number;
  onPause: () => void;
  questionIndex: number;
  totalQuestions: number | null;
}

function GameHeader({ mode, score, lives, timeRemaining, currentCombo, onPause, questionIndex, totalQuestions }: GameHeaderProps) {
  const config = BATTLE_MODE_CONFIGS[mode];
  const timerPercent = timeRemaining !== null && config.timeLimit
    ? (timeRemaining / config.timeLimit) * 100
    : null;
  const timerColor = timerPercent !== null
    ? timerPercent > 50 ? 'bg-emerald-500' : timerPercent > 25 ? 'bg-amber-500' : 'bg-rose-500'
    : '';

  return (
    <div className="flex items-center justify-between gap-3 mb-4">
      <div className="flex items-center gap-3">
        {/* Score */}
        <div className="flex flex-col items-center bg-white/[0.04] rounded-xl px-3 py-1.5 border border-white/[0.06]">
          <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">ניקוד</span>
          <span className="text-lg font-black text-white tabular-nums">{score.toLocaleString()}</span>
        </div>

        {/* Lives */}
        {config.lives !== null && (
          <div className="flex gap-1">
            {Array.from({ length: config.lives }).map((_, i) => (
              <Heart
                key={i}
                size={18}
                className={i < lives ? 'text-rose-400 fill-rose-400' : 'text-slate-700 fill-slate-700'}
              />
            ))}
          </div>
        )}

        {/* Combo badge */}
        {currentCombo >= 2 && (
          <div className="animate-combo-enter flex items-center gap-1 bg-amber-500/15 border border-amber-500/25 rounded-xl px-2.5 py-1">
            <Flame size={13} className="text-amber-400" />
            <span className="text-amber-400 text-xs font-black">{currentCombo}x</span>
            <span className="text-amber-500/70 text-[10px] font-semibold">{getComboMultiplier(currentCombo).toFixed(1)}×</span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        {/* Question counter */}
        {totalQuestions !== null && (
          <span className="text-xs text-slate-500 font-mono">
            {questionIndex + 1}/{totalQuestions}
          </span>
        )}

        {/* Pause button (not for speed mode) */}
        {mode !== 'speed' && (
          <button
            onClick={onPause}
            className="w-8 h-8 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] flex items-center justify-center transition-colors"
          >
            <Pause size={14} className="text-slate-400" />
          </button>
        )}
      </div>

      {/* Timer bar for speed mode */}
      {timerPercent !== null && (
        <div className="absolute top-0 left-0 right-0 h-1">
          <div
            className={`h-full ${timerColor} transition-all duration-1000`}
            style={{ width: `${timerPercent}%` }}
          />
        </div>
      )}
    </div>
  );
}

interface QuestionCardProps {
  question: BattleQuestion;
  selectedOptionId: string | null;
  isAnswered: boolean;
  onSelect: (optionId: string) => void;
}

function QuestionCard({ question, selectedOptionId, isAnswered, onSelect }: QuestionCardProps) {
  const categoryLabels: Record<string, string> = {
    hardware: 'חומרה',
    windows: 'Windows',
    networking: 'רשתות',
    'active-directory': 'Active Directory',
    'entra-id': 'Entra ID',
    'microsoft-365': 'Microsoft 365',
    intune: 'Intune',
    security: 'אבטחה',
    powershell: 'PowerShell',
    macos: 'macOS',
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Category + difficulty */}
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-semibold bg-white/[0.06] text-slate-400 px-2.5 py-1 rounded-lg border border-white/[0.08]">
          {categoryLabels[question.category] ?? question.category}
        </span>
        <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border ${
          question.difficulty === 'expert'
            ? 'bg-violet-500/10 text-violet-400 border-violet-500/20'
            : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
        }`}>
          {question.difficulty === 'expert' ? 'מומחה' : 'קשה'}
        </span>
      </div>

      {/* Question text */}
      <h2 className="text-xl sm:text-2xl font-bold text-white leading-snug">
        {question.questionHe}
      </h2>

      {/* Options */}
      <div className="flex flex-col gap-2.5">
        {question.options.map(option => {
          const isSelected = selectedOptionId === option.id;
          const isCorrect = isAnswered && option.id === question.correctOptionId;
          const isWrong = isAnswered && isSelected && option.id !== question.correctOptionId;

          let optionClass =
            'w-full text-right px-4 py-3.5 rounded-xl border text-sm font-medium transition-all duration-150 ';

          if (!isAnswered) {
            optionClass += isSelected
              ? 'bg-blue-500/15 border-blue-500/40 text-blue-200'
              : 'bg-white/[0.03] border-white/[0.08] text-slate-300 hover:bg-white/[0.06] hover:border-white/[0.15] cursor-pointer';
          } else if (isCorrect) {
            optionClass += 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200 animate-answer-correct';
          } else if (isWrong) {
            optionClass += 'bg-rose-500/15 border-rose-500/40 text-rose-300 animate-answer-wrong';
          } else {
            optionClass += 'bg-white/[0.02] border-white/[0.05] text-slate-500';
          }

          return (
            <button
              key={option.id}
              onClick={() => !isAnswered && onSelect(option.id)}
              disabled={isAnswered}
              className={optionClass}
            >
              <div className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-lg bg-white/[0.06] border border-white/[0.1] flex items-center justify-center text-[11px] font-bold text-slate-400 flex-shrink-0">
                  {option.id.toUpperCase()}
                </span>
                <span className="flex-1">{option.textHe}</span>
                {isCorrect && <CheckCircle size={16} className="text-emerald-400 flex-shrink-0" />}
                {isWrong && <XCircle size={16} className="text-rose-400 flex-shrink-0" />}
              </div>
            </button>
          );
        })}
      </div>

      {/* Explanation */}
      {isAnswered && (
        <div className="bg-white/[0.03] border border-white/[0.08] rounded-xl p-4 text-sm text-slate-300 leading-relaxed">
          <span className="font-semibold text-slate-200">הסבר: </span>
          {question.explanationHe}
        </div>
      )}
    </div>
  );
}

interface ResultViewProps {
  state: BattleGameState;
  xpAwarded: number;
  isNewHighScore: boolean;
  onReview: () => void;
  onPlayAgain: () => void;
  onExit: () => void;
}

function ResultView({ state, xpAwarded, isNewHighScore, onReview, onPlayAgain, onExit }: ResultViewProps) {
  const config = BATTLE_MODE_CONFIGS[state.mode!];
  const totalAnswered = state.correctCount + state.mistakes.length;
  const accuracy = totalAnswered > 0 ? Math.round((state.correctCount / totalAnswered) * 100) : 0;

  return (
    <div className="flex flex-col items-center gap-6 py-8 max-w-lg mx-auto text-center">
      {/* Title */}
      <div>
        {isNewHighScore && (
          <div className="animate-level-up-pop text-xs font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-full px-4 py-1 mb-3 inline-block">
            שיא חדש!
          </div>
        )}
        <div className="text-5xl font-black text-white tabular-nums mb-1">
          {state.score.toLocaleString()}
        </div>
        <div className="text-sm text-slate-500">ניקוד סופי</div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-3 gap-3 w-full">
        <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-3">
          <div className="text-xl font-bold text-emerald-400">{state.correctCount}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">נכונות</div>
        </div>
        <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-3">
          <div className="text-xl font-bold text-amber-400">{state.maxCombo}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">מקסימום קומבו</div>
        </div>
        <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-3">
          <div className="text-xl font-bold text-blue-400">{accuracy}%</div>
          <div className="text-[11px] text-slate-500 mt-0.5">דיוק</div>
        </div>
      </div>

      {/* Mode info */}
      <div className="text-sm text-slate-500">
        {config.titleHe} · {totalAnswered} שאלות
        {state.timeRemaining !== null && state.timeRemaining === 0 && ' · הזמן נגמר'}
      </div>

      {/* XP */}
      {xpAwarded > 0 && (
        <div className="flex items-center gap-2 bg-cyan-500/10 border border-cyan-500/20 rounded-xl px-4 py-2">
          <Zap size={14} className="text-cyan-400" />
          <span className="text-cyan-400 font-bold text-sm">+{xpAwarded} XP</span>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-col gap-2.5 w-full">
        {state.mistakes.length > 0 && (
          <button
            onClick={onReview}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-white/[0.04] border border-white/[0.08] text-slate-300 text-sm font-semibold hover:bg-white/[0.07] transition-colors"
          >
            <Target size={15} />
            סקור {state.mistakes.length} טעויות
          </button>
        )}
        <button
          onClick={onPlayAgain}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-violet-600/20 border border-violet-500/30 text-violet-300 text-sm font-semibold hover:bg-violet-600/30 transition-colors"
        >
          <RotateCcw size={15} />
          שחק שוב
        </button>
        <button
          onClick={onExit}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-white/[0.03] border border-white/[0.06] text-slate-400 text-sm font-semibold hover:bg-white/[0.06] transition-colors"
        >
          <ChevronRight size={15} />
          חזור לתפריט
        </button>
      </div>
    </div>
  );
}

function ReviewView({ mistakes, onBack }: { mistakes: BattleGameState['mistakes']; onBack: () => void }) {
  const categoryLabels: Record<string, string> = {
    hardware: 'חומרה', windows: 'Windows', networking: 'רשתות',
    'active-directory': 'Active Directory', 'entra-id': 'Entra ID',
    'microsoft-365': 'Microsoft 365', intune: 'Intune',
    security: 'אבטחה', powershell: 'PowerShell', macos: 'macOS',
  };

  return (
    <div className="flex flex-col gap-4 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-lg font-bold text-white">סקירת טעויות</h2>
        <button
          onClick={onBack}
          className="text-sm text-slate-400 hover:text-slate-200 transition-colors flex items-center gap-1"
        >
          <ChevronRight size={15} />
          חזור לתוצאות
        </button>
      </div>

      {mistakes.map((mistake, index) => {
        const selectedOption = mistake.question.options.find(o => o.id === mistake.selectedOptionId);
        const correctOption = mistake.question.options.find(o => o.id === mistake.question.correctOptionId);

        return (
          <div key={index} className="bg-white/[0.03] border border-white/[0.07] rounded-xl p-4 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold bg-white/[0.06] text-slate-400 px-2 py-0.5 rounded border border-white/[0.08]">
                {categoryLabels[mistake.question.category] ?? mistake.question.category}
              </span>
            </div>
            <p className="text-sm font-semibold text-white leading-snug">{mistake.question.questionHe}</p>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-start gap-2 text-sm">
                <XCircle size={15} className="text-rose-400 flex-shrink-0 mt-0.5" />
                <span className="text-rose-300">תשובתך: {selectedOption?.textHe}</span>
              </div>
              <div className="flex items-start gap-2 text-sm">
                <CheckCircle size={15} className="text-emerald-400 flex-shrink-0 mt-0.5" />
                <span className="text-emerald-300">תשובה נכונה: {correctOption?.textHe}</span>
              </div>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed bg-white/[0.02] rounded-lg p-2.5 border border-white/[0.05]">
              {mistake.question.explanationHe}
            </p>
          </div>
        );
      })}
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export function BattleModePage() {
  const navigate = useNavigate();
  const { highScores, checkAndUpdateHighScore } = useBattleStore();
  const { awardXP, updateBattleStats } = useProgressionStore();

  const [state, dispatch] = useReducer(battleReducer, getInitialState());
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
    if (countdownRef.current) { clearTimeout(countdownRef.current); countdownRef.current = null; }
  }, []);

  // Countdown effect
  useEffect(() => {
    if (state.phase !== 'countdown') return;
    countdownRef.current = setTimeout(() => {
      if (state.countdownValue > 1) {
        playCountdownTickSound();
      } else {
        playCountdownGoSound();
      }
      dispatch({ type: 'COUNTDOWN_TICK' });
    }, 1000);
    return () => { if (countdownRef.current) clearTimeout(countdownRef.current); };
  }, [state.phase, state.countdownValue]);

  // Speed mode timer
  useEffect(() => {
    if (state.phase !== 'playing' || state.mode !== 'speed') return;
    intervalRef.current = setInterval(() => {
      dispatch({ type: 'TIMER_TICK' });
    }, 1000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [state.phase, state.mode]);

  // Result phase: award XP, update high score, play sound
  const hasHandledResult = useRef(false);
  useEffect(() => {
    if (state.phase !== 'result' || hasHandledResult.current) return;
    hasHandledResult.current = true;
    clearTimers();

    const totalAnswered = state.correctCount + state.mistakes.length;
    checkAndUpdateHighScore(state.mode!, {
      score: state.score,
      date: getTodayString(),
      questionsAnswered: totalAnswered,
      maxCombo: state.maxCombo,
    });

    const today = getTodayString();
    const xpEvent = XP_EVENT_FOR_MODE[state.mode!];
    awardXP({
      type: xpEvent,
      key: `battle:${state.mode}:${today}`,
      labelHe: `${BATTLE_MODE_CONFIGS[state.mode!].titleHe} — ${state.score} ניקוד`,
    });

    updateBattleStats(state.maxCombo);

    if (state.correctCount > state.mistakes.length) {
      playVictorySound();
    } else {
      playGameOverSound();
    }

    return () => { hasHandledResult.current = false; };
  }, [state.phase]);

  // Reset hasHandledResult on mode change
  useEffect(() => {
    hasHandledResult.current = false;
  }, [state.mode]);

  const handleSelectMode = useCallback((mode: BattleMode) => {
    clearTimers();
    dispatch({ type: 'SELECT_MODE', mode });
  }, [clearTimers]);

  const handleSelectOption = useCallback((optionId: string) => {
    dispatch({ type: 'SELECT_OPTION', optionId });
  }, []);

  const handleSubmitAnswer = useCallback(() => {
    if (!state.selectedOptionId || state.isAnswered) return;
    const currentQuestion = state.questions[state.currentQuestionIndex];
    const isCorrect = state.selectedOptionId === currentQuestion.correctOptionId;
    const newCombo = isCorrect ? state.currentCombo + 1 : 0;
    if (isCorrect) {
      if (newCombo >= 5) playComboSound(newCombo);
      else playCorrectSound();
    } else {
      playWrongSound();
    }
    dispatch({ type: 'SUBMIT_ANSWER' });
  }, [state]);

  const handleNextQuestion = useCallback(() => {
    dispatch({ type: 'NEXT_QUESTION' });
  }, []);

  const handlePause = useCallback(() => {
    clearTimers();
    dispatch({ type: 'PAUSE' });
  }, [clearTimers]);

  const handleResume = useCallback(() => {
    dispatch({ type: 'RESUME' });
  }, []);

  const handleReset = useCallback(() => {
    clearTimers();
    hasHandledResult.current = false;
    dispatch({ type: 'RESET' });
  }, [clearTimers]);

  const config = state.mode ? BATTLE_MODE_CONFIGS[state.mode] : null;
  const isGameEndNext = state.isAnswered && state.mode ? isGameOverCondition(state) : false;
  const xpAwarded = state.mode ? (useProgressionStore.getState().completionRecords[`battle:${state.mode}:${getTodayString()}`]?.xpAwarded ?? 0) : 0;

  return (
    <div className="page-enter min-h-full dark:bg-[#070b14] bg-slate-50 relative">

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      {state.phase === 'mode-select' && (
        <div className="relative overflow-hidden dark:bg-[#07080f] bg-gradient-to-br from-slate-900 via-orange-950 to-rose-950 bg-circuit-violet">
          <div className="absolute top-0 right-0 w-[400px] h-[400px] dark:bg-orange-600/8 bg-orange-600/20 rounded-full blur-[80px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent dark:to-[#070b14] to-slate-50 pointer-events-none" />
          <div className="relative max-w-4xl mx-auto px-6 pt-10 pb-8">
            <div className="inline-flex items-center gap-2 dark:bg-orange-500/10 bg-orange-500/15 dark:border-orange-400/20 border-orange-400/30 dark:text-orange-300 text-orange-700 text-xs font-semibold px-4 py-1.5 rounded-full mb-6 tracking-wide border">
              <Swords size={12} />
              BATTLE MODE · זירת הקרב
            </div>
            <h1 className="text-4xl sm:text-5xl font-black text-white leading-none tracking-tight mb-3">
              IT Knowledge
              <span className="text-orange-400" style={{ textShadow: '0 0 24px rgba(251,146,60,0.5)' }}> Battle</span>
            </h1>
            <p className="dark:text-slate-400 text-slate-300 text-lg max-w-xl">
              בחר מצב משחק ובחן את הידע שלך — קומבו, ניקוד ושיאים אישיים
            </p>
          </div>
        </div>
      )}

      {/* ── Countdown ─────────────────────────────────────────────────────── */}
      {state.phase === 'countdown' && (
        <div className="fixed inset-0 dark:bg-[#070b14]/95 bg-slate-900/95 flex items-center justify-center z-50">
          <CountdownView value={state.countdownValue} />
        </div>
      )}

      {/* ── Main content ──────────────────────────────────────────────────── */}
      <div className="max-w-4xl mx-auto px-6 py-8">

        {/* Mode select */}
        {state.phase === 'mode-select' && (
          <div>
            <div className="mb-5">
              <h2 className="text-xs font-semibold dark:text-slate-500 text-slate-400 uppercase tracking-widest mb-1">בחר מצב משחק</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
              {(['speed', 'survival', 'expert', 'practice'] as BattleMode[]).map(mode => (
                <ModeCard
                  key={mode}
                  mode={mode}
                  highScore={highScores[mode]?.score}
                  onSelect={() => handleSelectMode(mode)}
                />
              ))}
            </div>
            <div className="flex justify-center">
              <Button variant="ghost" onClick={() => navigate('/play')} className="gap-2">
                <ArrowRight size={15} />
                חזור לתפריט משחקים
              </Button>
            </div>
          </div>
        )}

        {/* Playing */}
        {(state.phase === 'playing' || state.phase === 'paused') && config && (
          <div className="max-w-2xl mx-auto relative">
            <GameHeader
              mode={state.mode!}
              score={state.score}
              lives={state.lives}
              timeRemaining={state.timeRemaining}
              currentCombo={state.currentCombo}
              onPause={handlePause}
              questionIndex={state.currentQuestionIndex}
              totalQuestions={config.questionCount}
            />

            <QuestionCard
              question={state.questions[state.currentQuestionIndex]}
              selectedOptionId={state.selectedOptionId}
              isAnswered={state.isAnswered}
              onSelect={handleSelectOption}
            />

            {/* Action buttons */}
            <div className="flex gap-3 mt-5">
              {!state.isAnswered ? (
                <button
                  onClick={handleSubmitAnswer}
                  disabled={!state.selectedOptionId}
                  className="flex-1 py-3 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-300 text-sm font-bold hover:bg-blue-600/30 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  אמת תשובה
                </button>
              ) : (
                <button
                  onClick={isGameEndNext ? () => dispatch({ type: 'NEXT_QUESTION' }) : handleNextQuestion}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-violet-600/20 border border-violet-500/30 text-violet-300 text-sm font-bold hover:bg-violet-600/30 transition-colors"
                >
                  {isGameEndNext ? (
                    <><Trophy size={15} /> ראה תוצאות</>
                  ) : (
                    <><ChevronRight size={15} /> שאלה הבאה</>
                  )}
                </button>
              )}
            </div>

            {/* Pause overlay */}
            {state.phase === 'paused' && (
              <div className="fixed inset-0 dark:bg-[#070b14]/90 bg-slate-900/90 flex flex-col items-center justify-center z-40 gap-6">
                <h2 className="text-3xl font-black text-white">משחק מושהה</h2>
                <p className="text-slate-400">ניקוד נוכחי: <span className="text-white font-bold">{state.score.toLocaleString()}</span></p>
                <div className="flex flex-col gap-3 w-56">
                  <button
                    onClick={handleResume}
                    className="flex items-center justify-center gap-2 py-3 rounded-xl bg-violet-600/20 border border-violet-500/30 text-violet-300 font-bold hover:bg-violet-600/30 transition-colors"
                  >
                    <Play size={16} />
                    המשך
                  </button>
                  <button
                    onClick={handleReset}
                    className="flex items-center justify-center gap-2 py-3 rounded-xl bg-white/[0.04] border border-white/[0.08] text-slate-400 font-bold hover:bg-white/[0.08] transition-colors"
                  >
                    <RotateCcw size={16} />
                    חזור לתפריט
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Result */}
        {state.phase === 'result' && (
          <ResultView
            state={state}
            xpAwarded={xpAwarded}
            isNewHighScore={!!(state.mode && highScores[state.mode]?.score === state.score && state.score > 0)}
            onReview={() => dispatch({ type: 'SHOW_REVIEW' })}
            onPlayAgain={() => handleSelectMode(state.mode!)}
            onExit={handleReset}
          />
        )}

        {/* Review */}
        {state.phase === 'review' && (
          <ReviewView
            mistakes={state.mistakes}
            onBack={() => dispatch({ type: 'BACK_TO_RESULT' })}
          />
        )}
      </div>
    </div>
  );
}
