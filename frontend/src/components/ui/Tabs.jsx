import React from 'react';

/**
 * Horizontal segmented clay pill bar.
 * Active tab pops outward as an inflated Sage or Terracotta clay pill.
 */
export function Tabs({ tabs, activeTab, onChange, className = '' }) {
  return (
    <div
      className={`clay-recessed-ivory p-1.5 inline-flex flex-wrap gap-1.5 ${className}`}
      role="tablist"
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold rounded-full
              transition-all duration-200
              ${
                isActive
                  ? 'clay-pill-sage text-clay-forest'
                  : 'text-clay-olive hover:text-clay-forest hover:bg-white/40'
              }`}
          >
            {Icon && <Icon className="w-4 h-4 flex-shrink-0" />}
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export default Tabs;
