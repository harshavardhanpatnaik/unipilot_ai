import React from 'react';
import { Info, CheckCircle2, AlertTriangle, AlertCircle, X } from 'lucide-react';

const styles = {
  info: {
    container: 'bg-cobalt-100/50 border-cobalt-400/40',
    icon: Info,
    iconColor: 'text-cobalt-700',
    title: 'text-cobalt-950',
    body: 'text-cobalt-800',
  },
  success: {
    container: 'bg-success/10 border-success/20',
    icon: CheckCircle2,
    iconColor: 'text-success',
    title: 'text-success',
    body: 'text-success',
  },
  warning: {
    container: 'bg-tangerine-100 border-tangerine-200',
    icon: AlertTriangle,
    iconColor: 'text-tangerine-800',
    title: 'text-tangerine-950',
    body: 'text-tangerine-950',
  },
  error: {
    container: 'bg-tangerine-100/40 border-tangerine-200/50',
    icon: AlertCircle,
    iconColor: 'text-tangerine-800',
    title: 'text-tangerine-950',
    body: 'text-tangerine-950',
  },
};

// Aliases for compatibility
styles.danger = styles.error;

/**
 * Alert / notification banner.
 * Uses tangerine for warning/error, cobalt for info, success for success messages.
 * Safely handles missing or unexpected variants without throwing runtime errors.
 */
export function Alert({
  variant = 'info',
  title,
  children,
  onDismiss,
  dismissible = false,
  className = '',
}) {
  const normalizedVariant = typeof variant === 'string' ? variant.toLowerCase() : 'info';
  const style = styles[normalizedVariant] || styles.error || styles.info;
  const IconComponent = style?.icon || AlertCircle;
  const showDismiss = Boolean(onDismiss || dismissible);

  return (
    <div
      className={`p-4 border rounded-lg flex items-start gap-3 ${style?.container || styles.info.container} ${className}`}
      role="alert"
    >
      <IconComponent className={`w-5 h-5 flex-shrink-0 mt-0.5 ${style?.iconColor || 'text-tangerine-800'}`} />
      <div className="flex-1 min-w-0">
        {title && <p className={`text-sm font-semibold ${style?.title || 'text-cobalt-950'}`}>{title}</p>}
        <div className={`text-xs ${title ? 'mt-1' : ''} ${style?.body || 'text-cobalt-800'}`}>{children}</div>
      </div>
      {showDismiss && onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="p-0.5 text-cobalt-400 hover:text-cobalt-700 rounded transition flex-shrink-0"
          aria-label="Dismiss alert"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

export default Alert;
