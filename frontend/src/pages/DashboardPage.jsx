import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  Headphones,
  MessageSquare,
  BookOpen,
  ArrowRight,
  Server,
  Sparkles,
  ShieldCheck,
  Calendar,
  Clock,
  Key,
  Wand2,
  Flame,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getBackendHealth } from '../services/health.service';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Button,
  Badge,
  Alert,
  SectionHeader,
} from '../components/ui';

export function DashboardPage() {
  const { user } = useAuth();
  const [health, setHealth] = useState(null);
  const [loadingHealth, setLoadingHealth] = useState(true);
  const [healthError, setHealthError] = useState('');

  useEffect(() => {
    let isMounted = true;
    getBackendHealth()
      .then((res) => {
        if (isMounted) setHealth(res.data);
      })
      .catch((err) => {
        if (isMounted) setHealth(null);
        setHealthError(err.message || 'Could not connect to backend services.');
      })
      .finally(() => {
        if (isMounted) setLoadingHealth(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const kpiPods = [
    {
      label: 'Study Streak',
      value: '7 Days',
      sub: 'Consistent focus',
      progress: 82,
      icon: Flame,
      surface: 'sage',
    },
    {
      label: 'AI Workspaces',
      value: '4 Active',
      sub: 'Rescue, Notes, Chat, Studio',
      progress: 100,
      icon: Sparkles,
      surface: 'ivory',
    },
    {
      label: 'Exam Readiness',
      value: '84%',
      sub: 'High-yield coverage',
      progress: 84,
      icon: TrendingUp,
      surface: 'ivory',
    },
    {
      label: 'Backend Health',
      value: loadingHealth ? 'Checking...' : health ? 'Online' : 'Offline',
      sub: health?.database?.connected ? 'Database connected' : 'Local check',
      progress: health ? 100 : 35,
      icon: Server,
      surface: 'ivory',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-7">
      {/* Top Row: Compact Asymmetric Hero Banner */}
      <div className="clay-surface-ivory p-6 sm:p-8 clay-reveal">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-14 h-14 clay-squircle-forest flex items-center justify-center flex-shrink-0">
              <GraduationCap className="w-7 h-7 text-clay-sage" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-clay-forest">
                  Welcome back, {user?.name || 'Student'}
                </h1>
                <span className="clay-pill-sage px-3 py-1 text-xs inline-flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-clay-terracotta" />
                  <span>7-Day Streak</span>
                </span>
              </div>
              <p className="text-xs sm:text-sm text-clay-olive mt-1">
                Select a sculpted AI workspace below to master your syllabus, lectures, and visual concepts.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 flex-shrink-0">
            <Link to="/exam-rescue" className="clay-pill-primary px-5 py-2.5 text-xs sm:text-sm inline-flex items-center gap-2">
              <GraduationCap className="w-4 h-4" />
              <span>Exam Rescue</span>
            </Link>
            <Link to="/user-interaction" className="clay-pill-forest px-5 py-2.5 text-xs sm:text-sm inline-flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-clay-sage" />
              <span>AI Assistant</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Second Row: 4-Column Staggered Clay KPI Pods */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {kpiPods.map((pod, idx) => {
          const Icon = pod.icon;
          return (
            <Card
              key={pod.label}
              surface={pod.surface}
              hoverable
              padding="sm"
              className={`p-5 clay-reveal clay-stagger-${idx + 1}`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-clay-olive uppercase tracking-wider">
                  {pod.label}
                </span>
                <div className="w-9 h-9 clay-squircle-forest flex items-center justify-center">
                  <Icon className="w-4 h-4 text-clay-sage" />
                </div>
              </div>
              <div className="text-2xl font-extrabold text-clay-forest">{pod.value}</div>
              <p className="text-xs text-clay-olive mt-0.5 mb-3">{pod.sub}</p>
              <div className="clay-recessed-ivory h-2.5 rounded-full overflow-hidden p-0.5">
                <div
                  className="h-full rounded-full bg-clay-terracotta transition-all duration-500"
                  style={{ width: `${pod.progress}%` }}
                />
              </div>
            </Card>
          );
        })}
      </div>

      {/* Bottom Asymmetric Grid (lg:grid-cols-12) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Columns: AI Academic Workspaces */}
        <div className="lg:col-span-8 space-y-5">
          <SectionHeader
            title="AI Academic Workspaces"
            description="Choose your specialized study agent."
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Card hoverable className="flex flex-col justify-between clay-reveal clay-stagger-1">
              <div>
                <CardHeader>
                  <CardTitle icon={GraduationCap}>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base font-bold text-clay-forest">Exam Rescue Agent</h2>
                      <Badge variant="terracotta">Priority</Badge>
                    </div>
                    <p className="text-xs text-clay-olive mt-0.5">
                      Syllabus breakdown & countdown plans
                    </p>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs sm:text-sm text-clay-forest/90 leading-relaxed">
                    Upload your course syllabus and past papers. Extract high-frequency questions and build a realistic countdown revision schedule.
                  </p>
                  <div className="mt-4 clay-recessed-ivory p-3 grid grid-cols-2 gap-2 text-xs text-clay-forest font-semibold">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-clay-terracotta" />
                      <span>Countdown Plans</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-clay-terracotta" />
                      <span>Topic Weighting</span>
                    </div>
                  </div>
                </CardContent>
              </div>
              <div className="pt-5">
                <Link to="/exam-rescue">
                  <Button variant="primary" className="w-full" icon={ArrowRight}>
                    Open Exam Rescue
                  </Button>
                </Link>
              </div>
            </Card>

            <Card hoverable className="flex flex-col justify-between clay-reveal clay-stagger-2">
              <div>
                <CardHeader>
                  <CardTitle icon={Headphones}>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base font-bold text-clay-forest">Lecture to Learning</h2>
                      <Badge variant="sage">Multi-Modal</Badge>
                    </div>
                    <p className="text-xs text-clay-olive mt-0.5">
                      Audio transcription & flashcards
                    </p>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs sm:text-sm text-clay-forest/90 leading-relaxed">
                    Ingest class audio recordings or slides to produce structured Markdown notes, key definitions, and active recall flashcards.
                  </p>
                  <div className="mt-4 clay-recessed-ivory p-3 grid grid-cols-2 gap-2 text-xs text-clay-forest font-semibold">
                    <div className="flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-clay-terracotta" />
                      <span>Smart Summaries</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-clay-terracotta" />
                      <span>Flashcards</span>
                    </div>
                  </div>
                </CardContent>
              </div>
              <div className="pt-5">
                <Link to="/lecture-to-learning">
                  <Button variant="primary" className="w-full" icon={ArrowRight}>
                    Open Lecture Pipeline
                  </Button>
                </Link>
              </div>
            </Card>

            <Card hoverable className="flex flex-col justify-between clay-reveal clay-stagger-3">
              <div>
                <CardHeader>
                  <CardTitle icon={MessageSquare}>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base font-bold text-clay-forest">AI Academic Assistant</h2>
                      <Badge variant="sage">Grounded</Badge>
                    </div>
                    <p className="text-xs text-clay-olive mt-0.5">
                      Source-grounded chat & diagrams
                    </p>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs sm:text-sm text-clay-forest/90 leading-relaxed">
                    Chat with your AI partner grounded in your course subjects and notes, with step-by-step reasoning and visual diagrams.
                  </p>
                </CardContent>
              </div>
              <div className="pt-5">
                <Link to="/user-interaction">
                  <Button variant="secondary" className="w-full" icon={ArrowRight}>
                    Open Assistant
                  </Button>
                </Link>
              </div>
            </Card>

            <Card hoverable className="flex flex-col justify-between clay-reveal clay-stagger-4">
              <div>
                <CardHeader>
                  <CardTitle icon={Wand2}>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base font-bold text-clay-forest">Image Studio</h2>
                      <Badge variant="terracotta">Google Flow</Badge>
                    </div>
                    <p className="text-xs text-clay-olive mt-0.5">
                      Educational diagrams & visuals
                    </p>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs sm:text-sm text-clay-forest/90 leading-relaxed">
                    Generate crisp academic illustrations, mind-map visuals, and study diagrams across 3 models and 5 aspect ratios.
                  </p>
                </CardContent>
              </div>
              <div className="pt-5">
                <Link to="/image-generation">
                  <Button variant="outline" className="w-full" icon={ArrowRight}>
                    Open Image Studio
                  </Button>
                </Link>
              </div>
            </Card>
          </div>
        </div>

        {/* Right 4 Columns: System Status, Security & BYOK */}
        <div className="lg:col-span-4 space-y-5">
          <SectionHeader
            title="System & Insights"
            description="Connectivity and AI key status."
          />

          <Card className="clay-reveal clay-stagger-2">
            <CardHeader>
              <CardTitle icon={Server}>
                <h3 className="text-sm font-bold text-clay-forest">Backend Connectivity</h3>
                <p className="text-xs text-clay-olive">Real-time API health</p>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {healthError && (
                <Alert variant="danger" title="Connectivity Issue" dismissible onDismiss={() => setHealthError('')}>
                  {healthError}
                </Alert>
              )}

              {loadingHealth ? (
                <p className="text-xs text-clay-olive">Checking status...</p>
              ) : health ? (
                <div className="clay-recessed-ivory p-3.5 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-clay-olive font-medium">Service</span>
                    <span className="font-bold text-clay-forest capitalize">{health.status}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-clay-olive font-medium">Database</span>
                    <span className="font-bold text-clay-forest">
                      {health.database?.connected ? 'Connected' : 'Disconnected'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-clay-olive font-medium">Environment</span>
                    <span className="font-mono font-bold text-clay-forest">{health.environment}</span>
                  </div>
                </div>
              ) : (
                <p className="text-xs font-semibold text-clay-terracottaDeep">Backend unavailable</p>
              )}
            </CardContent>
          </Card>

          <Card surface="forest" className="clay-reveal clay-stagger-3">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-2xl bg-clay-sage/20 flex items-center justify-center">
                <Key className="w-5 h-5 text-clay-sage" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-clay-ivory">AI Configuration (BYOK)</h3>
                <p className="text-xs text-clay-sage/80">Encrypted key vault</p>
              </div>
            </div>
            <p className="text-xs text-clay-ivory/85 leading-relaxed mb-4">
              Manage your Google Gemini, Groq, OpenRouter, OpenAI, or Anthropic API keys and Google Flow Studio session.
            </p>
            <Link to="/settings">
              <Button variant="primary" size="sm" className="w-full" icon={ArrowRight}>
                Configure AI Keys
              </Button>
            </Link>
          </Card>

          <Card className="clay-reveal clay-stagger-4">
            <CardHeader>
              <CardTitle icon={ShieldCheck}>
                <h3 className="text-sm font-bold text-clay-forest">Data Security</h3>
                <p className="text-xs text-clay-olive">Per-student isolation</p>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-clay-olive leading-relaxed">
                Strict per-student data isolation active. All sessions are signed with revokable JWTs delivered via HTTP-only cookies.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;
