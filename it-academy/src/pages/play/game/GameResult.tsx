import { Trophy, RotateCcw, List, Star, BookOpen, Shield, Lightbulb } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { getScoreLabel, getDifficultyLabel, getDifficultyColor, getCategoryLabel } from '../../../lib/scenarioEngine';
import type { GameSessionRecord, TroubleshootingScenario } from '../../../types/troubleshooting';

interface GameResultProps {
  sessionRecord: GameSessionRecord;
  scenario: TroubleshootingScenario;
  onReplay: () => void;
  onNewScenario: () => void;
}

function ScoreLabelColors(label: string): string {
  if (label === 'מומחה') return 'text-cyan-400 bg-cyan-500/10 border-cyan-500/25';
  if (label === 'מקצועי') return 'text-blue-400 bg-blue-500/10 border-blue-500/25';
  if (label === 'טוב') return 'text-amber-400 bg-amber-500/10 border-amber-500/25';
  return 'text-slate-400 bg-slate-500/10 border-slate-500/25';
}

function ScoreGlowColor(label: string): string {
  if (label === 'מומחה') return 'text-cyan-300';
  if (label === 'מקצועי') return 'text-blue-300';
  if (label === 'טוב') return 'text-amber-300';
  return 'text-slate-300';
}

export function GameResult({ sessionRecord, scenario, onReplay, onNewScenario }: GameResultProps) {
  const scoreLabel = getScoreLabel(sessionRecord.score, scenario);
  const labelColorClass = ScoreLabelColors(scoreLabel);
  const scoreColorClass = ScoreGlowColor(scoreLabel);

  const efficientSet = new Set(scenario.scoring.efficientActionIds);
  const usedActions = sessionRecord.actionsUsed.map(id => scenario.actions.find(a => a.id === id)).filter(Boolean);
  const efficientUsed = usedActions.filter(a => a && efficientSet.has(a.id)).length;
  const wastedUsed = usedActions.filter(a => a && !efficientSet.has(a.id)).length;

  const basePoints = scenario.scoring.basePoints;
  const firstTryBonus = sessionRecord.correctOnFirstTry ? 200 : 0;
  const maxPossible = basePoints + 200;

  return (
    <div className="page-enter min-h-full dark:bg-[#070b14] bg-slate-50 pb-16">

      {/* Score Hero */}
      <div className="relative overflow-hidden dark:bg-[#07080f] bg-gradient-to-br from-slate-900 via-violet-950/40 to-slate-900">
        <div className="absolute inset-0 bg-circuit-violet opacity-30" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-violet-600/8 rounded-full blur-[80px] pointer-events-none" />

        <div className="relative max-w-3xl mx-auto px-6 py-10 text-center">
          <div className="inline-flex items-center gap-2 bg-white/[0.05] text-slate-400 text-xs font-semibold px-4 py-1.5 rounded-full mb-6 border border-white/[0.06]">
            <Trophy size={12} />
            תוצאת משחק
          </div>

          <div className={`text-7xl sm:text-8xl font-black tracking-tight mb-3 ${scoreColorClass}`}>
            {sessionRecord.score.toLocaleString()}
          </div>

          <div className="flex items-center justify-center gap-3 mb-2">
            <span className={`text-sm font-bold px-4 py-1.5 rounded-xl border ${labelColorClass}`}>
              {scoreLabel}
            </span>
            <span className="text-slate-500 text-sm">
              מתוך {maxPossible.toLocaleString()} אפשריים
            </span>
          </div>

          <p className="text-slate-400 text-sm mt-4">{scenario.titleHe}</p>

          <div className="flex items-center justify-center gap-2 mt-2">
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg border ${getDifficultyColor(sessionRecord.difficulty)}`}>
              {getDifficultyLabel(sessionRecord.difficulty)}
            </span>
            <span className="text-xs text-slate-600">{getCategoryLabel(sessionRecord.category)}</span>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-6 py-8 space-y-6">

        {/* Performance Stats */}
        <div>
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3">ביצועים</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard
              label="פעולות שבוצעו"
              value={String(sessionRecord.actionsUsed.length)}
              sub={`מתוך ${scenario.actions.length} זמינות`}
              color="text-slate-300"
            />
            <StatCard
              label="פעולות יעילות"
              value={String(efficientUsed)}
              sub={`מתוך ${scenario.scoring.efficientActionIds.length} קריטיות`}
              color="text-cyan-400"
            />
            <StatCard
              label="פעולות מיותרות"
              value={String(wastedUsed)}
              sub={wastedUsed > 0 ? `−${wastedUsed * scenario.scoring.penaltyPerWastedAction} נקודות` : 'אין קנס'}
              color={wastedUsed > 0 ? 'text-rose-400' : 'text-emerald-400'}
            />
            <StatCard
              label="ניסיונות אבחנה"
              value={String(sessionRecord.diagnosisAttempts + 1)}
              sub={sessionRecord.correctOnFirstTry ? `+${firstTryBonus} בונוס` : 'ללא בונוס'}
              color={sessionRecord.correctOnFirstTry ? 'text-emerald-400' : 'text-amber-400'}
            />
          </div>
        </div>

        {/* Action Breakdown */}
        {sessionRecord.actionsUsed.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
              <List size={12} />
              פירוט פעולות
            </h3>
            <div className="dark:bg-white/[0.02] bg-white border dark:border-white/[0.05] border-slate-200 rounded-xl divide-y dark:divide-white/[0.04] divide-slate-100">
              {sessionRecord.actionsUsed.map((actionId) => {
                const action = scenario.actions.find(a => a.id === actionId);
                if (!action) return null;
                const isEfficient = efficientSet.has(actionId);
                const relevanceColors: Record<string, string> = {
                  critical: 'text-cyan-400',
                  helpful: 'text-blue-400',
                  neutral: 'text-slate-500',
                  misleading: 'text-rose-400',
                };
                const relevanceLabels: Record<string, string> = {
                  critical: 'קריטי',
                  helpful: 'מועיל',
                  neutral: 'ניטרלי',
                  misleading: 'מטעה',
                };
                return (
                  <div key={actionId} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${isEfficient ? 'bg-cyan-400' : 'bg-slate-600'}`} />
                      <span className="text-sm text-slate-300 truncate">{action.labelHe}</span>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`text-xs font-medium ${relevanceColors[action.relevance]}`}>
                        {relevanceLabels[action.relevance]}
                      </span>
                      {!isEfficient && (
                        <span className="text-xs text-rose-500">−{scenario.scoring.penaltyPerWastedAction}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Solution */}
        <div>
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
            <Shield size={12} />
            {scenario.solution.titleHe}
          </h3>
          <div className="dark:bg-white/[0.02] bg-white border dark:border-white/[0.05] border-slate-200 rounded-xl p-4">
            <ol className="space-y-2">
              {scenario.solution.stepsHe.map((step, index) => (
                <li key={index} className="flex items-start gap-3 text-sm text-slate-300">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-violet-500/15 text-violet-400 text-xs flex items-center justify-center font-bold mt-0.5">
                    {index + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Education */}
        <div>
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
            <BookOpen size={12} />
            מה למדנו
          </h3>
          <div className="dark:bg-white/[0.02] bg-white border dark:border-white/[0.05] border-slate-200 rounded-xl p-5 space-y-4">
            <p className="text-sm text-slate-300 leading-relaxed">{scenario.education.summaryHe}</p>

            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">מושגים מרכזיים</p>
              <ul className="space-y-1.5">
                {scenario.education.conceptsHe.map((concept, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm text-slate-400">
                    <Star size={10} className="text-cyan-500 flex-shrink-0 mt-1" />
                    {concept}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex items-start gap-3 p-3 bg-amber-500/5 border border-amber-500/15 rounded-xl">
              <Lightbulb size={14} className="text-amber-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-amber-400 mb-1">מניעה</p>
                <p className="text-xs text-amber-300/70 leading-relaxed">{scenario.education.preventionHe}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 pt-2">
          <Button
            variant="ghost"
            onClick={onNewScenario}
            className="flex-1 gap-2 justify-center dark:text-slate-300"
          >
            <List size={15} />
            תרחיש חדש
          </Button>
          <button
            onClick={onReplay}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold rounded-xl transition-colors active:scale-[0.97]"
          >
            <RotateCcw size={15} />
            שחק שוב
          </button>
        </div>

      </div>
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: string;
  sub: string;
  color: string;
}

function StatCard({ label, value, sub, color }: StatCardProps) {
  return (
    <div className="dark:bg-white/[0.02] bg-white border dark:border-white/[0.05] border-slate-200 rounded-xl p-4 text-center">
      <div className={`text-2xl font-black ${color}`}>{value}</div>
      <div className="text-xs font-semibold text-slate-400 mt-1">{label}</div>
      <div className="text-[11px] text-slate-600 mt-0.5">{sub}</div>
    </div>
  );
}
