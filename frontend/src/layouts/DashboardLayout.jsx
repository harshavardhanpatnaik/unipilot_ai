import React, { useState } from 'react';
import { Outlet, useLocation,NavLink } from 'react-router-dom';
import { Menu, Home, ChevronRight } from 'lucide-react';
import Sidebar from './Sidebar';

const routeLabels = {
  '/dashboard': 'Dashboard',
  '/exam-rescue': 'Exam Rescue',
  '/lecture-to-learning': 'Lecture to Learning',
  '/user-interaction': 'AI Assistant',
  '/subjects': 'My Subjects',
  '/settings': 'Settings',
  '/image-generation': 'Image Studio',
};

/**
 * Layout shell for authenticated dashboard views.
 * Cobalt Blue × Tangerine × Cloud White design system.
 */
export function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  // Build breadcrumbs from current path
  const getBreadcrumbs = () => {
    const path = location.pathname;
    const segments = path.split('/').filter(Boolean);

    if (segments.length === 0 || path === '/dashboard') {
      return [{ name: 'Dashboard', to: '/dashboard' }];
    }

    const breadcrumbs = [{ name: 'Home', to: '/dashboard' }];
    let currentPath = '';

    segments.forEach((segment, index) => {
      const decoded = decodeURIComponent(segment.replace(/-/g, ' '));
      currentPath += `/${segment}`;

      // Find matching label
      const label = Object.entries(routeLabels).find(([to]) => to === currentPath)?.[1] || decoded;

      breadcrumbs.push({
        name: label,
        to: currentPath,
        isCurrent: index === segments.length - 1,
      });
    });

    return breadcrumbs;
  };

  const breadcrumbs = getBreadcrumbs();

  return (
    <div className="min-h-screen bg-cloud-offwhite flex">
      {/* Skip-to-content accessibility link */}
      <a href="#main-content" className="sr-only focus:not:sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50
            focus:px-4 focus:py-2 focus:bg-info focus:text-white
            focus:rounded-lg focus:text-sm focus:font-medium">
        Skip to main content
      </a>

      {/* Sidebar navigation */}
      <Sidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed(!collapsed)}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />

      {/* Content wrapper */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200
          ${collapsed ? 'md:ml-16' : 'md:ml-64'}`}
      >
        {/* Top bar with breadcrumbs */}
        <header className="h-16 bg-cloud-white border-b border-cloud-border flex items-center px-4 sm:px-6 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="p-2 text-cobalt-700 hover:text-cobalt-950 rounded-lg hover:bg-cloud-offwhite transition-colors focus-visible:ring-2 focus-visible:ring-tangerine-600 focus-visible:ring-offset-2 md:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>

          {/* Breadcrumbs */}
          <nav className="flex-1 flex items-center gap-2 text-sm overflow-hidden">
            {breadcrumbs.map((crumb, index, arr) => (
              <React.Fragment key={crumb.to}>
                {index > 0 && (
                  <ChevronRight className="w-3 h-3 text-cobalt-400 flex-shrink-0" />
                )}
                {crumb.isCurrent ? (
                  <span className="text-cobalt-600 font-medium truncate">
                    {crumb.name}
                  </span>
                ) : (
                  <NavLink
                    to={crumb.to}
                    className="text-cobalt-500 hover:text-cobalt-950 hover:bg-cloud-offwhite px-1.5 py-0.5 rounded transition-colors truncate"
                  >
                    {crumb.name}
                  </NavLink>
                )}
              </React.Fragment>
            ))}
          </nav>

          {/* Status indicator */}
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider rounded bg-tangerine-100 text-tangerine-800">
              Academic AI Suite
            </span>
          </div>
        </header>

        {/* Scrollable page content */}
        <main id="main-content" className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;