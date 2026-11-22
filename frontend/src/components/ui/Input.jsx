import React, { forwardRef } from 'react';

/**
 * Accessible form input with label, optional leading icon, error, and helper text.
 * Includes enhanced focus states and smooth transitions.
 */
export const Input = forwardRef(function Input(
  { label, id, icon: Icon, error, helperText, className = '', ...props },
  ref,
) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="block text-xs font-semibold text-cobalt-900 mb-1.5">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-cobalt-400">
            <Icon className="w-4 h-4" />
          </div>
        )}
        <input
          ref={ref}
          id={id}
          className={`
            w-full ${Icon ? 'pl-9' : 'pl-3'} pr-3 py-2.5 text-sm bg-cloud-offwhite
            border rounded-lg text-cloud-text placeholder-cobalt-400
            focus:outline-none focus:ring-2 focus:ring-info focus:border-transparent
            transition-all duration-200 ease-in-out
            hover:border-cloud-border
            ${error ? 'border-tangerine-800 focus:ring-tangerine-800' : 'border-cloud-border'}
          `}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={
            error ? `${id}-error` : helperText ? `${id}-helper` : undefined
          }
          {...props}
        />
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-tangerine-800" role="alert">
          {error}
        </p>
      )}
      {helperText && !error && (
        <p id={`${id}-helper`} className="mt-1 text-xs text-cloud-text-secondary">
          {helperText}
        </p>
      )}
    </div>
  );
});

export default Input;