import React from 'react';
import { Badge } from './Badge';

/**
 * PageHeader - Tactile Claymorphism page header with squircle icon well and optional action cluster.
 */
export function PageHeader({
  title,
  subtitle,
  icon: Icon,
  badge,
  badgeVariant = 'sage',
  action,
  actionLabel,
  onAction,
  className = '',
}) {
  return (
    <div className={`clay-surface-ivory p-5 sm:p-6 clay-reveal ${className}`}>
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          {Icon && (
            <div className="w-13 h-13 p-3 clay-squircle-forest flex items-center justify-center flex-shrink-0">
              <Icon className="w-6 h-6 text-clay-sage" />
            </div>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-extrabold text-clay-forest leading-tight truncate">
                {title}
              </h1>
              {badge && <Badge variant={badgeVariant}>{badge}</Badge>}
            </div>
            {subtitle && (
              <p className="text-xs sm:text-sm text-clay-olive mt-1">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {(action || (actionLabel && onAction)) && (
          <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
            {action}
            {actionLabel && onAction && (
              <button
                onClick={onAction}
                className="clay-pill-primary px-5 py-2.5 text-sm inline-flex items-center gap-2"
              >
                {actionLabel}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default PageHeader;
