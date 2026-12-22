export interface ChapterAccent {
  iconBg: string;
  iconText: string;
  activeBg: string;
  activeText: string;
  progressFrom: string;
  progressTo: string;
  dot: string;
  badge: string;
}

const ACCENT_PALETTE: ChapterAccent[] = [
  {
    iconBg: 'bg-blue-50 dark:bg-blue-950/50',
    iconText: 'text-blue-600 dark:text-blue-400',
    activeBg: 'bg-blue-50 dark:bg-blue-950/40',
    activeText: 'text-blue-700 dark:text-blue-300',
    progressFrom: 'from-blue-500',
    progressTo: 'to-indigo-500',
    dot: 'bg-blue-500',
    badge: 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300',
  },
  {
    iconBg: 'bg-sky-50 dark:bg-sky-950/50',
    iconText: 'text-sky-600 dark:text-sky-400',
    activeBg: 'bg-sky-50 dark:bg-sky-950/40',
    activeText: 'text-sky-700 dark:text-sky-300',
    progressFrom: 'from-sky-500',
    progressTo: 'to-cyan-500',
    dot: 'bg-sky-500',
    badge: 'bg-sky-100 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300',
  },
  {
    iconBg: 'bg-cyan-50 dark:bg-cyan-950/50',
    iconText: 'text-cyan-600 dark:text-cyan-400',
    activeBg: 'bg-cyan-50 dark:bg-cyan-950/40',
    activeText: 'text-cyan-700 dark:text-cyan-300',
    progressFrom: 'from-cyan-500',
    progressTo: 'to-teal-500',
    dot: 'bg-cyan-500',
    badge: 'bg-cyan-100 dark:bg-cyan-900/40 text-cyan-700 dark:text-cyan-300',
  },
  {
    iconBg: 'bg-violet-50 dark:bg-violet-950/50',
    iconText: 'text-violet-600 dark:text-violet-400',
    activeBg: 'bg-violet-50 dark:bg-violet-950/40',
    activeText: 'text-violet-700 dark:text-violet-300',
    progressFrom: 'from-violet-500',
    progressTo: 'to-purple-500',
    dot: 'bg-violet-500',
    badge: 'bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300',
  },
  {
    iconBg: 'bg-purple-50 dark:bg-purple-950/50',
    iconText: 'text-purple-600 dark:text-purple-400',
    activeBg: 'bg-purple-50 dark:bg-purple-950/40',
    activeText: 'text-purple-700 dark:text-purple-300',
    progressFrom: 'from-purple-500',
    progressTo: 'to-pink-500',
    dot: 'bg-purple-500',
    badge: 'bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300',
  },
  {
    iconBg: 'bg-indigo-50 dark:bg-indigo-950/50',
    iconText: 'text-indigo-600 dark:text-indigo-400',
    activeBg: 'bg-indigo-50 dark:bg-indigo-950/40',
    activeText: 'text-indigo-700 dark:text-indigo-300',
    progressFrom: 'from-indigo-500',
    progressTo: 'to-violet-500',
    dot: 'bg-indigo-500',
    badge: 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300',
  },
  {
    iconBg: 'bg-emerald-50 dark:bg-emerald-950/50',
    iconText: 'text-emerald-600 dark:text-emerald-400',
    activeBg: 'bg-emerald-50 dark:bg-emerald-950/40',
    activeText: 'text-emerald-700 dark:text-emerald-300',
    progressFrom: 'from-emerald-500',
    progressTo: 'to-teal-500',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300',
  },
  {
    iconBg: 'bg-rose-50 dark:bg-rose-950/50',
    iconText: 'text-rose-600 dark:text-rose-400',
    activeBg: 'bg-rose-50 dark:bg-rose-950/40',
    activeText: 'text-rose-700 dark:text-rose-300',
    progressFrom: 'from-rose-500',
    progressTo: 'to-pink-500',
    dot: 'bg-rose-500',
    badge: 'bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300',
  },
  {
    iconBg: 'bg-amber-50 dark:bg-amber-950/50',
    iconText: 'text-amber-600 dark:text-amber-400',
    activeBg: 'bg-amber-50 dark:bg-amber-950/40',
    activeText: 'text-amber-700 dark:text-amber-300',
    progressFrom: 'from-amber-500',
    progressTo: 'to-orange-500',
    dot: 'bg-amber-500',
    badge: 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300',
  },
  {
    iconBg: 'bg-teal-50 dark:bg-teal-950/50',
    iconText: 'text-teal-600 dark:text-teal-400',
    activeBg: 'bg-teal-50 dark:bg-teal-950/40',
    activeText: 'text-teal-700 dark:text-teal-300',
    progressFrom: 'from-teal-500',
    progressTo: 'to-emerald-500',
    dot: 'bg-teal-500',
    badge: 'bg-teal-100 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300',
  },
];

export function getChapterAccent(order: number): ChapterAccent {
  return ACCENT_PALETTE[(order - 1) % ACCENT_PALETTE.length];
}
