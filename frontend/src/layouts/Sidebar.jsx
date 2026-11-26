import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Compass,
  LayoutDashboard,
  GraduationCap,
  Headphones,
  MessageSquare,
  BookOpen,
  Settings,
  Wand2,
  ChevronLeft,
  ChevronRight,
  LogOut,
  User,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const navItems = [
  { to: '/dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { to: '/exam-rescue', label: 'Exam Rescue', shortLabel: 'Rescue', icon: GraduationCap },
  { to: '/lecture-to-learning', label: 'Lecture to Learning', shortLabel: 'Lectures', icon: Headphones },
  { to: '/user-interaction', label: 'AI Academic Assistant', shortLabel: 'Assistant', icon: MessageSquare },
  { to: '/image-generation', label: 'Image Studio', shortLabel: 'Studio', icon: Wand2 },
  { to: '/subjects', label: 'My Subjects', shortLabel: 'Subjects', icon: BookOpen },
  { to: '/settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

/**
 * Floating Clay Navigation Rail (Desktop) + Bottom Floating Dock & Drawer (Mobile).
 * 100% Pure Claymorphism Architecture.
 */
export function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }) {
  const { user, logout } = useAuth();

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-clay-forestDeep/45 backdrop-blur-sm md:hidden"
          onClick={onMobileClose}
          aria-hidden="true"
        />
      )}

      {/* Floating Detached Clay Rail (Desktop & Mobile Slide-over) */}
      <aside
        className={`fixed top-4 bottom-4 left-4 z-50 flex flex-col clay-surface-ivory
          rounded-[32px] transition-all duration-300
          ${collapsed ? 'w-[84px]' : 'w-[268px]'}
          ${mobileOpen ? 'translate-x-0' : '-translate-x-[calc(100%+2rem)] md:translate-x-0'}`}
        aria-label="Main Navigation"
      >
        {/* Top Brand Cluster */}
        <div className="p-4 flex items-center justify-between gap-2 border-b border-clay-forest/10">
          <NavLink
            to="/dashboard"
            onClick={onMobileClose}
            className="flex items-center gap-3 min-w-0 group"
          >
            <div className="w-11 h-11 rounded-2xl clay-squircle-forest flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
              <Compass className="w-5 h-5 text-clay-sage" />
            </div>
            {!collapsed && (
              <div className="truncate">
                <span className="font-display font-extrabold text-lg tracking-tight text-clay-forest">
                  UniPilot
                </span>
                <span className="font-display font-extrabold text-lg text-clay-terracotta ml-1">
                  AI
                </span>
              </div>
            )}
          </NavLink>

          <button
            onClick={onToggle}
            className="hidden md:flex w-8 h-8 rounded-full clay-pill-ivory items-center justify-center text-clay-olive hover:text-clay-forest flex-shrink-0"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Middle Navigation Pills */}
        <nav className="flex-1 py-4 px-3 space-y-2 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.to} className="group relative">
                <NavLink
                  to={item.to}
                  onClick={onMobileClose}
                  className={({ isActive }) =>
                    `relative flex items-center gap-3 px-2.5 py-2 rounded-full text-sm font-semibold transition-all duration-200
                    ${
                      isActive
                        ? 'clay-pill-sage text-clay-forest font-bold'
                        : 'text-clay-olive hover:text-clay-forest hover:bg-clay-ivoryDeep/55 clay-interactive'
                    }
                    ${collapsed ? 'justify-center px-2' : ''}`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={`w-9 h-9 rounded-2xl flex items-center justify-center flex-shrink-0 transition-all ${
                          isActive
                            ? 'clay-squircle-forest text-clay-sage'
                            : 'clay-squircle-ivory text-clay-olive group-hover:text-clay-forest'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      {!collapsed && (
                        <span className="truncate flex-1">{item.label}</span>
                      )}
                      {isActive && !collapsed && (
                        <span
                          className="w-2.5 h-2.5 rounded-full bg-clay-terracotta shadow-sm flex-shrink-0 mr-1"
                          aria-hidden="true"
                        />
                      )}
                      {collapsed && (
                        <div
                          className="absolute left-full ml-3 px-3 py-1.5 clay-surface-forest text-xs font-bold rounded-full
                            opacity-0 group-hover:opacity-100 transition-opacity duration-200
                            whitespace-nowrap z-50 pointer-events-none"
                        >
                          {item.label}
                        </div>
                      )}
                    </>
                  )}
                </NavLink>
              </div>
            );
          })}
        </nav>

        {/* Bottom User & Quick-Status Pod */}
        <div className="p-3 border-t border-clay-forest/10">
          <div className="clay-recessed-ivory p-2.5 rounded-2xl space-y-2">
            {!collapsed && (
              <div className="flex items-center justify-between px-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-clay-forest">
                  <span className="w-2 h-2 rounded-full bg-clay-terracotta animate-pulse" />
                  <Sparkles className="w-3 h-3 text-clay-terracotta" />
                  <span>Gemini Active</span>
                </span>
              </div>
            )}

            <div className={`flex items-center gap-2.5 ${collapsed ? 'justify-center flex-col' : ''}`}>
              <div className="w-9 h-9 rounded-2xl clay-pill-primary flex items-center justify-center text-clay-ivory text-xs font-extrabold flex-shrink-0">
                {user?.name ? user.name.charAt(0).toUpperCase() : <User className="w-4 h-4" />}
              </div>
              {!collapsed && (
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-clay-forest truncate">
                    {user?.name || 'Student'}
                  </p>
                  <p className="text-[11px] text-clay-olive truncate">{user?.email}</p>
                </div>
              )}
              <button
                onClick={logout}
                className="w-8 h-8 rounded-full clay-pill-ivory flex items-center justify-center text-clay-olive hover:text-clay-terracottaDeep flex-shrink-0"
                title="Log out"
                aria-label="Log out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Floating Dock */}
      <nav
        className="md:hidden fixed bottom-3 left-3 right-3 z-40 clay-surface-ivory rounded-full px-3 py-2 flex items-center justify-around"
        aria-label="Mobile Quick Navigation"
      >
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-2.5 py-1.5 rounded-full transition-all ${
                  isActive
                    ? 'clay-pill-sage text-clay-forest font-bold'
                    : 'text-clay-olive hover:text-clay-forest'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-bold">{item.shortLabel}</span>
            </NavLink>
          );
        })}
      </nav>
    </>
  );
}

export default Sidebar;
