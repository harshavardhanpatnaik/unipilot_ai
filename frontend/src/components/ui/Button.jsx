import React from 'react';
import { Loader2 } from 'lucide-react';

const variants = {
  primary: {
    base: 'bg-tangerine-600 text-white shadow-sm hover:shadow-md active:shadow-sm',
    focus: 'focus:ring-tangerine-600 focus:ring-offset-2',
  },
  secondary: {
    base: 'bg-cobalt-900 text-white shadow-sm hover:shadow-md active:shadow-sm',
    focus: 'focus:ring-cobalt-800 focus:ring-offset-2',
  },
  outline: {
    base: 'border border-cloud-border bg-cloud-white text-cobalt-900 hover:bg-cloud-offwhite shadow-sm',
    focus: 'focus:ring-cobalt-400 focus:ring-offset-2',
  },
  ghost: {
    base: 'text-cobalt-700 hover:bg-cloud-offwhite hover:text-cobalt-900',
    focus: 'focus:ring-cobalt-400 focus:ring-offset-2',
  },
  danger: {
    base: 'bg-tangerine-800 text-white shadow-sm hover:shadow-md active:shadow-sm',
    focus: 'focus:ring-tangerine-800 focus:ring-offset-2',
  },
  success: {
    base: 'bg-success text-white shadow-sm hover:shadow-md active:shadow-sm hover:bg-success/90',
    focus: 'focus:ring-success focus:ring-offset-2',
  },
  info: {
    base: 'bg-info text-white shadow-sm hover:shadow-md active:shadow-sm hover:bg-info/90',
    focus: 'focus:ring-info focus:ring-offset-2',
  },
};

const sizes = {
  sm: 'px-3 py-1.5 text-xs gap-1.5 min-w-[64px]',
  md: 'px-4 py-2 text-sm gap-2 min-w-[80px]',
  lg: 'px-5 py-2.5 text-sm gap-2 min-w-[100px]',
};

/**
 * Reusable Button component with premium interactions.
 * Variants: primary (tangerine/AI), secondary (cobalt), outline, ghost, danger, success, info.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon: Icon,
  children,
  className = '',
  ...props
}) {
  const variantStyles = variants[variant] || variants.primary;

  return (
    <button
      disabled={disabled || loading}
      type={props.type || 'button'}
      className={`
        inline-flex items-center justify-center font-medium rounded-lg
        transition-all duration-200 ease-in-out
        focus:outline-none ${variantStyles.focus}
        disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:enabled:shadow-sm
        hover:scale-[1.02] active:scale-[0.98]
        ${variantStyles.base} ${sizes[size]} ${className}
      `}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : Icon ? (
        <Icon className="w-4 h-4 flex-shrink-0" />
      ) : null}
      {children && <span>{children}</span>}
    </button>
  );
}

export default Button;