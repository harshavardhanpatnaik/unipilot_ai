import React from 'react';

/**
 * Horizontal tab bar.
 * Active tab gets tangerine bottom border; idle tabs use cobalt tones.
 */
export function Tabs({ tabs, activeTab, onChange, className = '' }) {
  return (
    <div className={`border-b border-cloud-border ${className}`} role="tablist">
      <nav className="flex gap-1 -mb-px">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium
                border-b-2 transition-colors
                ${
                  isActive
                    ? 'border-tangerine-600 text-tangerine-600'
                    : 'border-transparent text-cloud-text-secondary hover:text-cobalt-900 hover:border-cobalt-400'
                }`}
            >
              {Icon && <Icon className="w-4 h-4" />}
              {tab.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default Tabs;

