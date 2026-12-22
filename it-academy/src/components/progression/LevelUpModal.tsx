import { useEffect } from 'react';
import { ChevronRight } from 'lucide-react';
import { useProgressionStore } from '../../store/progressionStore';
import { getRankForLevel, getXPProgressToNextLevel } from '../../data/progression/ranks';
import { playLevelUpSound } from '../../lib/sounds';

const LEVEL_PARTICLES = [
  { top: '15%', left: '20%', delay: '0ms',   size: 6,  color: 'bg-cyan-400' },
  { top: '20%', left: '75%', delay: '100ms',  size: 8,  color: 'bg-amber-400' },
  { top: '70%', left: '15%', delay: '50ms',   size: 5,  color: 'bg-violet-400' },
  { top: '75%', left: '80%', delay: '150ms',  size: 7,  color: 'bg-emerald-400' },
  { top: '45%', left: '5%',  delay: '200ms',  size: 5,  color: 'bg-cyan-300' },
  { top: '50%', left: '92%', delay: '75ms',   size: 6,  color: 'bg-rose-400' },
  { top: '10%', left: '50%', delay: '125ms',  size: 4,  color: 'bg-blue-400' },
  { top: '85%', left: '50%', delay: '175ms',  size: 5,  color: 'bg-teal-400' },
];

export function LevelUpModal() {
  const pendingLevelUp = useProgressionStore(s => s.pendingLevelUp);
  const totalXP = useProgressionStore(s => s.totalXP);
  const dismissLevelUp = useProgressionStore(s => s.dismissLevelUp);

  useEffect(() => {
    if (pendingLevelUp !== null) {
      playLevelUpSound();
    }
  }, [pendingLevelUp]);

  if (pendingLevelUp === null) return null;

  const rank = getRankForLevel(pendingLevelUp);
  const xpProgress = getXPProgressToNextLevel(totalXP);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="relative w-full max-w-sm mx-6">
        {LEVEL_PARTICLES.map((p, i) => (
          <div
            key={i}
            className={`absolute rounded-full ${p.color} opacity-0`}
            style={{
              top: p.top,
              left: p.left,
              width: p.size,
              height: p.size,
              animation: `confetti-pop 0.8s ${p.delay} ease-out forwards`,
            }}
          />
        ))}

        <div className="relative bg-[#0a1020] border border-white/10 rounded-3xl p-8 text-center shadow-2xl shadow-black/60 animate-level-up-pop">
          <div className="absolute inset-0 rounded-3xl overflow-hidden pointer-events-none">
            <div
              className="absolute inset-0 opacity-20 blur-3xl rounded-3xl"
              style={{ background: `radial-gradient(circle at 50% 30%, ${rank.glowColor} 0%, transparent 70%)` }}
            />
          </div>

          <div className="relative">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">עלית רמה!</p>

            <div
              className="w-24 h-24 rounded-2xl mx-auto mb-5 flex items-center justify-center border border-white/10 shadow-2xl"
              style={{ background: `radial-gradient(circle, ${rank.glowColor} 0%, rgba(0,0,0,0) 70%)`, boxShadow: `0 0 40px ${rank.glowColor}` }}
            >
              <span className={`text-4xl font-black ${rank.colorClass}`}>{rank.level}</span>
            </div>

            <div className="mb-2">
              <p className={`text-2xl font-black ${rank.colorClass}`}>{rank.titleHe}</p>
              <p className="text-slate-500 text-sm font-mono mt-1">{rank.titleEn}</p>
            </div>

            <div className="mt-6 mb-6 bg-white/[0.04] rounded-xl p-3">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span>XP לרמה הבאה</span>
                <span className="font-mono">{totalXP.toLocaleString()} XP</span>
              </div>
              {!xpProgress.isMaxLevel ? (
                <>
                  <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-1000"
                      style={{
                        width: `${xpProgress.progressPercent}%`,
                        background: `linear-gradient(90deg, ${rank.glowColor}, rgba(255,255,255,0.4))`,
                      }}
                    />
                  </div>
                  <p className="text-xs text-slate-600 mt-1 text-left font-mono">
                    {xpProgress.progressXP} / {xpProgress.nextLevelXP - xpProgress.currentLevelXP} XP
                  </p>
                </>
              ) : (
                <p className="text-xs text-amber-400 font-semibold">רמה מקסימלית — הגעת לפסגה!</p>
              )}
            </div>

            <button
              onClick={dismissLevelUp}
              className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-white/[0.08] hover:bg-white/[0.12] text-white font-bold transition-all duration-150 border border-white/10"
            >
              המשך
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
