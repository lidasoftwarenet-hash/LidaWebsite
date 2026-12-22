import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useProgressionStore } from '../../store/progressionStore';
import { getAchievementById } from '../../data/progression/achievements';
import { playAchievementSound } from '../../lib/sounds';
import { Icon } from '../../lib/icons';

const ICON_FALLBACKS: Record<string, string> = {
  GraduationCap: 'BookOpen',
  Search: 'BookOpen',
  Sparkles: 'Sparkles',
  Briefcase: 'BookOpen',
  Star: 'BookOpen',
  Dumbbell: 'Dumbbell',
  BarChart3: 'BarChart3',
  Layers: 'Layers',
  FileText: 'FileText',
  ShieldCheck: 'ShieldCheck',
  BookOpen: 'BookOpen',
};

function safeIconName(name: string): string {
  return ICON_FALLBACKS[name] ?? 'BookOpen';
}

export function AchievementUnlock() {
  const pendingAchievementIds = useProgressionStore(s => s.pendingAchievementIds);
  const pendingLevelUp = useProgressionStore(s => s.pendingLevelUp);
  const dismissAchievement = useProgressionStore(s => s.dismissAchievement);
  const [leaving, setLeaving] = useState(false);

  const currentAchievementId = pendingLevelUp === null ? pendingAchievementIds[0] : undefined;
  const achievement = currentAchievementId ? getAchievementById(currentAchievementId) : undefined;

  useEffect(() => {
    if (!achievement) {
      setLeaving(false);
      return;
    }
    playAchievementSound();
    setLeaving(false);
    const leaveTimer = setTimeout(() => setLeaving(true), 4500);
    const removeTimer = setTimeout(() => dismissAchievement(), 5000);
    return () => {
      clearTimeout(leaveTimer);
      clearTimeout(removeTimer);
    };
  }, [achievement, dismissAchievement]);

  if (!achievement) return null;

  return (
    <div
      className={`fixed bottom-6 right-6 z-40 w-80
        ${leaving ? 'animate-xp-toast-out' : 'animate-achievement-slide'}`}
    >
      <div className="bg-[#0d1424] border border-amber-500/30 rounded-2xl p-4 shadow-2xl shadow-black/50">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center flex-shrink-0">
            <Icon name={safeIconName(achievement.iconName)} size={20} className={achievement.colorClass} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-0.5">
              <span className="text-[10px] font-bold text-amber-400 uppercase tracking-widest">הישג חדש!</span>
              <span className="text-[10px] font-semibold text-amber-400/60">+{achievement.xpReward} XP</span>
            </div>
            <p className="text-white font-bold text-sm leading-tight">{achievement.titleHe}</p>
            <p className="text-slate-400 text-xs mt-0.5 leading-tight">{achievement.descriptionHe}</p>
          </div>
          <button
            onClick={() => { setLeaving(true); setTimeout(() => dismissAchievement(), 300); }}
            className="text-slate-600 hover:text-slate-400 transition-colors flex-shrink-0 p-0.5"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
