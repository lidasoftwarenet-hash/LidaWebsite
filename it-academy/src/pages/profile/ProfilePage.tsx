import { useState } from 'react';
import { Trophy, Zap, BookOpen, Search, Briefcase, Star, Lock } from 'lucide-react';
import { useProgressionStore } from '../../store/progressionStore';
import { useLearningStore } from '../../store/learningStore';
import { useCurriculumStore } from '../../store/curriculumStore';
import { getRankForLevel, getXPProgressToNextLevel } from '../../data/progression/ranks';
import { ACHIEVEMENTS, getAchievementById } from '../../data/progression/achievements';
import { getChapterProgress } from '../../lib/progress';
import { getChapterAccent } from '../../lib/chapterColors';
import { Icon } from '../../lib/icons';
import type { AchievementCategory } from '../../types/progression';

const SKILL_TIERS: { label: string; chapterIds: string[] }[] = [
  { label: 'שכבת בסיס', chapterIds: ['modern-hardware', 'windows-troubleshooting', 'networking'] },
  { label: 'שכבת ענן וזהות', chapterIds: ['active-directory', 'entra-id', 'microsoft-365'] },
  { label: 'שכבת ניהול', chapterIds: ['intune-autopilot', 'endpoint-security', 'rmm-powershell'] },
  { label: 'שכבת שליטה', chapterIds: ['practical-scenarios', 'macos-support'] },
];

const ACHIEVEMENT_CATEGORIES: { id: AchievementCategory | 'all'; label: string; icon: React.ReactNode }[] = [
  { id: 'all',              label: 'הכל',       icon: <Trophy size={13} /> },
  { id: 'learning',        label: 'למידה',      icon: <BookOpen size={13} /> },
  { id: 'troubleshooting', label: 'פתרון',      icon: <Search size={13} /> },
  { id: 'helpdesk',        label: 'Help Desk',   icon: <Briefcase size={13} /> },
  { id: 'mastery',         label: 'שליטה',      icon: <Star size={13} /> },
  { id: 'special',         label: 'מיוחד',      icon: <Zap size={13} /> },
];

function SkillNode({ chapterId }: { chapterId: string }) {
  const { curriculum } = useCurriculumStore();
  const { lessonStatuses } = useLearningStore();
  const chapter = curriculum.chapters.find(c => c.id === chapterId);
  if (!chapter) return null;

  const accent = getChapterAccent(chapter.order);
  const progress = getChapterProgress(chapter, lessonStatuses);
  const hasLessons = progress.total > 0;

  return (
    <div className="flex flex-col items-center gap-1.5 w-24">
      <div
        className={`w-14 h-14 rounded-2xl border flex items-center justify-center transition-all duration-200
          ${hasLessons && progress.percentage === 100
            ? `${accent.iconBg} border-transparent shadow-lg`
            : hasLessons
            ? `${accent.iconBg} border-transparent`
            : 'bg-white/[0.03] border-white/[0.06]'}`}
      >
        <Icon
          name={chapter.icon}
          size={22}
          className={hasLessons ? accent.iconText : 'text-slate-700'}
        />
      </div>
      {hasLessons ? (
        <div className="text-center">
          <div className="w-full h-1 bg-white/[0.06] rounded-full overflow-hidden mt-0.5">
            <div
              className={`h-full rounded-full`}
              style={{
                width: `${progress.percentage}%`,
                background: `linear-gradient(90deg, ${accent.progressFrom} 0%, ${accent.progressTo} 100%)`,
              }}
            />
          </div>
          <p className="text-[10px] text-slate-500 mt-0.5 font-mono">{progress.percentage}%</p>
        </div>
      ) : (
        <Lock size={10} className="text-slate-700" />
      )}
      <p className="text-[10px] text-slate-500 text-center leading-tight lg:line-clamp-2">{chapter.titleHe}</p>
    </div>
  );
}

function AchievementCard({ achievementId, unlocked }: { achievementId: string; unlocked: boolean }) {
  const achievement = getAchievementById(achievementId);
  if (!achievement) return null;

  if (!unlocked && achievement.secret) {
    return (
      <div className="relative bg-white/[0.02] border border-white/[0.05] rounded-xl p-3 flex items-start gap-2.5">
        <div className="w-9 h-9 rounded-lg bg-white/[0.04] border border-white/[0.06] flex items-center justify-center flex-shrink-0">
          <Lock size={14} className="text-slate-700" />
        </div>
        <div className="min-w-0">
          <p className="text-slate-600 font-semibold text-xs">הישג סודי</p>
          <p className="text-slate-700 text-[10px]">המשך לתרגל כדי לגלות</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative bg-white/[0.02] border rounded-xl p-3 flex items-start gap-2.5 transition-all duration-150
        ${unlocked
          ? 'border-white/[0.1] hover:border-white/[0.15]'
          : 'border-white/[0.04] max-lg:opacity-100 lg:opacity-50'}`}
    >
      <div
        className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 border
          ${unlocked ? 'bg-white/[0.06] border-white/[0.1]' : 'bg-white/[0.02] border-white/[0.04]'}`}
      >
        <Icon
          name={achievement.iconName}
          size={16}
          className={unlocked ? achievement.colorClass : 'text-slate-700'}
        />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-1">
          <p className={`font-bold text-xs leading-tight ${unlocked ? 'text-white' : 'text-slate-600'}`}>
            {achievement.titleHe}
          </p>
          <span className={`text-[10px] font-mono flex-shrink-0 ${unlocked ? 'text-amber-400' : 'text-slate-700'}`}>
            +{achievement.xpReward}
          </span>
        </div>
        <p className={`text-xs mt-0.5 leading-tight ${unlocked ? 'text-slate-400' : 'text-slate-400'}`}>
          {achievement.descriptionHe}
        </p>
      </div>
      {unlocked && (
        <div className="absolute top-2 left-2 w-1.5 h-1.5 rounded-full bg-emerald-500" />
      )}
    </div>
  );
}

export function ProfilePage() {
  const { totalXP, currentLevel, stats, unlockedAchievements } = useProgressionStore();
  const [activeCategory, setActiveCategory] = useState<AchievementCategory | 'all'>('all');

  const rank = getRankForLevel(currentLevel);
  const xpProgress = getXPProgressToNextLevel(totalXP);
  const unlockedIds = new Set(unlockedAchievements.map(a => a.achievementId));

  const filteredAchievements = ACHIEVEMENTS.filter(
    a => activeCategory === 'all' || a.category === activeCategory,
  );

  return (
    <div className="page-enter min-h-full dark:bg-[#070b14] bg-slate-50">

      {/* ── Hero ──────────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden dark:bg-[#08100e] bg-gradient-to-br from-slate-900 via-amber-950/60 to-orange-950/40">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-amber-600/8 rounded-full blur-[90px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-orange-600/6 rounded-full blur-[80px] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent dark:to-[#070b14] to-slate-50 pointer-events-none" />

        <div className="relative max-w-5xl mx-auto px-6 pt-10 pb-8">
          <div className="inline-flex items-center gap-2 bg-amber-500/10 border border-amber-400/20 text-amber-300 text-xs font-semibold px-4 py-1.5 rounded-full mb-6 tracking-wide">
            <Trophy size={12} />
            PROFILE · פרופיל
          </div>

          {/* Player card */}
          <div className="flex items-start gap-6">
            <div
              className="w-20 h-20 rounded-2xl border border-white/10 flex items-center justify-center flex-shrink-0 shadow-2xl"
              style={{
                background: `radial-gradient(circle at 50% 40%, ${rank.glowColor} 0%, rgba(0,0,0,0) 70%)`,
                boxShadow: `0 0 30px ${rank.glowColor}`,
              }}
            >
              <span className={`text-3xl font-black ${rank.colorClass}`}>{currentLevel}</span>
            </div>

            <div className="flex-1 min-w-0">
              <p className={`text-2xl font-black ${rank.colorClass} leading-tight`}>{rank.titleHe}</p>
              <p className="text-slate-500 text-sm font-mono mt-0.5">{rank.titleEn}</p>

              <div className="mt-3 max-w-sm">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-500">
                    {xpProgress.isMaxLevel ? 'רמה מקסימלית' : `רמה ${currentLevel + 1}`}
                  </span>
                  <span className="font-mono text-white font-semibold">{totalXP.toLocaleString()} XP</span>
                </div>
                <div className="h-2 bg-white/[0.06] rounded-full overflow-hidden border border-white/[0.04]">
                  {!xpProgress.isMaxLevel ? (
                    <div
                      className="h-full rounded-full transition-all duration-1000"
                      style={{
                        width: `${xpProgress.progressPercent}%`,
                        background: `linear-gradient(90deg, ${rank.glowColor}, rgba(255,255,255,0.5))`,
                      }}
                    />
                  ) : (
                    <div className="h-full w-full bg-gradient-to-r from-amber-500/60 to-yellow-400/60 rounded-full" />
                  )}
                </div>
                {!xpProgress.isMaxLevel && (
                  <p className="text-xs text-slate-600 mt-1 font-mono text-left">
                    {xpProgress.progressXP} / {xpProgress.nextLevelXP - xpProgress.currentLevelXP} XP
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-8 space-y-10">

        {/* ── Stats ─────────────────────────────────────────────────────── */}
        <section>
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">סטטיסטיקות</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'שיעורים',       value: stats.lessonsCompleted,              color: 'text-cyan-400',    icon: <BookOpen size={15} className="text-cyan-400" /> },
              { label: 'תרחישים',       value: stats.troubleshootingSessionsTotal,   color: 'text-violet-400',  icon: <Search size={15} className="text-violet-400" /> },
              { label: 'כרטיסי תמיכה', value: stats.helpdeskTicketsCorrect,         color: 'text-emerald-400', icon: <Briefcase size={15} className="text-emerald-400" /> },
              { label: 'הישגים',        value: unlockedAchievements.length,          color: 'text-amber-400',   icon: <Trophy size={15} className="text-amber-400" /> },
            ].map(item => (
              <div key={item.label} className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-4 text-center">
                <div className="flex justify-center mb-2">{item.icon}</div>
                <p className={`text-2xl font-black ${item.color}`}>{item.value}</p>
                <p className="text-xs text-slate-500 mt-0.5">{item.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Skill Tree ────────────────────────────────────────────────── */}
        <section>
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">עץ מיומנויות</h2>
          <div className="bg-white/[0.02] border border-white/[0.06] rounded-2xl p-6 space-y-8">
            {SKILL_TIERS.map(tier => (
              <div key={tier.label}>
                <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest mb-4 text-center">
                  {tier.label}
                </p>
                <div className="flex items-start justify-center gap-6 flex-wrap">
                  {tier.chapterIds.map(chapterId => (
                    <SkillNode key={chapterId} chapterId={chapterId} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Achievements ──────────────────────────────────────────────── */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest">
              הישגים ({unlockedAchievements.length}/{ACHIEVEMENTS.length})
            </h2>
          </div>

          <div className="flex gap-1.5 flex-wrap mb-5">
            {ACHIEVEMENT_CATEGORIES.map(cat => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 border
                  ${activeCategory === cat.id
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/25'
                    : 'bg-white/[0.04] text-slate-500 border-white/[0.06] hover:text-slate-300'}`}
              >
                {cat.icon}
                {cat.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filteredAchievements.map(achievement => (
              <AchievementCard
                key={achievement.id}
                achievementId={achievement.id}
                unlocked={unlockedIds.has(achievement.id)}
              />
            ))}
          </div>
        </section>

      </div>
    </div>
  );
}
