import React from 'react';
import { Info, CheckCircle2, AlertTriangle, AlertCircle, X } from 'lucide-react';

const styles = {
  info: {
    container: 'clay-surface-ivory border-clay-forest/10',
    iconBg: 'clay-squircle-forest text-clay-sage',
    icon: Info,
    title: 'text-clay-forest',
    body: 'text-clay-olive',
  },
  success: {
    container: 'clay-surface-sage',
    iconBg: 'bg-clay-forest text-clay-ivory rounded-xl',
    icon: CheckCircle2,
    title: 'text-clay-forest',
    body: 'text-clay-forest/90',
  },
  warning: {
    container: 'clay-surface-ivory border-clay-terracotta/25',
    iconBg: 'bg-clay-terracotta text-clay-ivory rounded-xl',
    icon: AlertTriangle,
    title: 'text-clay-forest',
    body: 'text-clay-olive',
  },
  error: {
    container: 'clay-surface-ivory border-clay-terracotta/35',
    iconBg: 'bg-clay-terracottaDeep text-clay-ivory rounded-xl',
    icon: AlertCircle,
    title: 'text-clay-terracottaDeep',
    body: 'text-clay-forest',
  },
};

styles.danger = styles.error;

/**
 * Tactile Claymorphism Alert / notification banner.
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
      className={`p-4 flex items-start gap-3.5 ${style.container} ${className}`}
      role="alert"
    >
      <div className={`w-9 h-9 flex items-center justify-center flex-shrink-0 ${style.iconBg}`}>
        <IconComponent className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0 pt-0.5">
        {title && <p className={`text-sm font-bold ${style.title}`}>{title}</p>}
        <div className={`text-xs ${title ? 'mt-0.5' : ''} ${style.body}`}>{children}</div>
      </div>
      {showDismiss && onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="w-7 h-7 rounded-full clay-pill-ivory flex items-center justify-center text-clay-olive hover:text-clay-forest flex-shrink-0"
          aria-label="Dismiss alert"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

export default Alert;
