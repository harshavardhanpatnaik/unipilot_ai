import React from 'react';

const paddings = {
  none: '',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-8',
};

/**
 * Card container — cloud white surface with border and optional padding.
 * Includes hover lift and smooth transitions.
 */
export function Card({ children, padding = 'md', className = '', hoverable = false, ...props }) {
  return (
    <div
      className={`
        bg-cloud-white rounded-xl border border-cloud-border shadow-sm
        transition-all duration-200 ease-in-out
        focus:outline-none focus:ring-2 focus:ring-info focus:ring-offset-2
        ${hoverable ? 'hover:shadow-lg hover:-translate-y-1 focus:ring-cobalt-800' : ''}
        ${paddings[padding]} ${className}
      `}
      {...props}
    >
      {children}
    </div>
  );
}

/** Semantic header section inside a Card. */
export function CardHeader({ children, className = '' }) {
  return (
    <div className={`pb-4 border-b border-cloud-border ${className}`}>
      {children}
    </div>
  );
}

/** Title row with optional leading icon badge. */
export function CardTitle({ children, icon: Icon, className = '' }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {Icon && (
        <div className="w-10 h-10 rounded-lg bg-cobalt-900 flex items-center justify-center text-white flex-shrink-0">
          <Icon className="w-5 h-5 text-tangerine-400" />
        </div>
      )}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/** Body section inside a Card, rendered below a CardHeader. */
export function CardContent({ children, className = '' }) {
  return <div className={`pt-4 ${className}`}>{children}</div>;
}

export default Card;