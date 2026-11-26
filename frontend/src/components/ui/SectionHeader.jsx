import React from 'react';

/**
 * SectionHeader - Consistent section title with optional description.
 */
export function SectionHeader({ title, description, className = '' }) {
  return (
    <div className={className}>
      <h2 className="text-lg font-bold text-clay-forest">
        {title}
      </h2>
      {description && (
        <p className="text-xs sm:text-sm text-clay-olive mt-0.5">
          {description}
        </p>
      )}
    </div>
  );
}

export default SectionHeader;
