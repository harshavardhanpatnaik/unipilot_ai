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
      <div className="max-w-md w-full space-y-6 clay-surface-ivory p-8 sm:p-10 clay-reveal">
        {/* Header */}
        <div className="text-center">
          <div className="w-14 h-14 mx-auto clay-squircle-forest flex items-center justify-center mb-4">
            <Compass className="w-7 h-7 text-clay-sage" />
          </div>
          <h2 className="text-2xl font-extrabold text-clay-forest tracking-tight">
            Create Student Account
          </h2>
          <p className="mt-1 text-xs text-clay-olive">
            Join UniPilot AI to begin exam prep and lecture transcription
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
            <label className="block text-xs font-bold text-clay-forest mb-1.5" htmlFor="name">
              Full Name
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-clay-olive">
                <UserIcon className="w-4 h-4" />
              </div>
              <input
                id="name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className="w-full pl-10 pr-4 py-2.5 text-sm clay-recessed-ivory text-clay-forest placeholder-clay-olive/70"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-clay-forest mb-1.5" htmlFor="reg-email">
              Student Email
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-clay-olive">
                <Mail className="w-4 h-4" />
              </div>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jane.doe@university.edu"
                className="w-full pl-10 pr-4 py-2.5 text-sm clay-recessed-ivory text-clay-forest placeholder-clay-olive/70"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-clay-forest mb-1.5" htmlFor="reg-password">
              Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-clay-olive">
                <Lock className="w-4 h-4" />
              </div>
              <input
                id="reg-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-10 pr-4 py-2.5 text-sm clay-recessed-ivory text-clay-forest placeholder-clay-olive/70"
              />
            </div>

            {/* Password Requirement Checklist */}
            <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[11px]">
              <span className={`flex items-center gap-1.5 ${hasMinLength ? 'text-clay-forest font-bold' : 'text-clay-olive/70'}`}>
                <Check className={`w-3.5 h-3.5 ${hasMinLength ? 'text-clay-terracotta opacity-100' : 'opacity-40'}`} /> 8+ Characters
              </span>
              <span className={`flex items-center gap-1.5 ${hasUppercase ? 'text-clay-forest font-bold' : 'text-clay-olive/70'}`}>
                <Check className={`w-3.5 h-3.5 ${hasUppercase ? 'text-clay-terracotta opacity-100' : 'opacity-40'}`} /> Uppercase
              </span>
              <span className={`flex items-center gap-1.5 ${hasLowercase ? 'text-clay-forest font-bold' : 'text-clay-olive/70'}`}>
                <Check className={`w-3.5 h-3.5 ${hasLowercase ? 'text-clay-terracotta opacity-100' : 'opacity-40'}`} /> Lowercase
              </span>
              <span className={`flex items-center gap-1.5 ${hasNumber ? 'text-clay-forest font-bold' : 'text-clay-olive/70'}`}>
                <Check className={`w-3.5 h-3.5 ${hasNumber ? 'text-clay-terracotta opacity-100' : 'opacity-40'}`} /> Number
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-clay-forest mb-1.5" htmlFor="confirm-password">
              Confirm Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-clay-olive">
                <Lock className="w-4 h-4" />
              </div>
              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-10 pr-4 py-2.5 text-sm clay-recessed-ivory text-clay-forest placeholder-clay-olive/70"
              />
            </div>
            {confirmPassword && (
              <p className={`mt-1.5 text-[11px] font-semibold ${passwordsMatch ? 'text-clay-forest' : 'text-clay-terracottaDeep'}`}>
                {passwordsMatch ? '✓ Passwords match' : '✗ Passwords do not match'}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-3 flex items-center justify-center py-3 px-5 text-sm clay-pill-primary disabled:opacity-50"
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
        <div className="text-center pt-4 border-t border-clay-forest/10">
          <p className="text-xs text-clay-olive">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-bold text-clay-terracotta hover:text-clay-terracottaDeep transition-colors"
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
