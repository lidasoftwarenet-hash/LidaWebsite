import { Icon } from '../../lib/icons';
import { Button } from './Button';

interface EmptyStateProps {
  icon: string;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon, title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      <div className="w-14 h-14 rounded-2xl bg-stone-100 dark:bg-stone-800 flex items-center justify-center mb-4">
        <Icon name={icon} size={24} className="text-stone-400 dark:text-stone-500" />
      </div>
      <h3 className="text-base font-semibold text-stone-700 dark:text-stone-300 mb-1.5">{title}</h3>
      <p className="text-sm text-stone-500 dark:text-stone-400 max-w-xs leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <Button variant="primary" size="sm" className="mt-5" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
