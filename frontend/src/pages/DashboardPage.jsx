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
  PageHeader,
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

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <PageHeader
        title={`Welcome back, ${user?.name || 'Student'}`}
        subtitle="Select an AI workspace to prepare for exams or convert lecture recordings into study materials."
        icon={GraduationCap}
        badge="Active"
        badgeVariant="tangerine"
        action={
          <div className="text-xs text-content-secondary bg-cloud-offwhite px-3 py-1.5 rounded-lg border border-cloud-border font-mono">
            {user?.email}
          </div>
        }
      />

      <SectionHeader
        title="AI Academic Workspaces"
        description="Choose your study assistant."
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="flex flex-col justify-between hover:border-tangerine-400 transition-colors">
          <div>
            <CardHeader>
              <CardTitle icon={GraduationCap}>
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-cobalt-950">Exam Rescue Agent</h2>
                  <Badge variant="tangerine">High Priority</Badge>
                </div>
                <p className="text-xs text-content-secondary mt-0.5">
                  Syllabus breakdown, high-yield topic analysis, and revision timetables
                </p>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-content-primary leading-relaxed">
                Upload your course syllabus and previous exam papers. The agent extracts high-frequency questions, identifies critical concepts, and builds a realistic countdown revision schedule.
              </p>
              <div className="mt-4 pt-4 border-t border-cloud-border grid grid-cols-2 gap-2 text-xs text-content-secondary">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-tangerine-600" />
                  <span>Countdown Plans</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-tangerine-600" />
                  <span>Topic Weighting</span>
                </div>
              </div>
            </CardContent>
          </div>
          <div className="pt-6">
            <Link to="/exam-rescue">
              <Button variant="primary" className="w-full">
                <span>Open Exam Rescue</span>
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </Link>
          </div>
        </Card>

        <Card className="flex flex-col justify-between hover:border-tangerine-400 transition-colors">
          <div>
            <CardHeader>
              <CardTitle icon={Headphones}>
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-cobalt-950">Lecture to Learning</h2>
                  <Badge variant="tangerine">Multi-Modal</Badge>
                </div>
                <p className="text-xs text-content-secondary mt-0.5">
                  Audio/video transcription, structured notes, and active recall
                </p>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-content-primary leading-relaxed">
                Ingest class audio recordings or slides. The agent transcribes lectures, produces structured Markdown notes with key definitions, and generates flashcards for active recall.
              </p>
              <div className="mt-4 pt-4 border-t border-cloud-border grid grid-cols-2 gap-2 text-xs text-content-secondary">
                <div className="flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-tangerine-600" />
                  <span>Smart Summaries</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-tangerine-600" />
                  <span>Flashcards</span>
                </div>
              </div>
            </CardContent>
          </div>
          <div className="pt-6">
            <Link to="/lecture-to-learning">
              <Button variant="primary" className="w-full">
                <span>Open Lecture to Learning</span>
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </Link>
          </div>
        </Card>

        <Card className="flex flex-col justify-between hover:border-tangerine-400 transition-colors">
          <div>
            <CardHeader>
              <CardTitle icon={MessageSquare}>
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-cobalt-950">AI Academic Assistant</h2>
                  <Badge variant="tangerine">Grounded AI</Badge>
                </div>
                <p className="text-xs text-content-secondary mt-0.5">
                  Source-grounded chat, step-by-step reasoning, and visual diagrams
                </p>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-content-primary leading-relaxed">
                Directly chat with your academic AI partner. Ground answers in your course subjects or uploaded lecture notes, get step-by-step explanations, and generate educational visual diagrams.
              </p>
              <div className="mt-4 pt-4 border-t border-cloud-border grid grid-cols-2 gap-2 text-xs text-content-secondary">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-tangerine-600" />
                  <span>Source Citations</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Key className="w-4 h-4 text-tangerine-600" />
                  <span>Visual Diagrams</span>
                </div>
              </div>
            </CardContent>
          </div>
          <div className="pt-6">
            <Link to="/user-interaction">
              <Button variant="primary" className="w-full">
                <span>Open Assistant</span>
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </Link>
          </div>
        </Card>
      </div>

      <SectionHeader
        title="System Status"
        description="Infrastructure and AI configuration status."
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle icon={Server}>
              <h3 className="text-sm font-semibold text-cobalt-950">Backend Connectivity</h3>
              <p className="text-xs text-content-secondary">Real-time API health</p>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {healthError && (
              <Alert variant="danger" title="Connectivity Issue" dismissible onDismiss={() => setHealthError('')}>
                {healthError}
              </Alert>
            )}

            {loadingHealth ? (
              <p className="text-xs text-content-secondary">Checking status...</p>
            ) : health ? (
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-content-secondary">Service:</span>
                  <span className="font-semibold text-cobalt-950 capitalize">{health.status}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-content-secondary">Database:</span>
                  <span className="font-semibold text-cobalt-950">
                    {health.database?.connected ? 'Connected' : 'Disconnected'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-content-secondary">Environment:</span>
                  <span className="font-mono text-cobalt-950">{health.environment}</span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-tangerine-600">Backend unavailable</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle icon={ShieldCheck}>
              <h3 className="text-sm font-semibold text-cobalt-950">Data Security</h3>
              <p className="text-xs text-content-secondary">Phase 2 verified</p>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-content-secondary leading-relaxed">
              Strict per-student data isolation active. All sessions are signed with revokable JWTs delivered via HTTP-only cookies.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle icon={Key}>
              <h3 className="text-sm font-semibold text-cobalt-950">AI Configuration</h3>
              <p className="text-xs text-content-secondary">BYOK Model Keys</p>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-content-secondary leading-relaxed">
              Configure your Google Gemini, OpenAI, Anthropic, or Groq API keys in Settings to power your AI study agents.
            </p>
            <div className="mt-3">
              <Link to="/settings">
                <Button variant="outline" size="sm" className="w-full">
                  Configure Keys
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default DashboardPage;