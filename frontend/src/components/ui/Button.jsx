import React from 'react';
import { Loader2 } from 'lucide-react';

const variants = {
  primary: {
    base: 'clay-pill-primary',
    focus: 'focus-visible:ring-2 focus-visible:ring-clay-terracotta focus-visible:ring-offset-2',
  },
  secondary: {
    base: 'clay-pill-forest',
    focus: 'focus-visible:ring-2 focus-visible:ring-clay-forest focus-visible:ring-offset-2',
  },
  sage: {
    base: 'clay-pill-sage',
    focus: 'focus-visible:ring-2 focus-visible:ring-clay-sageDeep focus-visible:ring-offset-2',
  },
  outline: {
    base: 'clay-pill-ivory text-clay-forest',
    focus: 'focus-visible:ring-2 focus-visible:ring-clay-terracotta focus-visible:ring-offset-2',
  },
  ghost: {
    base: 'rounded-full text-clay-olive hover:text-clay-forest hover:bg-clay-ivoryDeep/60 transition-all duration-200',
    focus: 'focus-visible:ring-2 focus-visible:ring-clay-terracotta focus-visible:ring-offset-2',
  },
  danger: {
    base: 'clay-pill-primary',
    focus: 'focus-visible:ring-2 focus-visible:ring-clay-terracottaDeep focus-visible:ring-offset-2',
  },
  success: {
    base: 'clay-pill-sage text-clay-forest font-bold',
    focus: 'focus-visible:ring-2 focus-visible:ring-clay-sageDeep focus-visible:ring-offset-2',
  },
  info: {
    base: 'clay-pill-forest',
    focus: 'focus-visible:ring-2 focus-visible:ring-clay-forest focus-visible:ring-offset-2',
  },
};

const sizes = {
  sm: 'px-3.5 py-1.5 text-xs gap-1.5 min-w-[68px]',
  md: 'px-5 py-2.5 text-sm gap-2 min-w-[88px]',
  lg: 'px-6 py-3 text-sm gap-2.5 min-w-[112px]',
};

/**
 * Reusable Claymorphism Button component with bubbly spring physics.
 * Variants: primary (terracotta), secondary (forest), sage, outline (ivory), ghost, danger, success, info.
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
        inline-flex items-center justify-center font-semibold rounded-full
        focus:outline-none ${variantStyles.focus}
        disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none
        ${variantStyles.base} ${sizes[size]} ${className}
      `}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin flex-shrink-0" />
      ) : Icon ? (
        <Icon className="w-4 h-4 flex-shrink-0" />
      ) : null}
      {children && <span>{children}</span>}
    </button>
  );
}

export default Button;
