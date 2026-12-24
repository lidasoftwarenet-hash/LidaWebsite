import { useState, useRef } from 'react';
import { Upload, Trophy, Zap, Filter } from 'lucide-react';
import { ALL_SCENARIOS } from '../../../data/scenarios';
import { useTroubleshootingStore } from '../../../store/troubleshootingStore';
import { getDifficultyLabel, getDifficultyColor, getCategoryLabel } from '../../../lib/scenarioEngine';
import type { TroubleshootingScenario, Difficulty, ScenarioCategory } from '../../../types/troubleshooting';

interface ScenarioSelectorProps {
  onSelect: (scenario: TroubleshootingScenario) => void;
}

type DifficultyFilter = Difficulty | 'all';
type CategoryFilter = ScenarioCategory | 'all';

export function ScenarioSelector({ onSelect }: ScenarioSelectorProps) {
  const { highScores, customScenarios, addCustomScenario } = useTroubleshootingStore();
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [importStatus, setImportStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [importMessage, setImportMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const allScenarios = [...ALL_SCENARIOS, ...customScenarios];

  const filtered = allScenarios.filter(scenario => {
    if (difficultyFilter !== 'all' && scenario.difficulty !== difficultyFilter) return false;
    if (categoryFilter !== 'all' && scenario.category !== categoryFilter) return false;
    return true;
  });

  const categories = [...new Set(allScenarios.map(s => s.category))] as ScenarioCategory[];

  function handleImportClick() {
    setImportStatus('idle');
    fileInputRef.current?.click();
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const data = JSON.parse(content) as unknown;
        const scenarios = Array.isArray(data) ? data : [data];
        let count = 0;
        for (const scenario of scenarios) {
          const typed = scenario as Partial<TroubleshootingScenario>;
          if (typed.schemaVersion === 1 && typed.id && typed.titleHe && typed.actions) {
            addCustomScenario(typed as TroubleshootingScenario);
            count++;
          }
        }
        if (count > 0) {
          setImportStatus('success');
          setImportMessage(`יובאו ${count} תרחישים בהצלחה`);
        } else {
          setImportStatus('error');
          setImportMessage('לא נמצאו תרחישים תקינים בקובץ');
        }
      } catch {
        setImportStatus('error');
        setImportMessage('שגיאה בפענוח הקובץ — ודא שזהו JSON תקני');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  }

  return (
    <div className="min-h-full dark:bg-[#070b14] bg-slate-50 pb-16">

      {/* Header */}
      <div className="relative overflow-hidden dark:bg-[#07080f] bg-gradient-to-br from-slate-900 via-violet-950/30 to-slate-900">
        <div className="absolute inset-0 bg-circuit-violet opacity-20" />
        <div className="absolute top-0 right-0 w-72 h-72 bg-violet-600/8 rounded-full blur-[80px] pointer-events-none" />

        <div className="relative max-w-5xl mx-auto px-6 pt-8 pb-6">
          <div className="inline-flex items-center gap-2 bg-violet-500/10 border border-violet-400/20 text-violet-300 text-xs font-semibold px-4 py-1.5 rounded-full mb-4">
            <Zap size={12} />
            Troubleshooting Challenge
          </div>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-white mb-1">בחר תרחיש</h1>
              <p className="text-slate-400 text-sm">{allScenarios.length} תרחישים זמינים — 3 רמות קושי</p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <button
                onClick={handleImportClick}
                className="inline-flex items-center gap-2 px-4 py-2 bg-white/[0.05] hover:bg-white/[0.08] border border-white/[0.08] text-slate-300 text-xs font-semibold rounded-xl transition-colors"
              >
                <Upload size={13} />
                ייבא תרחישים JSON
              </button>
              {importStatus !== 'idle' && (
                <p className={`text-xs ${importStatus === 'success' ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {importMessage}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="max-w-5xl mx-auto px-6 py-6">

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <div className="flex items-center gap-1.5 text-slate-600">
            <Filter size={12} />
            <span className="text-xs font-medium">קושי:</span>
          </div>

          {(['all', 'easy', 'professional', 'expert'] as DifficultyFilter[]).map((level) => (
            <button
              key={level}
              onClick={() => setDifficultyFilter(level)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all ${
                difficultyFilter === level
                  ? level === 'all'
                    ? 'bg-white/[0.1] border-white/[0.2] text-white'
                    : level === 'easy'
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                    : level === 'professional'
                    ? 'bg-amber-500/15 border-amber-500/30 text-amber-400'
                    : 'bg-rose-500/15 border-rose-500/30 text-rose-400'
                  : 'bg-white/[0.02] border-white/[0.05] text-slate-500 hover:bg-white/[0.05]'
              }`}
            >
              {level === 'all' ? 'הכל' : getDifficultyLabel(level as Difficulty)}
            </button>
          ))}

          {categoryFilter !== 'all' && (
            <button
              onClick={() => setCategoryFilter('all')}
              className="text-xs font-medium text-violet-400 hover:text-violet-300 ml-2"
            >
              נקה קטגוריה ×
            </button>
          )}
        </div>

        {/* Category chips */}
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setCategoryFilter('all')}
            className={`text-xs px-3 py-1 rounded-lg border transition-all ${
              categoryFilter === 'all'
                ? 'bg-violet-500/15 border-violet-500/25 text-violet-400'
                : 'bg-white/[0.02] border-white/[0.05] text-slate-600 hover:bg-white/[0.04] hover:text-slate-500'
            }`}
          >
            כל הקטגוריות
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`text-xs px-3 py-1 rounded-lg border transition-all ${
                categoryFilter === cat
                  ? 'bg-violet-500/15 border-violet-500/25 text-violet-400'
                  : 'bg-white/[0.02] border-white/[0.05] text-slate-600 hover:bg-white/[0.04] hover:text-slate-500'
              }`}
            >
              {getCategoryLabel(cat)}
            </button>
          ))}
        </div>

        {/* Count */}
        <p className="text-xs text-slate-600 mb-4">
          מציג {filtered.length} מתוך {allScenarios.length} תרחישים
        </p>

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((scenario) => {
            const highScore = highScores[scenario.id];
            const isCustom = customScenarios.some(s => s.id === scenario.id);
            return (
              <ScenarioCard
                key={scenario.id}
                scenario={scenario}
                highScore={highScore}
                isCustom={isCustom}
                onSelect={() => onSelect(scenario)}
              />
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-16">
            <p className="text-slate-600 text-sm">אין תרחישים התואמים את הסינון שנבחר</p>
          </div>
        )}

      </div>
    </div>
  );
}

interface ScenarioCardProps {
  scenario: TroubleshootingScenario;
  highScore: number | undefined;
  isCustom: boolean;
  onSelect: () => void;
}

function ScenarioCard({ scenario, highScore, isCustom, onSelect }: ScenarioCardProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl dark:bg-white/[0.02] bg-white border dark:border-white/[0.06] border-slate-200 p-4 group transition-all duration-200 dark:hover:bg-white/[0.04] hover:shadow-md hover:border-violet-500/20">
      <div className="shimmer-effect absolute inset-0 pointer-events-none" />

      {/* Top row */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border ${getDifficultyColor(scenario.difficulty)}`}>
            {getDifficultyLabel(scenario.difficulty)}
          </span>
          <span className="text-[10px] text-slate-600 font-medium">
            {getCategoryLabel(scenario.category)}
          </span>
          {isCustom && (
            <span className="text-[10px] text-violet-400 bg-violet-500/10 border border-violet-500/20 px-1.5 py-0.5 rounded-md font-semibold">
              מיובא
            </span>
          )}
        </div>
        {highScore !== undefined && (
          <div className="flex items-center gap-1 text-amber-400 flex-shrink-0">
            <Trophy size={10} />
            <span className="text-[10px] font-bold">{highScore.toLocaleString()}</span>
          </div>
        )}
      </div>

      {/* Title */}
      <h3 className="font-bold text-white text-sm leading-snug mb-0.5">{scenario.titleHe}</h3>
      <p className="text-slate-600 text-[11px] font-mono mb-3">{scenario.titleEn}</p>

      {/* Ticket preview */}
      <p className="text-slate-500 text-xs leading-relaxed mb-4 line-clamp-2">{scenario.ticket.subject}</p>

      {/* Stats row */}
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-3 text-[10px] text-slate-700">
          <span>{scenario.actions.length} פעולות</span>
          <span>{scenario.diagnosisOptions.length} אפשרויות</span>
          <span className="text-amber-600">{scenario.scoring.basePoints.toLocaleString()} נק׳</span>
        </div>
      </div>

      {/* Play button */}
      <button
        onClick={onSelect}
        className="w-full py-2 bg-violet-600/80 hover:bg-violet-600 text-white text-xs font-bold rounded-xl transition-all group-hover:shadow-lg group-hover:shadow-violet-900/30 active:scale-[0.98]"
      >
        {highScore !== undefined ? 'שחק שוב' : 'שחק'}
      </button>
    </div>
  );
}
