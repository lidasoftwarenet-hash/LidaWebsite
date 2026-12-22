import type { Rank } from '../../types/progression';

export const RANKS: Rank[] = [
  { level: 1,  titleHe: 'חובב IT',                   titleEn: 'IT Enthusiast',                  minXP: 0,     colorClass: 'text-slate-400',   glowColor: 'rgba(148,163,184,0.35)', iconName: 'Monitor' },
  { level: 2,  titleHe: 'מתמחה טכנולוגי',            titleEn: 'Tech Trainee',                   minXP: 200,   colorClass: 'text-slate-300',   glowColor: 'rgba(203,213,225,0.35)', iconName: 'Monitor' },
  { level: 3,  titleHe: 'חניך IT',                    titleEn: 'IT Apprentice',                  minXP: 500,   colorClass: 'text-blue-400',    glowColor: 'rgba(96,165,250,0.35)',  iconName: 'Wrench' },
  { level: 4,  titleHe: 'אנליסט Help Desk',           titleEn: 'Help Desk Analyst',              minXP: 900,   colorClass: 'text-blue-300',    glowColor: 'rgba(147,197,253,0.35)', iconName: 'Headset' },
  { level: 5,  titleHe: 'טכנאי תמיכת שולחן עבודה',   titleEn: 'Desktop Support Technician',     minXP: 1400,  colorClass: 'text-cyan-400',    glowColor: 'rgba(34,211,238,0.35)',  iconName: 'Monitor' },
  { level: 6,  titleHe: 'טכנאי מערכות',              titleEn: 'Systems Technician',             minXP: 2000,  colorClass: 'text-cyan-300',    glowColor: 'rgba(103,232,249,0.35)', iconName: 'Server' },
  { level: 7,  titleHe: 'מומחה IT',                   titleEn: 'IT Specialist',                  minXP: 2800,  colorClass: 'text-teal-400',    glowColor: 'rgba(45,212,191,0.35)',  iconName: 'ShieldCheck' },
  { level: 8,  titleHe: 'מהנדס תמיכה בכיר',          titleEn: 'Senior Support Engineer',        minXP: 3700,  colorClass: 'text-emerald-400', glowColor: 'rgba(52,211,153,0.35)',  iconName: 'Settings' },
  { level: 9,  titleHe: 'מנהל מערכות IT',             titleEn: 'IT Systems Administrator',       minXP: 4700,  colorClass: 'text-green-400',   glowColor: 'rgba(74,222,128,0.35)',  iconName: 'Database' },
  { level: 10, titleHe: 'מומחה תשתיות ענן',           titleEn: 'Cloud Infrastructure Specialist', minXP: 5900, colorClass: 'text-violet-400',  glowColor: 'rgba(167,139,250,0.35)', iconName: 'CloudCog' },
  { level: 11, titleHe: 'מהנדס זהות וגישה',           titleEn: 'Identity & Access Engineer',     minXP: 7200,  colorClass: 'text-purple-400',  glowColor: 'rgba(192,132,252,0.35)', iconName: 'Key' },
  { level: 12, titleHe: 'מהנדס IT ארגוני',            titleEn: 'Enterprise IT Engineer',         minXP: 8700,  colorClass: 'text-amber-400',   glowColor: 'rgba(251,191,36,0.35)',  iconName: 'Building' },
  { level: 13, titleHe: 'ארכיטקט IT בכיר',            titleEn: 'Senior IT Architect',            minXP: 10200, colorClass: 'text-orange-400',  glowColor: 'rgba(251,146,60,0.35)',  iconName: 'Layers' },
  { level: 14, titleHe: 'מומחה אבטחת IT',             titleEn: 'IT Security Specialist',         minXP: 11800, colorClass: 'text-rose-400',    glowColor: 'rgba(251,113,133,0.35)', iconName: 'ShieldCheck' },
  { level: 15, titleHe: 'Master IT ארגוני',            titleEn: 'Enterprise IT Master',           minXP: 13500, colorClass: 'text-yellow-400',  glowColor: 'rgba(250,204,21,0.45)',  iconName: 'Star' },
];

export function getRankForLevel(level: number): Rank {
  return RANKS.find(r => r.level === level) ?? RANKS[0];
}

export function getRankForXP(totalXP: number): Rank {
  let currentRank = RANKS[0];
  for (const rank of RANKS) {
    if (totalXP >= rank.minXP) currentRank = rank;
    else break;
  }
  return currentRank;
}

export function getLevelForXP(totalXP: number): number {
  return getRankForXP(totalXP).level;
}

export function getXPProgressToNextLevel(totalXP: number): {
  currentLevelXP: number;
  nextLevelXP: number;
  progressXP: number;
  progressPercent: number;
  isMaxLevel: boolean;
} {
  const currentRank = getRankForXP(totalXP);
  const nextRank = RANKS.find(r => r.level === currentRank.level + 1);

  if (!nextRank) {
    return {
      currentLevelXP: currentRank.minXP,
      nextLevelXP: currentRank.minXP,
      progressXP: totalXP - currentRank.minXP,
      progressPercent: 100,
      isMaxLevel: true,
    };
  }

  const rangeXP = nextRank.minXP - currentRank.minXP;
  const progressXP = totalXP - currentRank.minXP;
  return {
    currentLevelXP: currentRank.minXP,
    nextLevelXP: nextRank.minXP,
    progressXP,
    progressPercent: Math.round((progressXP / rangeXP) * 100),
    isMaxLevel: false,
  };
}
