import type { ReactNode } from 'react';
import type { LessonStatus } from '../../types/curriculum';
import type { ContentAvailabilityInfo } from '../../lib/contentAvailability';
import { buildContentTooltip } from '../../lib/contentAvailability';

interface BadgeProps {
  children: ReactNode;
  variant?: 'default' | 'blue' | 'green' | 'amber' | 'red' | 'purple';
  className?: string;
}

const variantClasses: Record<string, string> = {
  default: 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400',
  blue: 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300',
  green: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300',
  amber: 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300',
  red: 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300',
  purple: 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300',
};

export function Badge({ children, variant = 'default', className = '' }: BadgeProps) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium ${variantClasses[variant]} ${className}`}>
      {children}
    </span>
  );
}

const STATUS_CONFIG: Record<LessonStatus, { label: string; variant: BadgeProps['variant'] }> = {
  'not-started': { label: 'לא התחיל', variant: 'default' },
  'in-progress': { label: 'בתהליך', variant: 'blue' },
  'completed': { label: 'הושלם', variant: 'green' },
  'needs-review': { label: 'לסקירה', variant: 'amber' },
};

export function StatusBadge({ status }: { status: LessonStatus }) {
  const config = STATUS_CONFIG[status];
  return <Badge variant={config.variant}>{config.label}</Badge>;
}

const CONTENT_DOT_COLOR: Record<ContentAvailabilityInfo['availability'], string> = {
  full: 'bg-emerald-500',
  partial: 'bg-amber-400',
  none: 'bg-slate-400',
};

export function ContentAvailabilityDot({ availability, populatedCount, totalCount }: ContentAvailabilityInfo) {
  return (
    <span
      className={`w-2 h-2 rounded-full flex-shrink-0 ${CONTENT_DOT_COLOR[availability]}`}
      title={buildContentTooltip({ availability, populatedCount, totalCount })}
    />
  );
}
