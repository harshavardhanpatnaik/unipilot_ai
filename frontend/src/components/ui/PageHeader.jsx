import React from 'react';
import { Badge } from './Badge';

/**
 * PageHeader - Premium academic page header.
 * Provides consistent visual hierarchy across all pages.
 */
export function PageHeader({
  title,
  subtitle,
  icon: Icon,
  badge,
  badgeVariant = 'navy',
  action,
  actionLabel,
  onAction,
  className = '',
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          {Icon && (
            <div className="w-12 h-12 rounded-xl bg-cobalt-900 flex items-center justify-center text-white flex-shrink-0">
              <Icon className="w-6 h-6" />
            </div>
          )}
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-cobalt-950 leading-none">{title}</h1>
              {badge && <Badge variant={badgeVariant}>{badge}</Badge>}
            </div>
            {subtitle && (
              <p className="text-sm text-content-secondary mt-1">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {actionLabel && onAction && (
          <button
            onClick={onAction}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-tangerine-600 border border-transparent rounded-lg hover:bg-tangerine-800 focus:ring-2 focus:ring-tangerine-600 focus:ring-offset-2 transition-colors"
          >
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}

export default PageHeader;