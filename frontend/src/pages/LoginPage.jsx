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
      <div className="max-w-md w-full space-y-8 bg-cloud-white p-8 sm:p-10 rounded-2xl shadow-sm border border-cloud-border">
        {/* Header */}
        <div className="text-center">
          <div className="w-12 h-12 mx-auto rounded-xl bg-cobalt-950 flex items-center justify-center text-white shadow-sm mb-4">
            <Compass className="w-6 h-6 text-tangerine-400" />
          </div>
          <h2 className="text-2xl font-bold text-cobalt-950 tracking-tight font-manrope">
            Sign In to UniPilot AI
          </h2>
          <p className="mt-2 text-xs text-content-secondary font-inter">
            Access your Exam Rescue and Lecture-to-Learning workspaces
          </p>
        </div>

        {/* Error Alert */}
        {activeError && (
          <div className="p-3 bg-tangerine-200/40 border border-tangerine-400/50 rounded-lg flex items-center space-x-2.5 text-xs text-tangerine-800">
            <AlertCircle className="w-4 h-4 text-tangerine-800 flex-shrink-0" />
            <span>{activeError}</span>
          </div>
        )}

        {/* Form */}
        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-xs font-semibold text-cobalt-900 mb-1.5 font-inter" htmlFor="email">
              Student Email
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-cobalt-400">
                <Mail className="w-4 h-4" />
              </div>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@university.edu"
                className="w-full pl-9 pr-3 py-2.5 text-xs bg-cloud-white border border-cloud-border rounded-lg text-content-primary placeholder-cobalt-400 focus:outline-none focus:ring-2 focus:ring-tangerine-600 focus:border-transparent transition"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-cobalt-900 font-inter" htmlFor="password">
                Password
              </label>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-cobalt-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-9 pr-3 py-2.5 text-xs bg-cloud-white border border-cloud-border rounded-lg text-content-primary placeholder-cobalt-400 focus:outline-none focus:ring-2 focus:ring-tangerine-600 focus:border-transparent transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 flex items-center justify-center py-2.5 px-4 text-xs font-semibold rounded-lg text-white bg-tangerine-600 hover:bg-tangerine-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-tangerine-600 shadow-sm transition disabled:opacity-50 font-inter"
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
        <div className="text-center pt-2 border-t border-cloud-border">
          <p className="text-xs text-content-secondary font-inter">
            Don't have an account yet?{' '}
            <Link
              to="/register"
              className="font-semibold text-tangerine-600 hover:text-tangerine-900 transition"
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

