import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Compass, LogOut, LogIn, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-3 z-40 px-4 sm:px-6 lg:px-8 pt-3">
      <div className="max-w-7xl mx-auto clay-surface-ivory rounded-full px-5 h-16 flex items-center justify-between">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-2xl clay-squircle-forest flex items-center justify-center group-hover:scale-105 transition-transform">
            <Compass className="w-5 h-5 text-clay-sage" />
          </div>
          <div>
            <span className="font-display font-extrabold text-lg tracking-tight text-clay-forest">
              UniPilot
            </span>
            <span className="font-display font-extrabold text-lg text-clay-terracotta ml-1">
              AI
            </span>
          </div>
        </Link>

        {/* Auth / Profile Actions */}
        <div className="flex items-center gap-2.5">
          {isAuthenticated && user ? (
            <div className="flex items-center gap-2.5">
              <Link
                to="/dashboard"
                className="clay-pill-primary px-4 py-2 text-xs"
              >
                Dashboard
              </Link>
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 clay-recessed-ivory rounded-full text-xs">
                <div className="w-5 h-5 rounded-full bg-clay-terracotta flex items-center justify-center text-clay-ivory text-[10px] font-bold">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <span className="text-clay-forest font-bold">{user.name}</span>
              </div>
              <button
                onClick={handleLogout}
                className="clay-pill-ivory px-3.5 py-2 text-xs flex items-center gap-1.5 text-clay-olive hover:text-clay-forest"
                title="Log out"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                to="/login"
                className="clay-pill-ivory px-4 py-2 text-xs flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5 text-clay-terracotta" />
                <span>Sign In</span>
              </Link>
              <Link
                to="/register"
                className="clay-pill-primary px-4 py-2 text-xs flex items-center gap-1.5"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Register</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
