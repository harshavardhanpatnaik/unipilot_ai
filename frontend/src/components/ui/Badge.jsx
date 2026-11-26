import React from 'react';

const variants = {
  sage: 'bg-clay-sage/65 text-clay-forest border border-white/60 shadow-sm',
  terracotta: 'bg-clay-terracotta text-clay-ivory border border-white/30 shadow-sm',
  forest: 'bg-clay-forest text-clay-ivory border border-white/10 shadow-sm',
  ivory: 'bg-clay-ivoryDeep text-clay-forest border border-white/70',
  success: 'bg-clay-sage/80 text-clay-forest border border-white/60',
  warning: 'bg-clay-terracotta/20 text-clay-terracottaDeep border border-clay-terracotta/25',
  error: 'bg-clay-terracotta/20 text-clay-terracottaDeep border border-clay-terracotta/30',
  neutral: 'bg-clay-ivoryDeep text-clay-olive border border-white/60',
  info: 'bg-clay-sage/55 text-clay-forest border border-white/60',
};

// Backward-compatible aliases
variants.cobalt = variants.forest;
variants.tangerine = variants.terracotta;
variants.navy = variants.forest;
variants.purple = variants.terracotta;
variants.brown = variants.warning;

/**
 * Tactile Claymorphism pill badge.
 */
export function Badge({ variant = 'neutral', children, className = '', ...props }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap shrink-0 px-3 py-1 text-[11px] font-bold
        uppercase tracking-wider rounded-full
        ${variants[variant] || variants.neutral} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}

export default Badge;
