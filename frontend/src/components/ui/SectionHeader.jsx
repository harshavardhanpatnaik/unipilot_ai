import React from 'react';

/**
 * SectionHeader - Consistent section title with optional description.
 * Used within pages to divide content into logical sections.
 */
export function SectionHeader({ title, description, className = '' }) {
  return (
    <div className={className}>
      <h2 className="text-lg font-semibold text-cobalt-950">
        {title}
      </h2>
      {description && (
        <p className="text-sm text-content-secondary mt-1">
          {description}
        </p>
      )}
    </div>
  );
}

export default SectionHeader;