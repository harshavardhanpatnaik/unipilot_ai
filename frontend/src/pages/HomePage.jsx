import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Server,
  ShieldCheck,
  Database,
  Layers,
  UserCheck,
  UserPlus,
  LogIn,
} from 'lucide-react';
import { getBackendHealth } from '../services/health.service';
import { useAuth } from '../context/AuthContext';

export function HomePage() {
  const [health, setHealth] = useState(null);
  const [loadingHealth, setLoadingHealth] = useState(true);
  const [healthError, setHealthError] = useState(null);
  const { user, isAuthenticated } = useAuth();

  const fetchHealth = async () => {
    setLoadingHealth(true);
    setHealthError(null);
    try {
      const response = await getBackendHealth();
      setHealth(response.data);
    } catch (err) {
      setHealthError(err.message || 'Unable to reach backend API');
    } finally {
      setLoadingHealth(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Authentication Banner */}
      {isAuthenticated && user ? (
        <div className="mb-8 p-6 bg-white rounded-xl border border-purple-200/80 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3.5">
            <div className="w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-navy-950">Welcome, {user.name}!</h2>
                <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded bg-purple-100 text-purple-900">
                  {user.status} student
                </span>
              </div>
              <p className="text-xs text-content-secondary mt-0.5">
                Authenticated as <span className="font-mono text-navy-900">{user.email}</span>. Data isolation active.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="flex items-center space-x-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-purple-600 hover:bg-purple-900 transition shadow-sm"
            >
              <span>Go to Dashboard</span>
            </Link>
            <div className="text-xs text-navy-700 bg-surface-bg px-3 py-1.5 rounded-lg border border-surface-border font-mono">
              ID: {user.id}
            </div>
          </div>
        </div>
      ) : (
        <div className="mb-8 p-6 bg-white rounded-xl border border-surface-border shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-navy-950">Student Authentication (Phase 2 Active)</h2>
            <p className="text-xs text-content-secondary mt-1">
              Sign in or create a student account to test JWT session management and user data isolation.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              to="/login"
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-navy-900 bg-surface-bg hover:bg-navy-100 border border-surface-border transition"
            >
              <LogIn className="w-3.5 h-3.5 text-purple-600" />
              <span>Sign In</span>
            </Link>
            <Link
              to="/register"
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-purple-600 hover:bg-purple-900 transition shadow-sm"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Create Account</span>
            </Link>
          </div>
        </div>
      )}

      {/* Hero Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-navy-950 tracking-tight">
          UniPilot AI – Core Academic Foundation
        </h1>
        <p className="mt-2 text-sm text-content-secondary max-w-3xl">
          Phase 1 Foundation and Phase 2 Authentication & Authorization active.
          Strict user tenancy, bcrypt hashing, rate limiting, and cookie/JWT support enabled.
        </p>
      </div>

      {/* Backend Status Card */}
      <div className="bg-white rounded-xl border border-surface-border p-6 shadow-sm mb-8">
        <div className="flex items-center justify-between pb-4 border-b border-surface-border">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-navy-900 flex items-center justify-center text-white">
              <Server className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-navy-950">Backend Health & DB Status</h2>
              <p className="text-xs text-content-secondary">
                Checking <code className="bg-surface-bg px-1.5 py-0.5 rounded text-navy-800">GET /api/v1/health</code>
              </p>
            </div>
          </div>
          <button
            onClick={fetchHealth}
            disabled={loadingHealth}
            className="flex items-center space-x-1 px-3 py-1.5 text-xs font-medium text-navy-900 bg-surface-bg hover:bg-navy-100 rounded-lg transition disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingHealth ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        <div className="pt-4">
          {loadingHealth && (
            <div className="flex items-center space-x-2 py-4 text-xs text-content-secondary">
              <RefreshCw className="w-4 h-4 animate-spin text-purple-600" />
              <span>Verifying backend connectivity...</span>
            </div>
          )}

          {healthError && !loadingHealth && (
            <div className="p-4 bg-brown-200/30 border border-brown-400/40 rounded-lg flex items-start space-x-3 text-xs">
              <AlertCircle className="w-5 h-5 text-brown-800 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-brown-950">Backend Connectivity Notice</p>
                <p className="text-brown-800 mt-1">{healthError}</p>
                <p className="text-brown-600 mt-2 text-[11px]">
                  Ensure backend server is running (<code className="bg-white/80 px-1 rounded">npm start</code> in backend/) on port 5000.
                </p>
              </div>
            </div>
          )}

          {health && !loadingHealth && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-surface-bg rounded-lg border border-surface-border">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-content-secondary">API Status</span>
                  <CheckCircle2 className="w-4 h-4 text-purple-600" />
                </div>
                <div className="text-lg font-bold text-navy-950 capitalize">{health.status}</div>
                <div className="text-[11px] text-content-secondary mt-1">
                  Service: <span className="font-mono text-navy-800">{health.service}</span>
                </div>
              </div>

              <div className="p-4 bg-surface-bg rounded-lg border border-surface-border">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-content-secondary">Database Status</span>
                  <Database className="w-4 h-4 text-purple-600" />
                </div>
                <div className="text-lg font-bold text-navy-950 capitalize">
                  {health.database?.status || 'Unknown'}
                </div>
                <div className="text-[11px] text-content-secondary mt-1">
                  Connected: <span className="font-mono text-navy-800">{String(health.database?.connected)}</span>
                </div>
              </div>

              <div className="p-4 bg-surface-bg rounded-lg border border-surface-border">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-content-secondary">Runtime Info</span>
                  <Layers className="w-4 h-4 text-purple-600" />
                </div>
                <div className="text-lg font-bold text-navy-950 capitalize">
                  {health.environment}
                </div>
                <div className="text-[11px] text-content-secondary mt-1">
                  Uptime: <span className="font-mono text-navy-800">{health.uptimeSeconds}s</span> | Node: <span className="font-mono text-navy-800">{health.system?.nodeVersion}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Architecture & Security Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-xl border border-surface-border p-6 shadow-sm">
          <div className="flex items-center space-x-2 text-navy-950 font-semibold mb-3">
            <ShieldCheck className="w-5 h-5 text-purple-600" />
            <h3>Phase 2 Security & Tenancy Rules</h3>
          </div>
          <ul className="space-y-2 text-xs text-content-secondary">
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-purple-600 mt-1.5 flex-shrink-0" />
              <span><strong>Password Hashing:</strong> Bcrypt with 12 salt rounds; password hashes never returned in API payloads.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-purple-600 mt-1.5 flex-shrink-0" />
              <span><strong>Token Security:</strong> JWT issued with 7-day expiration and dual Bearer/HTTP-only cookie support.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-purple-600 mt-1.5 flex-shrink-0" />
              <span><strong>Brute-Force Protection:</strong> Rate limiting on registration and login endpoints (15 req/15 min).</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-purple-600 mt-1.5 flex-shrink-0" />
              <span><strong>User Isolation:</strong> Route-level ownership guard prevents users from modifying other students' data.</span>
            </li>
          </ul>
        </div>

        {/* Design System Swatches */}
        <div className="bg-white rounded-xl border border-surface-border p-6 shadow-sm">
          <h3 className="text-navy-950 font-semibold mb-3 text-sm">Design System Token Preview</h3>
          <p className="text-xs text-content-secondary mb-4">
            Multi-colour palette compliant with <code className="bg-surface-bg px-1 py-0.5 rounded">prompts/DESIGN_SYSTEM.md</code>:
          </p>
          <div className="space-y-3">
            <div>
              <div className="text-[11px] font-medium text-cobalt-900 mb-1">Cobalt Blue (Dominant Structural)</div>
              <div className="grid grid-cols-6 gap-1.5 h-7">
                <div className="bg-cobalt-950 rounded" title="#17233F" />
                <div className="bg-cobalt-900 rounded" title="#243B64" />
                <div className="bg-cobalt-800 rounded" title="#356AE6" />
                <div className="bg-cobalt-700 rounded" title="#527FEA" />
                <div className="bg-cobalt-400 rounded" title="#F0F4FF" />
                <div className="bg-cobalt-100 rounded" title="#DCE8FF" />
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium text-tangerine-900 mb-1">Tangerine (Interactive & AI Accents)</div>
              <div className="grid grid-cols-6 gap-1.5 h-7">
                <div className="bg-tangerine-950 rounded" title="#2E1912" />
                <div className="bg-tangerine-900 rounded" title="#3D1F17" />
                <div className="bg-tangerine-800 rounded" title="#E47738" />
                <div className="bg-tangerine-600 rounded" title="#F08A4B" />
                <div className="bg-tangerine-400 rounded" title="#FFF0E5" />
                <div className="bg-tangerine-200 rounded" title="#FFE8D0" />
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium text-warning-900 mb-1">Warning (Subtle Informational)</div>
              <div className="grid grid-cols-6 gap-1.5 h-7">
                <div className="bg-warning-950 rounded" title="#2E1912" />
                <div className="bg-warning-900 rounded" title="#3D1F17" />
                <div className="bg-warning-800 rounded" title="#E47738" />
                <div className="bg-warning-600 rounded" title="#F08A4B" />
                <div className="bg-warning-400 rounded" title="#FFF0E5" />
                <div className="bg-warning-200 rounded" title="#FFE8D0" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HomePage;
