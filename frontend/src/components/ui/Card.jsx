import React from 'react';

const paddings = {
  none: '',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-8',
};

const surfaces = {
  ivory: 'clay-surface-ivory',
  sage: 'clay-surface-sage',
  forest: 'clay-surface-forest',
};

/**
 * Tactile Claymorphism Card container with dual outer & inner shadows.
 */
export function Card({
  children,
  padding = 'md',
  surface = 'ivory',
  className = '',
  hoverable = false,
  ...props
}) {
  const surfaceClass = surfaces[surface] || surfaces.ivory;

  return (
    <div
      className={`
        ${surfaceClass}
        ${hoverable ? 'clay-surface-ivory-hover cursor-pointer' : ''}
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
    <div className={`pb-4 border-b border-clay-forest/10 ${className}`}>
      {children}
    </div>
  );
}

/** Title row with optional leading squircle icon badge. */
export function CardTitle({ children, icon: Icon, className = '' }) {
  return (
    <div className={`flex items-center gap-3.5 ${className}`}>
      {Icon && (
        <div className="w-11 h-11 clay-squircle-forest flex items-center justify-center flex-shrink-0">
          <Icon className="w-5 h-5 text-clay-sage" />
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
