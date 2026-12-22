interface ProgressBarProps {
  percentage: number;
  className?: string;
  size?: 'sm' | 'md';
  accentFrom?: string;
  accentTo?: string;
}

export function ProgressBar({ percentage, className = '', size = 'sm', accentFrom, accentTo }: ProgressBarProps) {
  const height = size === 'sm' ? 'h-1.5' : 'h-2';
  const gradientClass = accentFrom && accentTo
    ? `bg-gradient-to-r ${accentFrom} ${accentTo}`
    : 'bg-gradient-to-r from-blue-500 to-indigo-500';

  return (
    <div className={`w-full bg-stone-100 dark:bg-stone-800 rounded-full overflow-hidden ${height} ${className}`}>
      <div
        className={`h-full rounded-full animate-progress ${gradientClass}`}
        style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
      />
    </div>
  );
}
