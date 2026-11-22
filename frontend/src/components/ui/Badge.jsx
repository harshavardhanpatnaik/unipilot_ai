import React from 'react';

const variants = {
  cobalt: 'bg-cobalt-50 text-cobalt-900',
  tangerine: 'bg-tangerine-50 text-tangerine-900',
  success: 'bg-success/10 text-success',
  warning: 'bg-tangerine-100 text-tangerine-900',
  error: 'bg-tangerine-100 text-tangerine-900',
  neutral: 'bg-cloud-offwhite text-cloud-text-secondary',
  info: 'bg-info/10 text-info',
};

// Backward-compatible aliases
variants.navy = variants.cobalt;
variants.purple = variants.tangerine;
variants.brown = variants.warning;

/**
 * Small informational badge.
 * Cobalt for structural labels, tangerine for AI/interactive, success/warning for status.
 */
export function Badge({ variant = 'neutral', children, className = '', ...props }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold
        uppercase tracking-wider rounded
        ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}

export default Badge;

