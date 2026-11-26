import React, { useState } from 'react';
import { Outlet, useLocation, NavLink, useNavigate } from 'react-router-dom';
import { Menu, ChevronRight, Search, Sparkles, Wand2, Settings } from 'lucide-react';
import Sidebar, { navItems } from './Sidebar';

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
 * Floating Claymorphism Layout shell for authenticated dashboard views.
 */
export function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const getBreadcrumbs = () => {
    const path = location.pathname;
    const segments = path.split('/').filter(Boolean);

    if (segments.length === 0 || path === '/dashboard') {
      return [{ name: 'Dashboard', to: '/dashboard', isCurrent: true }];
    }

    const breadcrumbs = [{ name: 'Home', to: '/dashboard', isCurrent: false }];
    let currentPath = '';

    segments.forEach((segment, index) => {
      const decoded = decodeURIComponent(segment.replace(/-/g, ' '));
      currentPath += `/${segment}`;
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

  const filteredRoutes = quickQuery.trim()
    ? navItems.filter((item) =>
        item.label.toLowerCase().includes(quickQuery.trim().toLowerCase())
      )
    : [];

  const handleQuickJump = (e) => {
    e.preventDefault();
    if (filteredRoutes.length > 0) {
      navigate(filteredRoutes[0].to);
      setQuickQuery('');
      setSearchFocused(false);
    }
  };

  return (
    <div className="min-h-screen bg-clay-canvas flex">
      <a href="#main-content" className="skip-nav">
        Skip to main content
      </a>

      <Sidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed(!collapsed)}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />

      {/* Content wrapper offset for floating rail */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300
          ${collapsed ? 'md:ml-[108px]' : 'md:ml-[296px]'}`}
      >
        {/* Contextual Floating Top Header Bar */}
        <header className="sticky top-3 z-30 mx-4 sm:mx-6 mt-3">
          <div className="clay-surface-ivory rounded-full px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3">
            {/* Left: Mobile Menu + Breadcrumb Pills */}
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                onClick={() => setMobileOpen(true)}
                className="w-9 h-9 rounded-full clay-pill-ivory flex items-center justify-center text-clay-forest md:hidden flex-shrink-0"
                aria-label="Open sidebar"
              >
                <Menu className="w-4 h-4" />
              </button>

              <nav className="flex items-center gap-1.5 text-xs sm:text-sm overflow-hidden" aria-label="Breadcrumb">
                {breadcrumbs.map((crumb, index) => (
                  <React.Fragment key={crumb.to}>
                    {index > 0 && (
                      <ChevronRight className="w-3.5 h-3.5 text-clay-olive/70 flex-shrink-0" />
                    )}
                    {crumb.isCurrent ? (
                      <span className="clay-pill-sage px-3 py-1 text-xs font-bold text-clay-forest truncate">
                        {crumb.name}
                      </span>
                    ) : (
                      <NavLink
                        to={crumb.to}
                        className="px-2.5 py-1 rounded-full text-xs font-semibold text-clay-olive hover:text-clay-forest hover:bg-clay-ivoryDeep/60 transition-colors truncate"
                      >
                        {crumb.name}
                      </NavLink>
                    )}
                  </React.Fragment>
                ))}
              </nav>
            </div>

            {/* Center: Recessed Clay Quick-Search / Command Pill */}
            <form onSubmit={handleQuickJump} className="hidden lg:block relative w-72">
              <div className="clay-recessed-ivory rounded-full px-3.5 py-1.5 flex items-center gap-2">
                <Search className="w-3.5 h-3.5 text-clay-olive flex-shrink-0" />
                <input
                  type="text"
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 150)}
                  placeholder="Jump to workspace..."
                  aria-label="Quick workspace jump"
                  className="bg-transparent w-full text-xs font-medium text-clay-forest placeholder-clay-olive/70 focus:outline-none"
                />
              </div>
              {searchFocused && filteredRoutes.length > 0 && (
                <div className="absolute left-0 right-0 mt-2 clay-surface-ivory p-1.5 z-50">
                  {filteredRoutes.map((route) => {
                    const Icon = route.icon;
                    return (
                      <button
                        key={route.to}
                        type="button"
                        onMouseDown={() => {
                          navigate(route.to);
                          setQuickQuery('');
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-2xl text-xs font-bold text-clay-forest hover:bg-clay-sage/50 transition-colors text-left"
                      >
                        <Icon className="w-3.5 h-3.5 text-clay-terracotta" />
                        <span>{route.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </form>

            {/* Right: Quick-action circular clay buttons */}
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => navigate('/user-interaction')}
                className="w-9 h-9 rounded-full clay-pill-ivory flex items-center justify-center text-clay-forest"
                title="AI Academic Assistant"
                aria-label="Open AI Academic Assistant"
              >
                <Sparkles className="w-4 h-4 text-clay-terracotta" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/image-generation')}
                className="w-9 h-9 rounded-full clay-pill-ivory hidden sm:flex items-center justify-center text-clay-forest"
                title="Image Studio"
                aria-label="Open Image Studio"
              >
                <Wand2 className="w-4 h-4 text-clay-forest" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/settings')}
                className="w-9 h-9 rounded-full clay-pill-ivory flex items-center justify-center text-clay-olive hover:text-clay-forest"
                title="Settings"
                aria-label="Open Settings"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Scrollable page content (extra bottom padding on mobile for floating dock) */}
        <main id="main-content" className="flex-1 p-4 sm:p-6 lg:p-7 pb-24 md:pb-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
