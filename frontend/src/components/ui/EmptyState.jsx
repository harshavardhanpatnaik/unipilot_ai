import React from 'react';
import { Inbox } from 'lucide-react';
import Button from './Button';

/**
 * Tactile Claymorphism EmptyState placeholder.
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
    <div className={`flex flex-col items-center justify-center py-14 px-6 text-center ${className}`}>
      <div className="w-16 h-16 clay-squircle-ivory flex items-center justify-center text-clay-olive mb-4">
        <Icon className="w-8 h-8" />
      </div>
      <h3 className="text-lg font-bold text-clay-forest mb-1.5">{title}</h3>
      {description && (
        <p className="text-sm text-clay-olive max-w-sm mb-6">{description}</p>
      )}
      {actionLabel && onAction && (
        <Button variant="primary" size="md" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export default EmptyState;
