import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Compass, AlertCircle, ArrowRight, Loader2, Lock, Mail, User as UserIcon, Check } from 'lucide-react';

export function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [formError, setFormError] = useState('');
  const { register, loading, error: authError, clearError } = useAuth();
  const navigate = useNavigate();

  // Password requirement checks
  const hasMinLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const passwordsMatch = password && password === confirmPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    clearError();

    if (!name.trim()) {
      setFormError('Full name is required.');
      return;
    }
    if (!email.trim()) {
      setFormError('Email address is required.');
      return;
    }
    if (!hasMinLength || !hasUppercase || !hasLowercase || !hasNumber) {
      setFormError('Please satisfy all password complexity requirements.');
      return;
    }
    if (password !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }

    try {
      await register(name.trim(), email.trim(), password);
      navigate('/dashboard', { replace: true });
    } catch {
      // Handled by AuthContext
    }
  };

  const activeError = formError || authError;

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-6 bg-cloud-white p-8 sm:p-10 rounded-2xl shadow-sm border border-cloud-border">
        {/* Header */}
        <div className="text-center">
          <div className="w-12 h-12 mx-auto rounded-xl bg-cobalt-950 flex items-center justify-center text-white shadow-sm mb-4">
            <Compass className="w-6 h-6 text-tangerine-400" />
          </div>
          <h2 className="text-2xl font-bold text-cobalt-950 tracking-tight font-manrope">
            Create Student Account
          </h2>
          <p className="mt-1 text-xs text-content-secondary font-inter">
            Join UniPilot AI to begin exam prep and lecture transcription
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
        <form className="mt-4 space-y-3.5" onSubmit={handleSubmit}>
          <div>
            <label className="block text-xs font-semibold text-cobalt-900 mb-1 font-inter" htmlFor="name">
              Full Name
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-cobalt-400">
                <UserIcon className="w-4 h-4" />
              </div>
              <input
                id="name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className="w-full pl-9 pr-3 py-2 text-xs bg-cloud-white border border-cloud-border rounded-lg text-content-primary placeholder-cobalt-400 focus:outline-none focus:ring-2 focus:ring-tangerine-600 focus:border-transparent transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-cobalt-900 mb-1 font-inter" htmlFor="reg-email">
              Student Email
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-cobalt-400">
                <Mail className="w-4 h-4" />
              </div>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jane.doe@university.edu"
                className="w-full pl-9 pr-3 py-2 text-xs bg-cloud-white border border-cloud-border rounded-lg text-content-primary placeholder-cobalt-400 focus:outline-none focus:ring-2 focus:ring-tangerine-600 focus:border-transparent transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-cobalt-900 mb-1 font-inter" htmlFor="reg-password">
              Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-cobalt-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                id="reg-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-9 pr-3 py-2 text-xs bg-cloud-white border border-cloud-border rounded-lg text-content-primary placeholder-cobalt-400 focus:outline-none focus:ring-2 focus:ring-tangerine-600 focus:border-transparent transition"
              />
            </div>

            {/* Password Requirement Checklist */}
            <div className="mt-2 grid grid-cols-2 gap-1 text-[11px]">
              <span className={`flex items-center gap-1 ${hasMinLength ? 'text-tangerine-600 font-medium' : 'text-cobalt-400'} font-inter`}>
                <Check className={`w-3 h-3 ${hasMinLength ? 'opacity-100' : 'opacity-40'}`} /> 8+ Characters
              </span>
              <span className={`flex items-center gap-1 ${hasUppercase ? 'text-tangerine-600 font-medium' : 'text-cobalt-400'} font-inter`}>
                <Check className={`w-3 h-3 ${hasUppercase ? 'opacity-100' : 'opacity-40'}`} /> Uppercase
              </span>
              <span className={`flex items-center gap-1 ${hasLowercase ? 'text-tangerine-600 font-medium' : 'text-cobalt-400'} font-inter`}>
                <Check className={`w-3 h-3 ${hasLowercase ? 'opacity-100' : 'opacity-40'}`} /> Lowercase
              </span>
              <span className={`flex items-center gap-1 ${hasNumber ? 'text-tangerine-600 font-medium' : 'text-cobalt-400'} font-inter`}>
                <Check className={`w-3 h-3 ${hasNumber ? 'opacity-100' : 'opacity-40'}`} /> Number
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-cobalt-900 mb-1 font-inter" htmlFor="confirm-password">
              Confirm Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-cobalt-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-9 pr-3 py-2 text-xs bg-cloud-white border border-cloud-border rounded-lg text-content-primary placeholder-cobalt-400 focus:outline-none focus:ring-2 focus:ring-tangerine-600 focus:border-transparent transition"
              />
            </div>
            {confirmPassword && (
              <p className={`mt-1 text-[11px] ${passwordsMatch ? 'text-tangerine-600' : 'text-error'} font-inter`}>
                {passwordsMatch ? '✓ Passwords match' : '✗ Passwords do not match'}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-3 flex items-center justify-center py-2.5 px-4 text-xs font-semibold rounded-lg text-white bg-tangerine-600 hover:bg-tangerine-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-tangerine-600 shadow-sm transition disabled:opacity-50 font-inter"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                <span>Creating account...</span>
              </>
            ) : (
              <>
                <span>Create Student Account</span>
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </>
            )}
          </button>
        </form>

        {/* Footer Link */}
        <div className="text-center pt-2 border-t border-cloud-border">
          <p className="text-xs text-content-secondary font-inter">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-tangerine-600 hover:text-tangerine-900 transition"
            >
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default RegisterPage;

