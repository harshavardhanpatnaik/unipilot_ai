import React from 'react';
import { Inbox } from 'lucide-react';
import Button from './Button';

/**
 * Empty-state placeholder with icon, message, and optional CTA.
 * Used when a section has no data or a feature is not yet available.
 */
export function EmptyState({
  icon: Icon = Inbox,
  title = 'No data yet',
  description,
  actionLabel,
  onAction,
  className = '',
}) {
  return (
    <div className={`flex flex-col items-center justify-center py-16 px-6 text-center ${className}`}>
      <div className="w-16 h-16 rounded-2xl bg-surface-bg flex items-center justify-center text-navy-400 mb-4">
        <Icon className="w-8 h-8" />
      </div>
      <h3 className="text-base font-semibold text-navy-900 mb-1">{title}</h3>
      {description && (
        <p className="text-sm text-content-secondary max-w-sm mb-6">{description}</p>
      )}
      {actionLabel && onAction && (
        <Button variant="primary" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export default EmptyState;

