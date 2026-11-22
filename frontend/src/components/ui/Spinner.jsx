import React from 'react';
import { Loader2 } from 'lucide-react';

const sizeClasses = {
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-8 h-8',
};

/** Inline loading spinner. */
export function Spinner({ size = 'md', className = '', label = 'Loading...' }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 ${className}`} role="status">
      <Loader2 className={`animate-spin text-tangerine-600 ${sizeClasses[size]}`} />
      {label && <p className="text-xs font-medium text-content-secondary">{label}</p>}
      <span className="sr-only">Loading</span>
    </div>
  );
}

/** Full-page centered spinner for route-level loading states. */
export function PageSpinner({ label = 'Loading...' }) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <Spinner size="lg" label={label} />
    </div>
  );
}

export default Spinner;

