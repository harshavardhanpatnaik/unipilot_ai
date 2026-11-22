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
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/exam-rescue', label: 'Exam Rescue', icon: GraduationCap },
  { to: '/lecture-to-learning', label: 'Lecture to Learning', icon: Headphones },
  { to: '/user-interaction', label: 'AI Academic Assistant', icon: MessageSquare },
  { to: '/image-generation', label: 'Image Studio', icon: Wand2 },
  { to: '/subjects', label: 'My Subjects', icon: BookOpen },
  { to: '/settings', label: 'Settings', icon: Settings },
];

/**
 * Sidebar navigation component for authenticated layout.
 * Cobalt Blue × Tangerine × Cloud White design system.
 * Supports desktop collapsible state and mobile drawer with tooltips.
 */
export function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }) {
  const { user, logout } = useAuth();

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-cobalt-950/60 md:hidden"
          onClick={onMobileClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col bg-cobalt-950 text-white
          border-r border-cobalt-800 transition-all duration-200
          ${collapsed ? 'w-16' : 'w-64'}
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
        aria-label="Main Navigation"
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-cobalt-800">
          <NavLink to="/dashboard" className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-tangerine-600 flex items-center justify-center text-white shadow-sm flex-shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            {!collapsed && (
              <div className="truncate">
                <span className="font-bold text-base tracking-tight text-white">UniPilot</span>
                <span className="text-tangerine-400 font-semibold text-base ml-1">AI</span>
              </div>
            )}
          </NavLink>

          {/* Desktop collapse toggle */}
          <button
            onClick={onToggle}
            className="hidden md:flex p-1.5 text-cobalt-400 hover:text-white rounded-lg hover:bg-cobalt-900 transition-colors focus-visible:ring-2 focus-visible:ring-tangerine-600 focus-visible:ring-offset-2"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.to} className="group">
                <NavLink
                  to={item.to}
                  onClick={onMobileClose}
                  className={({ isActive }) =>
                    `relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors
                    ${
                      isActive
                        ? 'bg-tangerine-600 text-white'
                        : 'text-cobalt-400 hover:text-white hover:bg-cobalt-900'
                    }
                    ${collapsed ? 'justify-center' : ''}
                    focus-visible:ring-2 focus-visible:ring-tangerine-600 focus-visible:ring-offset-2`
                  }
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                  {collapsed && (
                    <div
                      className="absolute left-full ml-2 px-3 py-1.5 bg-cobalt-950 text-white text-xs rounded
                        shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200
                        whitespace-nowrap z-50 pointer-events-none"
                    >
                      {item.label}
                    </div>
                  )}
                </NavLink>
              </div>
            );
          })}
        </nav>

        {/* User Profile / Logout Footer */}
        <div className="p-2 border-t border-cobalt-800">
          <div
            className={`flex items-center gap-3 p-2 rounded-lg bg-cobalt-900/50
              ${collapsed ? 'justify-center' : ''}`}
          >
            <div className="w-8 h-8 rounded-full bg-tangerine-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
              {user?.name ? user.name.charAt(0).toUpperCase() : <User className="w-4 h-4" />}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1 truncate">
                <p className="text-xs font-semibold text-white truncate">{user?.name || 'Student'}</p>
                <p className="text-[11px] text-cobalt-400 truncate">{user?.email}</p>
              </div>
            )}
            {!collapsed && (
              <button
                onClick={logout}
                className="p-1.5 text-cobalt-400 hover:text-white rounded-lg hover:bg-cobalt-900 transition-colors focus-visible:ring-2 focus-visible:ring-tangerine-600 focus-visible:ring-offset-2 flex-shrink-0"
                title="Log out"
                aria-label="Log out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
            {collapsed && (
              <button
                onClick={logout}
                className="p-1.5 text-cobalt-400 hover:text-white rounded-lg hover:bg-cobalt-900 transition-colors focus-visible:ring-2 focus-visible:ring-tangerine-600 focus-visible:ring-offset-2 flex-shrink-0"
                title="Log out"
                aria-label="Log out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;