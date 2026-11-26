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
  Sparkles,
  ArrowRight,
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Authentication Banner */}
      {isAuthenticated && user ? (
        <div className="clay-surface-sage p-6 sm:p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 clay-reveal">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 clay-squircle-forest flex items-center justify-center flex-shrink-0">
              <UserCheck className="w-6 h-6 text-clay-sage" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl font-extrabold text-clay-forest">Welcome, {user.name}!</h2>
                <span className="clay-pill-primary px-3 py-0.5 text-[10px] uppercase tracking-wider">
                  {user.status} student
                </span>
              </div>
              <p className="text-xs text-clay-forest/80 mt-1">
                Authenticated as <span className="font-mono font-semibold">{user.email}</span>. Data isolation active.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/dashboard"
              className="clay-pill-primary px-5 py-2.5 text-xs inline-flex items-center gap-2"
            >
              <span>Go to Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <div className="clay-recessed-ivory px-3.5 py-2 rounded-full text-xs font-mono text-clay-forest">
              ID: {user.id}
            </div>
          </div>
        </div>
      ) : (
        <div className="clay-surface-ivory p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 clay-reveal">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 clay-squircle-sage flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-5 h-5 text-clay-forest" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-clay-forest">Student Workspace Access</h2>
              <p className="text-xs text-clay-olive mt-0.5">
                Sign in or create a student account to access Exam Rescue, Lecture-to-Learning, and Image Studio.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="clay-pill-ivory px-4 py-2 text-xs inline-flex items-center gap-1.5"
            >
              <LogIn className="w-3.5 h-3.5 text-clay-terracotta" />
              <span>Sign In</span>
            </Link>
            <Link
              to="/register"
              className="clay-pill-primary px-4 py-2 text-xs inline-flex items-center gap-1.5"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Create Account</span>
            </Link>
          </div>
        </div>
      )}

      {/* Hero Header */}
      <div className="clay-surface-forest p-8 sm:p-10 clay-reveal clay-stagger-1">
        <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-clay-sage/20 text-clay-sage text-xs font-bold mb-4">
          <Sparkles className="w-3.5 h-3.5" />
          Tactile Academic AI Platform
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-clay-ivory tracking-tight">
          UniPilot AI – Core Academic Foundation
        </h1>
        <p className="mt-3 text-sm text-clay-sage/90 max-w-3xl leading-relaxed">
          Your personal AI academic companion for syllabus breakdown, lecture transcription, source-grounded Q&A, and educational visual generation.
        </p>
      </div>

      {/* Backend Status Card */}
      <div className="clay-surface-ivory p-6 sm:p-7 clay-reveal clay-stagger-2">
        <div className="flex items-center justify-between pb-4 border-b border-clay-forest/10">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 clay-squircle-forest flex items-center justify-center">
              <Server className="w-5 h-5 text-clay-sage" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-clay-forest">Backend Health & DB Status</h2>
              <p className="text-xs text-clay-olive">
                Checking <code className="clay-recessed-ivory px-2 py-0.5 rounded-full text-clay-forest">GET /api/v1/health</code>
              </p>
            </div>
          </div>
          <button
            onClick={fetchHealth}
            disabled={loadingHealth}
            className="clay-pill-ivory px-4 py-2 text-xs inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingHealth ? 'animate-spin text-clay-terracotta' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        <div className="pt-5">
          {loadingHealth && (
            <div className="flex items-center gap-2.5 py-4 text-xs font-semibold text-clay-olive">
              <RefreshCw className="w-4 h-4 animate-spin text-clay-terracotta" />
              <span>Verifying backend connectivity...</span>
            </div>
          )}

          {healthError && !loadingHealth && (
            <div className="clay-recessed-ivory p-4 flex items-start gap-3 text-xs">
              <AlertCircle className="w-5 h-5 text-clay-terracottaDeep flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-clay-forest">Backend Connectivity Notice</p>
                <p className="text-clay-terracottaDeep mt-1">{healthError}</p>
                <p className="text-clay-olive mt-2 text-[11px]">
                  Ensure backend server is running (<code className="bg-white/70 px-1.5 py-0.5 rounded">npm start</code> in backend/) on port 5000.
                </p>
              </div>
            </div>
          )}

          {health && !loadingHealth && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="clay-recessed-ivory p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-clay-olive">API Status</span>
                  <CheckCircle2 className="w-4 h-4 text-clay-terracotta" />
                </div>
                <div className="text-xl font-extrabold text-clay-forest capitalize">{health.status}</div>
                <div className="text-[11px] text-clay-olive mt-1">
                  Service: <span className="font-mono text-clay-forest">{health.service}</span>
                </div>
              </div>

              <div className="clay-recessed-ivory p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-clay-olive">Database Status</span>
                  <Database className="w-4 h-4 text-clay-terracotta" />
                </div>
                <div className="text-xl font-extrabold text-clay-forest capitalize">
                  {health.database?.status || 'Unknown'}
                </div>
                <div className="text-[11px] text-clay-olive mt-1">
                  Connected: <span className="font-mono text-clay-forest">{String(health.database?.connected)}</span>
                </div>
              </div>

              <div className="clay-recessed-ivory p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-clay-olive">Runtime Info</span>
                  <Layers className="w-4 h-4 text-clay-terracotta" />
                </div>
                <div className="text-xl font-extrabold text-clay-forest capitalize">
                  {health.environment}
                </div>
                <div className="text-[11px] text-clay-olive mt-1">
                  Uptime: <span className="font-mono text-clay-forest">{health.uptimeSeconds}s</span> | Node: <span className="font-mono text-clay-forest">{health.system?.nodeVersion}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Architecture & Security Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 clay-reveal clay-stagger-3">
        <div className="clay-surface-ivory p-6 sm:p-7">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 clay-squircle-sage flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-clay-forest" />
            </div>
            <h3 className="text-lg font-bold text-clay-forest">Security & Tenancy Rules</h3>
          </div>
          <ul className="space-y-2.5 text-xs text-clay-olive">
            <li className="flex items-start gap-2.5">
              <span className="w-2 h-2 rounded-full bg-clay-terracotta mt-1.5 flex-shrink-0" />
              <span><strong className="text-clay-forest">Password Hashing:</strong> Bcrypt with 12 salt rounds; password hashes never returned in API payloads.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-2 h-2 rounded-full bg-clay-terracotta mt-1.5 flex-shrink-0" />
              <span><strong className="text-clay-forest">Token Security:</strong> JWT issued with 7-day expiration and dual Bearer/HTTP-only cookie support.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-2 h-2 rounded-full bg-clay-terracotta mt-1.5 flex-shrink-0" />
              <span><strong className="text-clay-forest">Brute-Force Protection:</strong> Rate limiting on registration and login endpoints.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-2 h-2 rounded-full bg-clay-terracotta mt-1.5 flex-shrink-0" />
              <span><strong className="text-clay-forest">User Isolation:</strong> Route-level ownership guard prevents cross-student data access.</span>
            </li>
          </ul>
        </div>

        {/* Claymorphism Palette Preview */}
        <div className="clay-surface-ivory p-6 sm:p-7">
          <h3 className="text-lg font-bold text-clay-forest mb-2">Warm Tactile Clay Palette</h3>
          <p className="text-xs text-clay-olive mb-5">
            100% pure Claymorphism surface system with dual outer & inner specular lighting:
          </p>
          <div className="grid grid-cols-5 gap-3">
            <div className="space-y-1.5 text-center">
              <div className="h-12 rounded-2xl bg-clay-canvas border border-clay-forest/10 shadow-sm" title="#F7F5EE" />
              <span className="text-[11px] font-bold text-clay-forest block">Ivory</span>
            </div>
            <div className="space-y-1.5 text-center">
              <div className="h-12 rounded-2xl clay-surface-ivory" title="#FDFBF7" />
              <span className="text-[11px] font-bold text-clay-forest block">Pearl</span>
            </div>
            <div className="space-y-1.5 text-center">
              <div className="h-12 rounded-2xl clay-surface-sage" title="#B8D4BE" />
              <span className="text-[11px] font-bold text-clay-forest block">Sage</span>
            </div>
            <div className="space-y-1.5 text-center">
              <div className="h-12 rounded-2xl clay-surface-forest" title="#16302B" />
              <span className="text-[11px] font-bold text-clay-forest block">Forest</span>
            </div>
            <div className="space-y-1.5 text-center">
              <div className="h-12 rounded-2xl clay-pill-primary" title="#E06D53" />
              <span className="text-[11px] font-bold text-clay-forest block">Terracotta</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HomePage;
