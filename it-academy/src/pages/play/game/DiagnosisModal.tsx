import { useState, useEffect } from 'react';
import { X, AlertCircle, CheckCircle } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import type { TroubleshootingScenario } from '../../../types/troubleshooting';

interface DiagnosisModalProps {
  open: boolean;
  scenario: TroubleshootingScenario;
  wrongAttempts: number;
  onCorrect: () => void;
  onWrong: () => void;
  onClose: () => void;
}

export function DiagnosisModal({ open, scenario, wrongAttempts, onCorrect, onWrong, onClose }: DiagnosisModalProps) {
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [wrongFeedback, setWrongFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setSelectedOptionId(null);
      setWrongFeedback(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;

  function handleSubmit() {
    if (!selectedOptionId) return;
    const option = scenario.diagnosisOptions.find(o => o.id === selectedOptionId);
    if (!option) return;

    if (option.isCorrect) {
      onCorrect();
    } else {
      setWrongFeedback(option.feedbackHe);
      onWrong();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-xl bg-[#0d1120] border border-violet-500/20 rounded-2xl shadow-2xl shadow-black/50 overflow-hidden">
        {/* Ambient glow */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-violet-600/8 rounded-full blur-[60px] pointer-events-none" />

        {/* Header */}
        <div className="relative flex items-center justify-between px-6 py-4 border-b border-white/[0.06]">
          <div>
            <h2 className="text-base font-bold text-white">הגש אבחנה</h2>
            <p className="text-xs text-slate-500 mt-0.5">בחר את הסיבה השורשית לתקלה</p>
          </div>
          <div className="flex items-center gap-3">
            {wrongAttempts > 0 && (
              <span className="text-xs font-semibold text-rose-400 bg-rose-500/10 border border-rose-500/20 px-2.5 py-1 rounded-lg">
                {wrongAttempts} ניסיון{wrongAttempts === 1 ? '' : 'ות'} שגויים
              </span>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/[0.06] transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Options */}
        <div className="relative p-5 space-y-2.5 max-h-[60vh] overflow-y-auto">
          {scenario.diagnosisOptions.map((option) => {
            const isSelected = selectedOptionId === option.id;
            const isWrong = wrongFeedback !== null && isSelected;

            return (
              <div key={option.id}>
                <button
                  onClick={() => { setSelectedOptionId(option.id); setWrongFeedback(null); }}
                  className={`w-full text-right p-4 rounded-xl border transition-all duration-150 ${
                    isSelected && !isWrong
                      ? 'bg-violet-500/15 border-violet-500/40 text-white'
                      : isWrong
                      ? 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                      : 'bg-white/[0.02] border-white/[0.06] text-slate-300 hover:bg-white/[0.05] hover:border-white/[0.12]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 mt-0.5 transition-colors ${
                      isSelected && !isWrong
                        ? 'border-violet-400 bg-violet-400'
                        : isWrong
                        ? 'border-rose-400 bg-rose-400'
                        : 'border-slate-600'
                    }`} />
                    <span className="text-sm leading-relaxed">{option.textHe}</span>
                  </div>
                </button>

                {isWrong && wrongFeedback && (
                  <div className="flex items-start gap-2 mt-2 px-4 py-3 bg-rose-500/8 border border-rose-500/20 rounded-xl">
                    <AlertCircle size={14} className="text-rose-400 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-rose-300 leading-relaxed">{wrongFeedback}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="relative flex items-center justify-between gap-3 px-5 pb-5">
          <Button variant="ghost" size="sm" onClick={onClose} className="text-slate-500">
            ביטול
          </Button>
          <button
            onClick={handleSubmit}
            disabled={!selectedOptionId}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-xl transition-colors active:scale-[0.97]"
          >
            <CheckCircle size={15} />
            הגש אבחנה
          </button>
        </div>
      </div>
    </div>
  );
}
