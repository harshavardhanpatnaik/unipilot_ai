import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  GraduationCap,
  Upload,
  Calendar,
  Clock,
  Sparkles,
  FileText,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Check,
  ChevronRight,
  Trash2,
  Play,
  ArrowRight,
  BookOpen,
  RefreshCw,
  Award,
  ListChecks,
  MessageSquare,
} from 'lucide-react';
import EmbeddedAITutor from '../components/chat/EmbeddedAITutor.jsx';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Button,
  Badge,
  Alert,
  Tabs,
  EmptyState,
  Input,
  Spinner,
  Modal,
} from '../components/ui';
import { BotAvatar } from 'bot-avatars';
import subjectService from '../services/subject.service.js';
import materialService from '../services/material.service.js';
import examRescueService from '../services/examRescue.service.js';

export function ExamRescuePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSubjectId = searchParams.get('subjectId') || '';

  // Subject and materials state
  const [subjects, setSubjects] = useState([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState(initialSubjectId);
  const [materials, setMaterials] = useState([]);
  const [studyPlan, setStudyPlan] = useState(null);
  const [quizzes, setQuizzes] = useState([]);

  // UI state (Step 1 starts at Syllabus & Papers)
  const [activeTab, setActiveTab] = useState('syllabus');
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisProgressText, setAnalysisProgressText] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Upload modal / state
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadFileType, setUploadFileType] = useState('syllabus');
  const [uploadFilename, setUploadFilename] = useState('');
  const [uploadExamYear, setUploadExamYear] = useState('');
  const [uploadTextContent, setUploadTextContent] = useState('');
  const [uploadFileObj, setUploadFileObj] = useState(null);
  const [uploading, setUploading] = useState(false);

  // Subject details modal
  const [isSubjectModalOpen, setIsSubjectModalOpen] = useState(false);
  const [editExamDate, setEditExamDate] = useState('');
  const [editDailyHours, setEditDailyHours] = useState(3);

  // Quiz generator and runner state
  const [quizTopic, setQuizTopic] = useState('');
  const [quizQuestionCount, setQuizQuestionCount] = useState(5);
  const [generatingQuiz, setGeneratingQuiz] = useState(false);
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [evaluatedQuiz, setEvaluatedQuiz] = useState(null);

  const tabs = [
    { id: 'syllabus', label: '1. Syllabus & Papers', icon: FileText },
    { id: 'overview', label: '2. Overview & Analysis', icon: GraduationCap },
    { id: 'topics', label: '3. Topic Breakdown', icon: ListChecks },
    { id: 'timetable', label: '4. Study Timetable', icon: Calendar },
    { id: 'assessment', label: '5. Practice & Quizzes', icon: HelpCircle },
    { id: 'tutor', label: '6. Subject AI Tutor', icon: MessageSquare },
  ];

  // Load subjects
  useEffect(() => {
    async function loadSubjects() {
      try {
        setLoading(true);
        const data = await subjectService.getSubjects();
        setSubjects(data);
        if (data.length > 0) {
          const matched = data.find((s) => s._id === initialSubjectId) || data[0];
          setSelectedSubjectId(matched._id);
          setSearchParams({ subjectId: matched._id });
        }
      } catch (err) {
        setError(err.message || 'Failed to load subjects.');
      } finally {
        setLoading(false);
      }
    }
    loadSubjects();
  }, []);

  // When selected subject changes, load materials and study plan
  useEffect(() => {
    if (!selectedSubjectId) return;

    const currentSubject = subjects.find((s) => s._id === selectedSubjectId);
    if (currentSubject) {
      setEditExamDate(currentSubject.examDate ? currentSubject.examDate.split('T')[0] : '');
      setEditDailyHours(currentSubject.dailyStudyHours || 3);
    }

    async function loadSubjectData() {
      try {
        setError('');
        const [mats, plan, quizHistory] = await Promise.all([
          materialService.getMaterials(selectedSubjectId),
          examRescueService.getStudyPlan(selectedSubjectId).catch(() => null),
          examRescueService.getQuizzesBySubject(selectedSubjectId).catch(() => []),
        ]);
        setMaterials(mats);
        setStudyPlan(plan);
        setQuizzes(quizHistory);
      } catch (err) {
        setError(err.message || 'Failed to load subject materials.');
      }
    }

    loadSubjectData();
  }, [selectedSubjectId, subjects]);

  const handleSubjectChange = (newSubjId) => {
    setSelectedSubjectId(newSubjId);
    setSearchParams({ subjectId: newSubjId });
    setActiveQuiz(null);
    setEvaluatedQuiz(null);
  };

  const handleSaveSubjectDetails = async (e) => {
    e.preventDefault();
    try {
      const updated = await subjectService.updateSubject(selectedSubjectId, {
        examDate: editExamDate || null,
        dailyStudyHours: Number(editDailyHours) || 3,
      });

      setSubjects((prev) =>
        prev.map((s) => (s._id === selectedSubjectId ? updated : s))
      );
      setIsSubjectModalOpen(false);
      setSuccessMsg('Exam details updated successfully.');
    } catch (err) {
      setError(err.message || 'Failed to update exam details.');
    }
  };

  const handleUploadMaterial = async (e) => {
    e.preventDefault();
    if (!uploadFileObj && !uploadTextContent.trim()) {
      setError('Please select a file or paste document content.');
      return;
    }

    try {
      setUploading(true);
      setError('');

      if (uploadFileObj) {
        await materialService.uploadMaterialFile(
          selectedSubjectId,
          uploadFileObj,
          uploadFileType
        );
      } else {
        await materialService.uploadMaterialText(selectedSubjectId, {
          originalFilename: uploadFilename.trim() || `${uploadFileType}_document.txt`,
          fileType: uploadFileType,
          textContent: uploadTextContent,
          examYear: uploadExamYear,
        });
      }

      setUploadFileObj(null);
      setUploadTextContent('');
      setUploadFilename('');
      setUploadExamYear('');
      setIsUploadModalOpen(false);

      const updatedMats = await materialService.getMaterials(selectedSubjectId);
      setMaterials(updatedMats);
      setSuccessMsg('Material document uploaded successfully.');
    } catch (err) {
      setError(err.message || 'Upload failed: ' + (err.message || ''));
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteMaterial = async (matId) => {
    try {
      await materialService.deleteMaterial(matId);
      setMaterials((prev) => prev.filter((m) => m._id !== matId));
      setSuccessMsg('Material deleted.');
    } catch (err) {
      setError(err.message || 'Failed to delete material.');
    }
  };

  const handleRunAnalysis = async () => {
    try {
      setAnalyzing(true);
      setError('');
      setAnalysisProgressText('Initializing LangGraph 12-Node Workflow...');

      const progressSteps = [
        'Validating subject inputs & student BYOK key...',
        'Extracting syllabus text & previous exam papers...',
        'Mapping course modules and curriculum topics...',
        'Normalizing topics & deduplicating concepts...',
        'Scanning question papers for supported topic citations...',
        'Calculating verified paper occurrences (zero hallucination)...',
        'Estimating conceptual importance & difficulty...',
        'Synthesizing evidence-grounded study recommendations...',
        'Generating personalized day-by-day revision timetable...',
        'Validating schemas and persisting study plan...',
      ];

      let stepIdx = 0;
      const interval = setInterval(() => {
        if (stepIdx < progressSteps.length) {
          setAnalysisProgressText(progressSteps[stepIdx]);
          stepIdx += 1;
        }
      }, 900);

      const result = await examRescueService.runAnalysis({
        subjectId: selectedSubjectId,
        examDate: editExamDate,
        dailyStudyHours: Number(editDailyHours),
      });

      clearInterval(interval);
      setStudyPlan(result.studyPlan);
      setActiveTab('topics');
      setSuccessMsg('Exam Rescue analysis completed successfully!');
    } catch (err) {
      setError(err.message || 'Analysis failed. Please ensure your BYOK key is configured.');
    } finally {
      setAnalyzing(false);
      setAnalysisProgressText('');
    }
  };

  const handleToggleTopic = async (topicId, currentVal) => {
    if (!studyPlan?._id) return;
    try {
      const updated = await examRescueService.updateTopicProgress(
        studyPlan._id,
        topicId,
        !currentVal
      );
      setStudyPlan(updated);
    } catch (err) {
      setError(err.message || 'Failed to update topic milestone.');
    }
  };

  const handleToggleSchedule = async (scheduleId, currentVal) => {
    if (!studyPlan?._id) return;
    try {
      const updated = await examRescueService.updateScheduleProgress(
        studyPlan._id,
        scheduleId,
        !currentVal
      );
      setStudyPlan(updated);
    } catch (err) {
      setError(err.message || 'Failed to update schedule day.');
    }
  };

  const handleGenerateQuiz = async (topicName) => {
    try {
      setGeneratingQuiz(true);
      setError('');
      setEvaluatedQuiz(null);
      setQuizAnswers({});
      setCurrentQuestionIndex(0);

      const generated = await examRescueService.generateQuiz({
        subjectId: selectedSubjectId,
        topic: topicName || quizTopic || undefined,
        questionCount: quizQuestionCount,
        studyPlanId: studyPlan?._id || undefined,
      });

      setActiveQuiz(generated);
      setActiveTab('assessment');
    } catch (err) {
      setError(err.message || 'Failed to generate diagnostic quiz. Ensure BYOK key is connected.');
    } finally {
      setGeneratingQuiz(false);
    }
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;
    try {
      setSubmittingQuiz(true);
      setError('');

      const answers = activeQuiz.questions.map((q) => ({
        questionId: q.id,
        selectedOptionIndex: quizAnswers[q.id] !== undefined ? quizAnswers[q.id] : null,
      }));

      const evaluated = await examRescueService.submitQuiz({
        assessmentId: activeQuiz._id,
        answers,
      });

      setEvaluatedQuiz(evaluated);
      setActiveQuiz(null);

      // Refresh quiz history
      const history = await examRescueService.getQuizzesBySubject(selectedSubjectId);
      setQuizzes(history);
    } catch (err) {
      setError(err.message || 'Failed to evaluate quiz.');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const currentSubject = subjects.find((s) => s._id === selectedSubjectId);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Workspace Hero Clay Card with Top-Right Unified Control Cluster */}
      <div className="clay-surface-ivory p-6 clay-reveal">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-4">
            <BotAvatar
              type="droid"
              state={analyzing ? "working" : "default"}
              size={36}
              color="#E06D53"
              seed={selectedSubjectId || 'exams'}
              className="rounded-2xl flex-shrink-0"
              aria-label="Exam Rescue Agent"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold text-clay-forest">Exam Rescue Agent</h1>
                <Badge variant="sage">AI Workspace</Badge>
              </div>
              <p className="text-xs sm:text-sm text-clay-olive mt-0.5">
                Analyze course syllabus, extract previous paper frequencies, and execute personalized revision schedules.
              </p>
            </div>
          </div>

          {/* Top-Right Unified Control Cluster */}
          <div className="flex flex-wrap items-center gap-2.5">
            {subjects.length > 0 && (
              <select
                className="clay-recessed-ivory rounded-full px-4 py-2 text-xs sm:text-sm font-bold text-clay-forest"
                value={selectedSubjectId}
                onChange={(e) => handleSubjectChange(e.target.value)}
              >
                {subjects.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name} {s.code ? `(${s.code})` : ''}
                  </option>
                ))}
              </select>
            )}

            <Button
              variant="outline"
              size="sm"
              icon={Upload}
              onClick={() => setIsUploadModalOpen(true)}
            >
              Upload Material
            </Button>

            <Button
              variant="outline"
              size="sm"
              icon={Calendar}
              onClick={() => setIsSubjectModalOpen(true)}
            >
              Exam Details
            </Button>

            {subjects.length > 0 && (
              <Button
                variant="primary"
                size="sm"
                icon={analyzing ? Spinner : Play}
                disabled={analyzing}
                onClick={handleRunAnalysis}
              >
                {analyzing ? 'Analyzing...' : studyPlan ? 'Re-run Analysis' : 'Start Exam Analysis'}
              </Button>
            )}
          </div>
        </div>

        {/* Workspace navigation tabs */}
        <div className="mt-5">
          <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
        </div>
      </div>

      {/* Global Multi-Stage Analysis Progress Banner */}
      {analyzing && (
        <div className="clay-surface-sage p-4 flex items-center justify-between gap-3 animate-pulse">
          <div className="flex items-center gap-3">
            <Spinner size="sm" label="" />
            <div>
              <p className="text-xs font-extrabold text-clay-forest">
                Running 12-Node Exam Rescue Analysis (may take 20–45 seconds)...
              </p>
              <p className="text-[11px] text-clay-forest/85 font-medium">
                {analysisProgressText || 'Processing course materials...'}
              </p>
            </div>
          </div>
          <span className="clay-pill-ivory px-3 py-1 text-[10px] font-bold uppercase">
            In Progress
          </span>
        </div>
      )}

      {/* Notifications */}
      {error && (
        <Alert variant="danger" title="Action Error" dismissible onDismiss={() => setError('')}>
          {error}
          {error.includes('CONFIGURATION_REQUIRED') && (
            <div className="mt-2">
              <Link to="/settings" className="underline font-semibold text-red-700">
                Go to Settings to configure your BYOK API key &rarr;
              </Link>
            </div>
          )}
        </Alert>
      )}

      {successMsg && (
        <Alert variant="success" dismissible onDismiss={() => setSuccessMsg('')}>
          {successMsg}
        </Alert>
      )}

      {/* Loading state */}
      {loading ? (
        <div className="flex justify-center items-center py-20 premium-loading">
          <Spinner size="lg" />
          <div className="ml-4 text-right">
            <div className="text-xs font-mono text-cobalt-600">Loading Exam Rescue workspace...</div>
          </div>
        </div>
      ) : subjects.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={BookOpen}
              title="No subjects created yet"
              description="To use Exam Rescue Agent, first register an academic course or subject."
              actionLabel="Go to Subjects"
              onAction={() => window.location.assign('/subjects')}
            />
          </CardContent>
        </Card>
      ) : (
        <>
          {/* TAB 1: OVERVIEW & RUN ANALYSIS */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Quick Status Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Card>
                  <CardContent className="p-4 flex items-center gap-3">
                    <div className="p-2.5 rounded-lg bg-cobalt-50 text-cobalt-800">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs text-cloud-text-secondary">Exam Date</p>
                      <p className="text-sm font-semibold text-cobalt-950">
                        {currentSubject?.examDate
                          ? new Date(currentSubject.examDate).toLocaleDateString()
                          : 'Not Set'}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4 flex items-center gap-3">
                    <div className="p-2.5 rounded-lg bg-tangerine-50 text-tangerine-700">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs text-cloud-text-secondary">Daily Target</p>
                      <p className="text-sm font-semibold text-cobalt-950">
                        {currentSubject?.dailyStudyHours || 3} Hours / Day
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4 flex items-center gap-3">
                    <div className="p-2.5 rounded-lg bg-warning/10 text-warning-800">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs text-cloud-text-secondary">Uploaded Materials</p>
                      <p className="text-sm font-semibold text-cobalt-950">
                        {materials.length} Documents
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Action Banner: Run Analysis */}
              <Card className="border-tangerine-200/50 bg-tangerine-50/30 gradient-border-glow">
                <CardContent className="p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-info" />
                        <h2 className="text-base font-bold text-cobalt-950">
                          {studyPlan ? 'Update Exam Rescue Analysis' : 'Run 12-Node Exam Rescue Analysis'}
                        </h2>
                      </div>
                      <p className="text-xs text-cloud-text-secondary max-w-xl">
                        Synthesizes course syllabus modules, computes exact previous-paper question frequencies,
                        estimates conceptual difficulty, and outputs an evidence-grounded study plan.
                      </p>
                    </div>

                    <Button
                      variant="primary"
                      icon={analyzing ? Spinner : Play}
                      disabled={analyzing}
                      onClick={handleRunAnalysis}
                    >
                      {analyzing ? 'Analyzing...' : studyPlan ? 'Re-run Analysis' : 'Start Exam Analysis'}
                    </Button>
                  </div>

                  {analyzing && (
                    <div className="mt-4 p-3 bg-cloud-white rounded-lg border border-info/20 flex items-center gap-3 text-xs text-info font-medium animate-pulse">
                      <Spinner size="sm" />
                      <span>{analysisProgressText}</span>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Active Plan Snapshot */}
              {studyPlan && (
                <Card>
                  <CardHeader>
                    <CardTitle icon={Award}>
                      <div className="flex items-center justify-between w-full">
                        <h2 className="text-base font-semibold text-cobalt-950">Current Study Plan Summary</h2>
                        <Badge variant={studyPlan.urgency === 'critical' ? 'danger' : 'tangerine'}>
                          {(studyPlan.urgency || 'normal').toUpperCase()}
                        </Badge>
                      </div>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-xs text-cloud-text-secondary leading-relaxed bg-cloud-offwhite p-3.5 rounded-lg border border-cloud-border">
                      {studyPlan.analysisSummary}
                    </p>

                    <div className="flex items-center justify-between text-xs pt-2">
                      <span className="font-semibold text-cobalt-900">
                        Milestone Completion: {studyPlan.overallProgress || 0}%
                      </span>
                      <span className="text-cloud-text-secondary">
                        {studyPlan.topics?.filter((t) => t.completed).length || 0} of {studyPlan.topics?.length || 0} topics completed
                      </span>
                    </div>

                    <div className="w-full bg-cloud-border rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-tangerine-600 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${studyPlan.overallProgress || 0}%` }}
                      />
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                      <Button variant="outline" size="sm" onClick={() => setActiveTab('topics')}>
                        View Topics Breakdown &rarr;
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setActiveTab('timetable')}>
                        View Timetable &rarr;
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* TAB 2: SYLLABUS & PAPERS */}
          {activeTab === 'syllabus' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-lg font-bold text-cobalt-950">Uploaded Course Materials</h2>
                  <p className="text-xs text-cloud-text-secondary">
                    Documents used by the Exam Rescue Agent to ground topics and calculate past paper frequencies.
                  </p>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  icon={Upload}
                  onClick={() => setIsUploadModalOpen(true)}
                >
                  Upload Document
                </Button>
              </div>

              {materials.length === 0 ? (
                <Card>
                  <CardContent>
                    <EmptyState
                      icon={Upload}
                      title="No course materials uploaded"
                      description="Upload your course syllabus and previous exam papers (PDF or TXT) to enable evidence-grounded study plans."
                      actionLabel="Upload First Document"
                      onAction={() => setIsUploadModalOpen(true)}
                    />
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {materials.map((mat) => (
                    <Card key={mat._id} className="p-4 flex flex-col justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Badge
                            variant={
                              mat.fileType === 'syllabus'
                                ? 'tangerine'
                                : mat.fileType === 'pyq'
                                ? 'cobalt'
                                : 'neutral'
                            }
                          >
                            {mat.fileType.toUpperCase()}
                          </Badge>
                          <span className="text-xs text-cloud-text-tertiary">
                            {new Date(mat.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-cobalt-950 truncate">
                          {mat.originalFilename}
                        </h3>
                        <div className="text-xs text-cloud-text-secondary flex items-center gap-3">
                          <span>{mat.metadata?.pageCount || 1} page(s)</span>
                          <span>•</span>
                          <span>{mat.metadata?.wordCount || 0} words</span>
                          {mat.metadata?.examYear && (
                            <>
                              <span>•</span>
                              <span>Year: {mat.metadata.examYear}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex justify-end pt-3 mt-3 border-t border-surface-border">
                        <button
                          type="button"
                          onClick={() => handleDeleteMaterial(mat._id)}
                          className="text-xs text-content-tertiary hover:text-red-600 flex items-center gap-1 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: TOPICS BREAKDOWN */}
          {activeTab === 'topics' && (
            <div className="space-y-6">
              {!studyPlan || !studyPlan.topics || studyPlan.topics.length === 0 ? (
                <Card>
                  <CardContent>
                    <EmptyState
                      icon={ListChecks}
                      title="No topic analysis generated"
                      description="Run the Exam Rescue Analysis on the Overview tab to break down your course syllabus and past papers into prioritized topics."
                      actionLabel="Go to Overview"
                      onAction={() => setActiveTab('overview')}
                    />
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-6">
                  {/* Topic Analysis Table */}
                  <Card>
                    <CardHeader>
                      <CardTitle icon={ListChecks}>
                        <div className="flex items-center justify-between w-full">
                          <h2 className="text-base font-semibold text-cobalt-950">
                            Course Topics ({studyPlan.topics.length})
                          </h2>
                          <Button
                            variant="outline"
                            size="sm"
                            icon={Sparkles}
                            onClick={() => handleGenerateQuiz()}
                          >
                            Practice Quiz
                          </Button>
                        </div>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-surface-bg/70 border-b border-surface-border text-cloud-text-secondary font-semibold">
                              <th className="py-3 px-4 w-12 text-center">Done</th>
                              <th className="py-3 px-4">Topic & Module</th>
                              <th className="py-3 px-4 text-center">Past Paper Frequency</th>
                              <th className="py-3 px-4 text-center">Importance</th>
                              <th className="py-3 px-4 text-center">Difficulty</th>
                              <th className="py-3 px-4 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-surface-border">
                            {studyPlan.topics.map((t) => (
                              <tr
                                key={t._id}
                                className={`hover:bg-surface-bg/50 transition-colors ${
                                  t.completed ? 'bg-cobalt-50/20 opacity-75' : ''
                                }`}
                              >
                                <td className="py-3 px-4 text-center">
                                  <input
                                    type="checkbox"
                                    checked={t.completed}
                                    onChange={() => handleToggleTopic(t._id, t.completed)}
                                    className="w-4 h-4 rounded text-tangerine-600 focus-visible:ring-2 focus-visible:ring-tangerine-600 focus-visible:ring-offset-2 focus:ring-2 focus:ring-tangerine-600 focus:ring-offset-2 cursor-pointer border border-cloud-border"
                                  />
                                </td>
                                <td className="py-3 px-4">
                                  <div className="font-semibold text-cobalt-950">{t.topic}</div>
                                  <div className="text-cloud-text-secondary text-[11px]">
                                    {t.module} • {t.summary}
                                  </div>
                                  {t.evidenceReferences?.length > 0 && (
                                    <div className="text-[10px] text-tangerine-700 mt-1 italic">
                                      {t.evidenceReferences.join(' | ')}
                                    </div>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-center font-bold text-cobalt-900">
                                  {t.frequencyCount > 0 ? (
                                    <Badge variant="tangerine">{t.frequencyCount} Papers</Badge>
                                  ) : (
                                    <Badge variant="default">0</Badge>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-center">
                                  <Badge
                                    variant={
                                      t.importance === 'High'
                                        ? 'danger'
                                        : t.importance === 'Medium'
                                        ? 'tangerine'
                                        : 'cobalt'
                                    }
                                  >
                                    {t.importance}
                                  </Badge>
                                </td>
                                <td className="py-3 px-4 text-center">
                                  <Badge
                                    variant={
                                      t.difficulty === 'Hard'
                                        ? 'danger'
                                        : t.difficulty === 'Medium'
                                        ? 'info'
                                        : 'default'
                                    }
                                  >
                                    {t.difficulty}
                                  </Badge>
                                </td>
                                <td className="py-3 px-4 text-right">
                                  <button
                                    type="button"
                                    onClick={() => handleGenerateQuiz(t.topic)}
                                    className="text-tangerine-600 hover:text-tangerine-800 font-semibold text-xs"
                                  >
                                    Quiz Topic &rarr;
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: STUDY TIMETABLE */}
          {activeTab === 'timetable' && (
            <div className="space-y-6">
              {!studyPlan || !studyPlan.schedule || studyPlan.schedule.length === 0 ? (
                <Card>
                  <CardContent>
                    <EmptyState
                      icon={Calendar}
                      title="No timetable generated yet"
                      description="Run Exam Rescue Analysis to generate a personalized day-by-day revision schedule."
                      actionLabel="Go to Overview"
                      onAction={() => setActiveTab('overview')}
                    />
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-bold text-cobalt-950">
                        {studyPlan.schedule.length}-Day Revision Timetable
                      </h2>
                      <p className="text-xs text-cloud-text-secondary">
                        {studyPlan.dailyStudyHours} hours scheduled per day. High-yield exam topics scheduled first with spaced revision intervals.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {studyPlan.schedule.map((day) => (
                      <Card
                        key={day._id}
                        className={`transition-all ${
                          day.completed ? 'border-cloud-border bg-cloud-surface/40 opacity-70' : 'hover:border-tangerine-300'
                        }`}
                      >
                        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                          <div className="flex items-start gap-3">
                            <input
                              type="checkbox"
                              checked={day.completed}
                              onChange={() => handleToggleSchedule(day._id, day.completed)}
                              className="w-4 h-4 mt-1 rounded text-tangerine-600 focus-visible:ring-2 focus-visible:ring-tangerine-600 focus-visible:ring-offset-2 focus:ring-2 focus:ring-tangerine-600 focus:ring-offset-2 cursor-pointer border border-cloud-border"
                            />
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-sm text-cobalt-950">
                                  Day {day.dayNumber}
                                </span>
                                {day.date && (
                                  <span className="text-xs text-cloud-text-secondary">
                                    • {new Date(day.date).toLocaleDateString()}
                                  </span>
                                )}
                                <Badge
                                  variant={
                                    day.recommendedAction === 'Mock Exam'
                                      ? 'danger'
                                      : day.recommendedAction === 'Revision'
                                      ? 'info'
                                      : 'tangerine'
                                  }
                                >
                                  {day.recommendedAction}
                                </Badge>
                              </div>

                              <div className="text-xs text-cobalt-900 font-medium mt-1">
                                Focus: {day.focusTopics?.join(', ') || 'Course Review'}
                              </div>

                              {day.learningObjectives?.length > 0 && (
                                <ul className="text-[11px] text-cloud-text-secondary list-disc list-inside mt-1 space-y-0.5">
                                  {day.learningObjectives.map((obj, i) => (
                                    <li key={i}>{obj}</li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </div>

                          <div className="flex sm:flex-col sm:items-end justify-between text-xs text-cloud-text-secondary">
                            <span className="font-semibold text-cobalt-900">
                              {day.allocatedHours} Hours
                            </span>
                            {day.completed && (
                              <span className="text-success font-medium flex items-center gap-1 mt-1">
                                <Check className="w-3.5 h-3.5" /> Done
                              </span>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: PRACTICE & QUIZZES */}
          {activeTab === 'assessment' && (
            <div className="space-y-6">
              {/* If a quiz is active: Render the test runner */}
              {activeQuiz && (
                <Card className="border-tangerine-300 shadow-md">
                  <CardHeader>
                    <CardTitle icon={HelpCircle}>
                      <div className="flex items-center justify-between w-full">
                        <div>
                          <h2 className="text-base font-bold text-cobalt-950">{activeQuiz.title}</h2>
                          <p className="text-xs text-cloud-text-secondary">
                            Question {currentQuestionIndex + 1} of {activeQuiz.questions.length}
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            if (window.confirm('Cancel this quiz and return to history?')) {
                              setActiveQuiz(null);
                            }
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* Current question display */}
                    {(() => {
                      const q = activeQuiz.questions[currentQuestionIndex];
                      return (
                        <div className="space-y-4">
                          <div className="p-4 bg-surface-bg rounded-lg border border-surface-border">
                            <span className="text-xs font-semibold text-tangerine-700 uppercase tracking-wide">
                              {q.topic} • {q.difficulty}
                            </span>
                            <p className="text-sm font-semibold text-cobalt-950 mt-1">
                              {q.question}
                            </p>
                          </div>

                          <div className="space-y-2">
                            {q.options.map((opt, optIdx) => {
                              const isSelected = quizAnswers[q.id] === optIdx;
                              return (
                                <button
                                  key={optIdx}
                                  type="button"
                                  onClick={() =>
                                    setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                                  }
                                  className={`w-full text-left p-3.5 rounded-lg border text-sm transition-all flex items-center justify-between ${
                                    isSelected
                                      ? 'border-tangerine-600 bg-cobalt-50/50 font-medium text-cobalt-950 ring-1 ring-tangerine-600'
                                      : 'border-cloud-border bg-cloud-white text-cloud-text-secondary hover:border-tangerine-300'
                                  }`}
                                >
                                  <div className="flex items-center gap-3">
                                    <span
                                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold ${
                                        isSelected
                                          ? 'bg-tangerine-600 text-white'
                                          : 'bg-surface-bg text-cloud-text-secondary'
                                      }`}
                                    >
                                      {String.fromCharCode(65 + optIdx)}
                                    </span>
                                    <span>{opt}</span>
                                  </div>
                                  {isSelected && <Check className="w-4 h-4 text-tangerine-600" />}
                                </button>
                              );
                            })}
                          </div>

                          <div className="flex justify-between items-center pt-4 border-t border-surface-border">
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={currentQuestionIndex === 0}
                              onClick={() => setCurrentQuestionIndex((prev) => Math.max(0, prev - 1))}
                            >
                              &larr; Previous
                            </Button>

                            {currentQuestionIndex < activeQuiz.questions.length - 1 ? (
                              <Button
                                variant="primary"
                                size="sm"
                                onClick={() =>
                                  setCurrentQuestionIndex((prev) =>
                                    Math.min(activeQuiz.questions.length - 1, prev + 1)
                                  )
                                }
                              >
                                Next &rarr;
                              </Button>
                            ) : (
                              <Button
                                variant="primary"
                                size="sm"
                                disabled={submittingQuiz}
                                onClick={handleSubmitQuiz}
                              >
                                {submittingQuiz ? 'Evaluating...' : 'Submit Answers & View Score'}
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </CardContent>
                </Card>
              )}

              {/* Evaluated Quiz Report Display */}
              {evaluatedQuiz && (
                <Card className="border-tangerine-300 bg-cloud-white shadow-md">
                  <CardHeader>
                    <CardTitle icon={Award}>
                      <div className="flex items-center justify-between w-full">
                        <div>
                          <h2 className="text-base font-bold text-cobalt-950">Practice Test Results</h2>
                          <p className="text-xs text-cloud-text-secondary">{evaluatedQuiz.title}</p>
                        </div>
                        <Badge
                          variant={evaluatedQuiz.score >= 70 ? 'tangerine' : 'danger'}
                          className="text-sm px-3 py-1"
                        >
                          Score: {evaluatedQuiz.score}% ({evaluatedQuiz.correctCount}/
                          {evaluatedQuiz.totalQuestions})
                        </Badge>
                      </div>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* Weak topics banner if detected */}
                    {evaluatedQuiz.weakTopics?.length > 0 && (
                      <Alert variant="danger" title="Weak Areas Detected">
                        Targeted revision is recommended for:{' '}
                        <strong>{evaluatedQuiz.weakTopics.join(', ')}</strong>.
                      </Alert>
                    )}

                    {evaluatedQuiz.revisionRecommendations?.length > 0 && (
                      <div className="p-4 bg-cobalt-50 rounded-lg border border-tangerine-200 space-y-1.5">
                        <h4 className="text-xs font-bold text-tangerine-900 uppercase tracking-wide">
                          Recommended Revision Strategy
                        </h4>
                        <ul className="text-xs text-cobalt-950 space-y-1 list-disc list-inside">
                          {evaluatedQuiz.revisionRecommendations.map((r, i) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Question by question explanation review */}
                    <div className="space-y-4">
                      <h4 className="text-sm font-bold text-cobalt-950">Detailed Explanations</h4>
                      {evaluatedQuiz.questions.map((q, idx) => {
                        const sub = evaluatedQuiz.submissions?.[idx];
                        const isCorrect = sub?.isCorrect;
                        return (
                          <div
                            key={idx}
                            className={`p-4 rounded-lg border text-xs space-y-2 ${
                              isCorrect
                                ? 'border-tangerine-200 bg-cobalt-50/20'
                                : 'border-red-200 bg-red-50/20'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-cobalt-950">Question {idx + 1}</span>
                              <Badge variant={isCorrect ? 'tangerine' : 'danger'}>
                                {isCorrect ? 'Correct' : 'Incorrect'}
                              </Badge>
                            </div>
                            <p className="font-medium text-cobalt-900">{q.question}</p>
                            <div className="space-y-1 pt-1">
                              {q.options.map((opt, oIdx) => (
                                <div
                                  key={oIdx}
                                  className={`p-1.5 rounded flex items-center gap-2 ${
                                    oIdx === q.correctOptionIndex
                                      ? 'bg-cobalt-100 font-semibold text-cobalt-950'
                                      : sub?.selectedOptionIndex === oIdx
                                      ? 'bg-red-100 text-red-950 line-through'
                                      : 'text-cloud-text-secondary'
                                  }`}
                                >
                                  <span>{String.fromCharCode(65 + oIdx)}.</span>
                                  <span>{opt}</span>
                                  {oIdx === q.correctOptionIndex && (
                                    <span className="text-[10px] text-tangerine-800 font-bold">
                                      (Correct Answer)
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                            <p className="text-cloud-text-secondary pt-2 border-t border-surface-border leading-relaxed">
                              <strong>Explanation:</strong> {q.explanation}
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex justify-end">
                      <Button variant="outline" size="sm" onClick={() => setEvaluatedQuiz(null)}>
                        Close Review & Return
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Launcher Card */}
              {!activeQuiz && !evaluatedQuiz && (
                <Card>
                  <CardHeader>
                    <CardTitle icon={Sparkles}>
                      <h2 className="text-base font-semibold text-cobalt-950">
                        Launch Diagnostic Practice Test
                      </h2>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-xs text-cloud-text-secondary">
                      Generates dynamic academic multiple-choice questions grounded in your course materials
                      using your configured BYOK model. Tests retention and identifies weak conceptual areas.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-content-primary mb-1">
                          Focus Topic
                        </label>
                        <select
                          className="w-full px-3 py-2 text-sm rounded-lg border border-cloud-border bg-cloud-white text-cloud-text placeholder-cobalt-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tangerine-600 focus-visible:ring-offset-2 focus:outline-none focus:ring-2 focus:ring-tangerine-600 focus:ring-offset-2"
                          value={quizTopic}
                          onChange={(e) => setQuizTopic(e.target.value)}
                        >
                          <option value="">Comprehensive Course Diagnostic</option>
                          {studyPlan?.topics?.map((t) => (
                            <option key={t._id} value={t.topic}>
                              {t.topic}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-content-primary mb-1">
                          Question Count
                        </label>
                        <select
                          className="w-full px-3 py-2 text-sm rounded-lg border border-cloud-border bg-cloud-white text-cloud-text placeholder-cobalt-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tangerine-600 focus-visible:ring-offset-2 focus:outline-none focus:ring-2 focus:ring-tangerine-600 focus:ring-offset-2"
                          value={quizQuestionCount}
                          onChange={(e) => setQuizQuestionCount(Number(e.target.value))}
                        >
                          <option value={3}>3 Questions (Quick Check)</option>
                          <option value={5}>5 Questions (Standard Diagnostic)</option>
                          <option value={10}>10 Questions (In-depth Evaluation)</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex justify-end pt-2">
                      <Button
                        variant="primary"
                        icon={generatingQuiz ? Spinner : Play}
                        disabled={generatingQuiz}
                        onClick={() => handleGenerateQuiz()}
                      >
                        {generatingQuiz ? 'Generating Questions...' : 'Generate Practice Test'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Past Tests History */}
              {!activeQuiz && !evaluatedQuiz && quizzes.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-cobalt-950">Previous Practice Test Results</h3>
                  <div className="grid grid-cols-1 gap-3">
                    {quizzes.map((q) => (
                      <Card key={q._id} className="p-4 flex items-center justify-between">
                        <div>
                          <div className="font-semibold text-sm text-cobalt-950">{q.title}</div>
                          <div className="text-xs text-cloud-text-secondary">
                            {new Date(q.createdAt).toLocaleDateString()} • {q.totalQuestions} Questions
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge variant={q.score >= 70 ? 'tangerine' : 'danger'}>
                            {q.score}% Score
                          </Badge>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setEvaluatedQuiz(q)}
                          >
                            View Review
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 6: EMBEDDED SUBJECT AI TUTOR */}
          {activeTab === 'tutor' && (
            <EmbeddedAITutor
              contextType="subject"
              contextId={selectedSubjectId}
              contextTitle={currentSubject?.name || 'Subject'}
              title="Subject AI Tutor"
            />
          )}
        </>
      )}

      {/* Edit Subject Exam Date Modal */}
      <Modal
        isOpen={isSubjectModalOpen}
        onClose={() => setIsSubjectModalOpen(false)}
        title="Exam Details & Daily Schedule"
      >
        <form onSubmit={handleSaveSubjectDetails} className="space-y-4">
          <Input
            label="Exam Date"
            type="date"
            value={editExamDate}
            onChange={(e) => setEditExamDate(e.target.value)}
          />

          <Input
            label="Available Daily Study Hours"
            type="number"
            step="0.5"
            min="0.5"
            max="24"
            value={editDailyHours}
            onChange={(e) => setEditDailyHours(e.target.value)}
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-surface-border">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsSubjectModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Details
            </Button>
          </div>
        </form>
      </Modal>

      {/* Upload Material Modal */}
      <Modal
        isOpen={isUploadModalOpen}
        onClose={() => !uploading && setIsUploadModalOpen(false)}
        title="Upload Course Document"
      >
        <form onSubmit={handleUploadMaterial} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-content-primary mb-1">
              Material Document Type
            </label>
            <select
              className="w-full px-3 py-2 text-sm rounded-lg border border-cloud-border bg-cloud-white text-cloud-text placeholder-cobalt-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tangerine-600 focus-visible:ring-offset-2 focus:outline-none focus:ring-2 focus:ring-tangerine-600 focus:ring-offset-2"
              value={uploadFileType}
              onChange={(e) => setUploadFileType(e.target.value)}
            >
              <option value="syllabus">Course Syllabus (Modules & Topics)</option>
              <option value="pyq">Previous Question Paper (PYQ)</option>
              <option value="notes">Study Notes / Lecture Slides</option>
            </select>
          </div>

          {uploadFileType === 'pyq' && (
            <Input
              label="Exam Year / Term (Optional)"
              placeholder="e.g. 2024 or Midterm 2025"
              value={uploadExamYear}
              onChange={(e) => setUploadExamYear(e.target.value)}
            />
          )}

          <div>
            <label className="block text-xs font-semibold text-content-primary mb-1">
              Select Document File (PDF, TXT, MD)
            </label>
            <input
              type="file"
              accept=".pdf,.txt,.md,.markdown"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  setUploadFileObj(file);
                  setUploadFilename(file.name);
                }
              }}
              className="w-full text-xs text-cloud-text-secondary file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-cobalt-50 file:text-cobalt-700 hover:file:bg-cobalt-100 cursor-pointer"
            />
          </div>

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-surface-border"></div>
            <span className="flex-shrink mx-3 text-xs text-content-tertiary">
              or paste text content directly
            </span>
            <div className="flex-grow border-t border-surface-border"></div>
          </div>

          <Input
            label="Document Title (if pasting text)"
            placeholder="e.g. Midterm 2024 Questions.txt"
            value={uploadFilename}
            onChange={(e) => setUploadFilename(e.target.value)}
          />

          <div>
            <label className="block text-xs font-semibold text-content-primary mb-1">
              Pasted Document Text
            </label>
            <textarea
              rows={4}
              className="w-full px-3 py-2 text-xs rounded-lg border border-cloud-border bg-cloud-white text-cloud-text placeholder-cobalt-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tangerine-600 focus-visible:ring-offset-2 focus:outline-none focus:ring-2 focus:ring-tangerine-600 focus:ring-offset-2"
              placeholder="Paste syllabus modules, course outline, or past examination questions here..."
              value={uploadTextContent}
              onChange={(e) => setUploadTextContent(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-surface-border">
            <Button
              type="button"
              variant="outline"
              disabled={uploading}
              onClick={() => setIsUploadModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={uploading}>
              {uploading ? 'Processing...' : 'Upload & Process'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default ExamRescuePage;
