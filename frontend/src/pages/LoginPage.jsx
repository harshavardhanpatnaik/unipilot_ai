import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Compass, AlertCircle, ArrowRight, Loader2, Lock, Mail } from 'lucide-react';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');
  const { login, loading, error: authError, clearError } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    clearError();

    if (!email.trim()) {
      setFormError('Email address is required.');
      return;
    }
    if (!password) {
      setFormError('Password is required.');
      return;
    }

    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch {
      // Error handled by AuthContext
    }
  };

  const activeError = formError || authError;

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-7 clay-surface-ivory p-8 sm:p-10 clay-reveal">
        {/* Header */}
        <div className="text-center">
          <div className="w-14 h-14 mx-auto clay-squircle-forest flex items-center justify-center mb-4">
            <Compass className="w-7 h-7 text-clay-sage" />
          </div>
          <h2 className="text-2xl font-extrabold text-clay-forest tracking-tight">
            Sign In to UniPilot AI
          </h2>
          <p className="mt-1.5 text-xs text-clay-olive">
            Access your Exam Rescue, Lecture-to-Learning, and Image Studio workspaces
          </p>
        </div>

        {/* Error Alert */}
        {activeError && (
          <div className="clay-recessed-ivory p-3.5 flex items-center gap-2.5 text-xs font-semibold text-clay-terracottaDeep">
            <AlertCircle className="w-4 h-4 text-clay-terracottaDeep flex-shrink-0" />
            <span>{activeError}</span>
          </div>
        )}

        {/* Form */}
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-xs font-bold text-clay-forest mb-1.5" htmlFor="email">
              Student Email
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-clay-olive">
                <Mail className="w-4 h-4" />
              </div>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@university.edu"
                className="w-full pl-10 pr-4 py-2.5 text-sm clay-recessed-ivory text-clay-forest placeholder-clay-olive/70"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-clay-forest mb-1.5" htmlFor="password">
              Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-clay-olive">
                <Lock className="w-4 h-4" />
              </div>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-10 pr-4 py-2.5 text-sm clay-recessed-ivory text-clay-forest placeholder-clay-olive/70"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 flex items-center justify-center py-3 px-5 text-sm clay-pill-primary disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </>
            )}
          </button>
        </form>

        {/* Footer Link */}
        <div className="text-center pt-4 border-t border-clay-forest/10">
          <p className="text-xs text-clay-olive">
            Don't have an account yet?{' '}
            <Link
              to="/register"
              className="font-bold text-clay-terracotta hover:text-clay-terracottaDeep transition-colors"
            >
              Create Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
