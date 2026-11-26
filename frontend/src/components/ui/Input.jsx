import React, { forwardRef } from 'react';

/**
 * Accessible debossed Claymorphism form input with label, leading icon, error, and helper text.
 */
export const Input = forwardRef(function Input(
  { label, id, icon: Icon, error, helperText, className = '', ...props },
  ref,
) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="block text-xs font-bold text-clay-forest mb-1.5 tracking-wide">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-clay-olive">
            <Icon className="w-4 h-4" />
          </div>
        )}
        <input
          ref={ref}
          id={id}
          className={`
            w-full ${Icon ? 'pl-10' : 'pl-4'} pr-4 py-2.5 text-sm clay-recessed-ivory
            text-clay-forest placeholder-clay-olive/70
            ${error ? 'ring-2 ring-clay-terracotta' : ''}
          `}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={
            error ? `${id}-error` : helperText ? `${id}-helper` : undefined
          }
          {...props}
        />
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-semibold text-clay-terracottaDeep" role="alert">
          {error}
        </p>
      )}
      {helperText && !error && (
        <p id={`${id}-helper`} className="mt-1.5 text-xs text-clay-olive">
          {helperText}
        </p>
      )}
    </div>
  );
});

export default Input;
