import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { BotAvatar } from 'bot-avatars';
import {
  Headphones,
  Upload,
  BookOpen,
  Sparkles,
  FileAudio,
  FileVideo,
  FileText,
  HelpCircle,
  Clock,
  Layers,
  Play,
  RotateCw,
  Check,
  Trash2,
  Plus,
  Award,
  ChevronRight,
  ChevronDown,
  Layout,
  AlertCircle,
  File,
  Shuffle,
  BookmarkCheck,
  Flag,
  Filter,
  CheckCircle2,
  Send,
  Table,
  FileCode,
  RotateCcw,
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
import lectureLearningService from '../services/lectureLearning.service.js';
import MermaidViewer from '../components/MermaidViewer.jsx';

/**
 * Lecture-to-Learning Workspace
 *
 * Implements ERROR_03 Part A through F:
 * - Part A: Asynchronous long-running workflow polling without 15s premature timeout.
 * - Part B: 10-section Academic Smart Notes Guide (Overview, Working Principles, Examples, Tables, Exam Tips).
 * - Part C: High-yield active-recall Flashcards with difficulty & topic filtering, shuffle, mastery tracking.
 * - Part D: Interactive Oral Viva Voce Simulator with answer submission, BYOK rubric evaluation, score/10.
 * - Part E: Customizable MCQ Assessment (5, 10, 15, 20, custom counts), post-test breakdown & retry incorrect.
 * - Part F: Interactive visual Architecture Diagram with MermaidViewer (zoom, fullscreen, copy, code view).
 */
export function LectureToLearningPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSessionId = searchParams.get('sessionId') || '';

  // Sessions and active data
  const [sessions, setSessions] = useState([]);
  const [selectedSessionId, setSelectedSessionId] = useState(initialSessionId);
  const [sessionData, setSessionData] = useState(null);
  const [deliverables, setDeliverables] = useState(null);

  // UI state
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Modals: Session & Upload
  const [isNewSessionModalOpen, setIsNewSessionModalOpen] = useState(false);
  const [newSessionTitle, setNewSessionTitle] = useState('');
  const [newSessionDesc, setNewSessionDesc] = useState('');
  const [creatingSession, setCreatingSession] = useState(false);

  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadFileType, setUploadFileType] = useState('pdf');
  const [uploadFilename, setUploadFilename] = useState('');
  const [uploadTextContent, setUploadTextContent] = useState('');
  const [uploadFileObj, setUploadFileObj] = useState(null);
  const [uploading, setUploading] = useState(false);

  // Flashcards state
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [cardDifficultyFilter, setCardDifficultyFilter] = useState('All');
  const [cardTopicFilter, setCardTopicFilter] = useState('All');
  const [knownCards, setKnownCards] = useState(new Set());
  const [revisionCards, setRevisionCards] = useState(new Set());
  const [isGenerateCardsModalOpen, setIsGenerateCardsModalOpen] = useState(false);
  const [customCardCount, setCustomCardCount] = useState(10);
  const [customCardDifficulty, setCustomCardDifficulty] = useState('Mixed');
  const [generatingMoreCards, setGeneratingMoreCards] = useState(false);

  // Viva Voce state
  const [expandedVivaIndex, setExpandedVivaIndex] = useState(null);
  const [isVivaConfigModalOpen, setIsVivaConfigModalOpen] = useState(false);
  const [vivaCount, setVivaCount] = useState(5);
  const [vivaDifficulty, setVivaDifficulty] = useState('Mixed');
  const [vivaStyle, setVivaStyle] = useState('Conceptual');
  const [generatingViva, setGeneratingViva] = useState(false);
  const [vivaActiveIndex, setVivaActiveIndex] = useState(0);
  const [studentVivaAnswer, setStudentVivaAnswer] = useState('');
  const [evaluatingViva, setEvaluatingViva] = useState(false);
  const [vivaEvaluations, setVivaEvaluations] = useState({}); // questionId -> evaluation

  // MCQ Assessment state
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizIndex, setQuizIndex] = useState(0);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [evaluatedQuiz, setEvaluatedQuiz] = useState(null);
  const [isQuizConfigModalOpen, setIsQuizConfigModalOpen] = useState(false);
  const [quizCount, setQuizCount] = useState(5);
  const [quizDifficulty, setQuizDifficulty] = useState('Mixed');
  const [startingQuiz, setStartingQuiz] = useState(false);

  const tabs = [
    { id: 'overview', label: 'Overview & Files', icon: Headphones },
    { id: 'notes', label: 'Smart Notes', icon: BookOpen },
    { id: 'flashcards', label: 'Flashcards', icon: Sparkles },
    { id: 'viva', label: 'Viva Simulator', icon: HelpCircle },
    { id: 'assessment', label: 'MCQs & Evaluation', icon: Award },
    { id: 'diagram', label: 'Architecture Diagram', icon: Layout },
    { id: 'tutor', label: 'Lesson AI Tutor', icon: MessageSquare },
  ];

  // Fetch all sessions
  const fetchSessions = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await lectureLearningService.getSessions();
      setSessions(data);

      if (data.length > 0) {
        const matched = data.find((s) => s._id === initialSessionId) || data[0];
        setSelectedSessionId(matched._id);
        setSearchParams({ sessionId: matched._id });
      }
    } catch (err) {
      setError(err.message || 'Failed to load learning sessions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  // When selected session changes, fetch session details and deliverables
  useEffect(() => {
    if (!selectedSessionId) return;

    async function loadSessionDetails() {
      try {
        setError('');
        const [sessionObj, delivs] = await Promise.all([
          lectureLearningService.getSession(selectedSessionId),
          lectureLearningService.getSessionDeliverables(selectedSessionId).catch(() => null),
        ]);
        setSessionData(sessionObj);
        setDeliverables(delivs);
        setCurrentCardIndex(0);
        setIsCardFlipped(false);
        setActiveQuiz(null);
        setEvaluatedQuiz(null);
        setVivaActiveIndex(0);
        setStudentVivaAnswer('');
        setVivaEvaluations({});
      } catch (err) {
        setError(err.message || 'Failed to load session details.');
      }
    }

    loadSessionDetails();
  }, [selectedSessionId]);

  const handleSessionChange = (id) => {
    setSelectedSessionId(id);
    setSearchParams({ sessionId: id });
  };

  const handleCreateSession = async (e) => {
    e.preventDefault();
    if (!newSessionTitle.trim()) {
      setError('Session title is required.');
      return;
    }

    try {
      setCreatingSession(true);
      setError('');
      const created = await lectureLearningService.createSession({
        title: newSessionTitle.trim(),
        description: newSessionDesc.trim(),
      });

      setSessions((prev) => [created, ...prev]);
      setSelectedSessionId(created._id);
      setSearchParams({ sessionId: created._id });
      setNewSessionTitle('');
      setNewSessionDesc('');
      setIsNewSessionModalOpen(false);
      setSuccessMsg(`Session "${created.title}" created successfully.`);
    } catch (err) {
      setError(err.message || 'Failed to create learning session.');
    } finally {
      setCreatingSession(false);
    }
  };

  const handleDeleteSession = async (id) => {
    if (!window.confirm('Are you sure you want to delete this entire session and all generated notes?')) {
      return;
    }
    try {
      await lectureLearningService.deleteSession(id);
      const remaining = sessions.filter((s) => s._id !== id);
      setSessions(remaining);
      setSuccessMsg('Session deleted.');

      if (remaining.length > 0) {
        setSelectedSessionId(remaining[0]._id);
        setSearchParams({ sessionId: remaining[0]._id });
      } else {
        setSelectedSessionId('');
        setSessionData(null);
        setDeliverables(null);
      }
    } catch (err) {
      setError(err.message || 'Failed to delete session.');
    }
  };

  const handleUploadMaterial = async (e) => {
    e.preventDefault();
    if (!uploadFileObj && !uploadTextContent.trim()) {
      setError('Please select a media file or paste lecture transcript content.');
      return;
    }

    try {
      setUploading(true);
      setError('');

      if (uploadFileObj) {
        await lectureLearningService.uploadSessionMaterialFile(
          selectedSessionId,
          uploadFileObj,
          uploadFileType
        );
      } else {
        await lectureLearningService.uploadSessionMaterialText(selectedSessionId, {
          originalFilename: uploadFilename.trim() || `${uploadFileType}_lecture.txt`,
          fileType: uploadFileType,
          textContent: uploadTextContent,
        });
      }

      setUploadFileObj(null);
      setUploadTextContent('');
      setUploadFilename('');
      setIsUploadModalOpen(false);

      const updatedSession = await lectureLearningService.getSession(selectedSessionId);
      setSessionData(updatedSession);
      setSuccessMsg('Material processed and added to learning session.');
    } catch (err) {
      setError(err.message || 'Upload failed: ' + (err.message || ''));
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteMaterial = async (materialId) => {
    try {
      await lectureLearningService.deleteSessionMaterial(selectedSessionId, materialId);
      setSessionData((prev) => ({
        ...prev,
        materials: prev.materials.filter((m) => m._id !== materialId),
      }));
      setSuccessMsg('Material removed from session.');
    } catch (err) {
      setError(err.message || 'Failed to delete material.');
    }
  };

  // PART A: Reliable Long-running Execution & Polling
  const handleRunWorkflow = async () => {
    try {
      setProcessing(true);
      setError('');
      setProgressText('Validating session files & resolving BYOK key...');

      const stepDescriptions = {
        started: 'Validating session files & resolving BYOK key...',
        processMaterials: 'Extracting content from uploaded slides & documents...',
        normalizeContent: 'Normalizing multi-document content and preserving source tags...',
        buildSourceContext: 'Constructing token-bounded grounded academic context...',
        generateSmartNotes: 'Synthesizing comprehensive Smart Notes, working principles & formulas...',
        generateSummary: 'Generating executive 1-page session summary...',
        generateFlashcards: 'Formulating active-recall flashcard study deck...',
        generateMCQs: 'Composing diagnostic multiple-choice practice questions...',
        generateVivaQuestions: 'Designing oral viva examination questions and model rubrics...',
        generateDiagrams: 'Generating structured Mermaid architectural diagram...',
        generateKnowledgeEvaluation: 'Evaluating knowledge milestones and mastery criteria...',
        persistDeliverables: 'Validating schemas and persisting all learning resources...',
      };

      // Call process with async: true
      await lectureLearningService.processSession(selectedSessionId, { async: true });

      const startTime = Date.now();
      const maxWaitMs = 180000; // 3 minutes timeout

      const pollStatus = async () => {
        if (Date.now() - startTime > maxWaitMs) {
          setError('Workflow execution timed out after 3 minutes. Please retry.');
          setProcessing(false);
          setProgressText('');
          return;
        }

        try {
          const statusRes = await lectureLearningService.getSessionStatus(selectedSessionId);
          const status = statusRes.data?.status || statusRes.data?.sessionStatus;
          const currentStep = statusRes.data?.currentStep;

          if (currentStep && stepDescriptions[currentStep]) {
            setProgressText(stepDescriptions[currentStep]);
          }

          if (status === 'ready' || status === 'completed') {
            const result = await lectureLearningService.getSessionDeliverables(selectedSessionId);
            setDeliverables(result);
            setSessionData((prev) => ({ ...prev, status: 'ready' }));
            setActiveTab('notes');
            setSuccessMsg('Lecture-to-Learning workflow completed successfully! All resources ready.');
            setProcessing(false);
            setProgressText('');
            return;
          }

          if (status === 'failed') {
            const failureReason =
              statusRes.data?.error ||
              'Processing failed. Please ensure your BYOK provider key is configured and valid.';
            setError(failureReason);
            setProcessing(false);
            setProgressText('');
            return;
          }

          // Continue polling
          setTimeout(pollStatus, 1500);
        } catch {
          setTimeout(pollStatus, 2000);
        }
      };

      setTimeout(pollStatus, 1500);
    } catch (err) {
      setError(err.message || 'Processing failed. Please ensure your BYOK key is configured.');
      setProcessing(false);
      setProgressText('');
    }
  };

  // PART C: Flashcards Quality & Mastery Tracking
  const filteredFlashcards = useMemo(() => {
    if (!deliverables?.flashcards) return [];
    return deliverables.flashcards.filter((card) => {
      const matchDiff = cardDifficultyFilter === 'All' || card.difficulty === cardDifficultyFilter;
      const matchTopic = cardTopicFilter === 'All' || card.concept === cardTopicFilter;
      return matchDiff && matchTopic;
    });
  }, [deliverables?.flashcards, cardDifficultyFilter, cardTopicFilter]);

  const uniqueTopics = useMemo(() => {
    if (!deliverables?.flashcards) return [];
    const topics = new Set(deliverables.flashcards.map((c) => c.concept).filter(Boolean));
    return Array.from(topics);
  }, [deliverables?.flashcards]);

  const handleShuffleCards = () => {
    if (!deliverables?.flashcards) return;
    const shuffled = [...deliverables.flashcards].sort(() => Math.random() - 0.5);
    setDeliverables((prev) => ({ ...prev, flashcards: shuffled }));
    setCurrentCardIndex(0);
    setIsCardFlipped(false);
    setSuccessMsg('Flashcards shuffled.');
  };

  const handleToggleKnown = (cardId) => {
    setKnownCards((prev) => {
      const next = new Set(prev);
      if (next.has(cardId)) {
        next.delete(cardId);
      } else {
        next.add(cardId);
        setRevisionCards((rev) => {
          const rNext = new Set(rev);
          rNext.delete(cardId);
          return rNext;
        });
      }
      return next;
    });
  };

  const handleToggleRevision = (cardId) => {
    setRevisionCards((prev) => {
      const next = new Set(prev);
      if (next.has(cardId)) {
        next.delete(cardId);
      } else {
        next.add(cardId);
        setKnownCards((k) => {
          const kNext = new Set(k);
          kNext.delete(cardId);
          return kNext;
        });
      }
      return next;
    });
  };

  const handleGenerateMoreCards = async () => {
    try {
      setGeneratingMoreCards(true);
      setError('');
      const newCards = await lectureLearningService.generateMoreFlashcards(selectedSessionId, {
        count: customCardCount,
        difficulty: customCardDifficulty,
        append: true,
      });

      setDeliverables((prev) => ({ ...prev, flashcards: newCards }));
      setIsGenerateCardsModalOpen(false);
      setSuccessMsg(`Generated ${customCardCount} new flashcards successfully.`);
    } catch (err) {
      setError(err.message || 'Failed to generate additional flashcards.');
    } finally {
      setGeneratingMoreCards(false);
    }
  };

  // PART D: Viva Simulator Practice & Real-time Evaluation
  const handleGenerateViva = async () => {
    try {
      setGeneratingViva(true);
      setError('');
      const questions = await lectureLearningService.generateVivaQuestions(selectedSessionId, {
        count: vivaCount,
        difficulty: vivaDifficulty,
        style: vivaStyle,
      });

      setDeliverables((prev) => ({ ...prev, viva: questions }));
      setIsVivaConfigModalOpen(false);
      setVivaActiveIndex(0);
      setStudentVivaAnswer('');
      setVivaEvaluations({});
      setSuccessMsg(`Generated ${questions.length} viva voce questions.`);
    } catch (err) {
      setError(err.message || 'Failed to generate viva questions.');
    } finally {
      setGeneratingViva(false);
    }
  };

  const handleEvaluateStudentVivaAnswer = async () => {
    if (!studentVivaAnswer.trim()) {
      setError('Please type or speak your oral response before submitting for evaluation.');
      return;
    }

    const currentQ = deliverables?.viva?.[vivaActiveIndex];
    if (!currentQ) return;

    try {
      setEvaluatingViva(true);
      setError('');
      const evalResult = await lectureLearningService.evaluateVivaAnswer(selectedSessionId, {
        question: currentQ.question,
        studentAnswer: studentVivaAnswer.trim(),
        rubric: currentQ.scoringCriteria || currentQ.keyGradingPoints || [],
        modelAnswer: currentQ.modelAnswer,
        topic: currentQ.concept || sessionData?.title,
      });

      setVivaEvaluations((prev) => ({
        ...prev,
        [currentQ.id || vivaActiveIndex]: evalResult,
      }));
      setSuccessMsg('Viva answer evaluated with feedback.');
    } catch (err) {
      setError(err.message || 'Evaluation failed. Please check your BYOK provider settings.');
    } finally {
      setEvaluatingViva(false);
    }
  };

  // PART E: Custom MCQ Evaluation
  const handleStartCustomQuiz = async () => {
    try {
      setStartingQuiz(true);
      setError('');
      const quiz = await lectureLearningService.startSessionQuiz(selectedSessionId, {
        questionCount: quizCount,
        difficulty: quizDifficulty,
      });

      setActiveQuiz(quiz);
      setEvaluatedQuiz(null);
      setQuizAnswers({});
      setQuizIndex(0);
      setIsQuizConfigModalOpen(false);
      setActiveTab('assessment');
    } catch (err) {
      setError(err.message || 'Failed to start customized diagnostic test.');
    } finally {
      setStartingQuiz(false);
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

      const evaluated = await lectureLearningService.submitSessionQuiz(selectedSessionId, {
        assessmentId: activeQuiz._id,
        answers,
      });

      setEvaluatedQuiz(evaluated);
      setActiveQuiz(null);
    } catch (err) {
      setError(err.message || 'Failed to evaluate quiz.');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const handleRetryIncorrect = () => {
    if (!evaluatedQuiz) return;
    const incorrectQs = evaluatedQuiz.questions.filter((q, idx) => {
      const sub = evaluatedQuiz.submissions?.[idx];
      return !sub?.isCorrect;
    });

    if (incorrectQs.length === 0) {
      setSuccessMsg('Great job! You answered all questions correctly.');
      return;
    }

    setActiveQuiz({
      _id: evaluatedQuiz._id,
      title: `Retry Incorrect Questions (${incorrectQs.length})`,
      questions: incorrectQs,
    });
    setEvaluatedQuiz(null);
    setQuizAnswers({});
    setQuizIndex(0);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Workspace Hero Clay Card with Top-Right Unified Control Cluster */}
      <div className="clay-surface-ivory p-6 space-y-5 clay-reveal">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-4">
            <BotAvatar
              type="flower"
              color="#E06D53"
              size={36}
              state={processing ? 'working' : 'default'}
              seed={selectedSessionId}
              aria-label="Lecture-to-Learning Agent"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold text-clay-forest">Lecture-to-Learning Agent</h1>
                <Badge variant="sage">AI Workspace</Badge>
              </div>
              <p className="text-xs sm:text-sm text-clay-olive mt-0.5">
                Transform lecture audio, video, slides, and notes into Smart Notes, Flashcards, Viva rubrics, and Diagrams.
              </p>
            </div>
          </div>

          {/* Top-Right Unified Control Cluster */}
          <div className="flex flex-wrap items-center gap-2.5">
            {sessions.length > 0 && (
              <select
                className="clay-recessed-ivory rounded-full px-4 py-2 text-xs sm:text-sm font-bold text-clay-forest"
                value={selectedSessionId}
                onChange={(e) => handleSessionChange(e.target.value)}
              >
                {sessions.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.title} ({s.materials?.length || 0} files)
                  </option>
                ))}
              </select>
            )}

            {sessions.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                icon={Upload}
                onClick={() => setIsUploadModalOpen(true)}
              >
                Upload Material
              </Button>
            )}

            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={() => setIsNewSessionModalOpen(true)}
            >
              New Session
            </Button>
          </div>
        </div>

        {sessions.length > 0 && (
          <Tabs
            tabs={tabs}
            activeTab={activeTab}
            onChange={(tab) => {
              setActiveTab(tab);
              setError('');
            }}
          />
        )}
      </div>

      {/* Global Alerts */}
      {error && (
        <div className="space-y-2">
          <Alert variant="error" title="Session Action Error" message={error} onClose={() => setError('')} />
          <div className="flex justify-end">
            <Button
              variant="outline"
              size="sm"
              icon={RotateCcw}
              disabled={processing}
              onClick={handleRunWorkflow}
            >
              Retry Workflow Execution
            </Button>
          </div>
        </div>
      )}
      {successMsg && <Alert variant="success" message={successMsg} onClose={() => setSuccessMsg('')} />}

      {/* No Sessions Empty State */}
      {sessions.length === 0 && !loading && (
        <Card>
          <CardContent>
            <EmptyState
              icon={Headphones}
              title="No learning sessions yet"
              description="Create a session to upload lectures, audio recordings, or slide decks and generate academic deliverables."
              actionLabel="Create First Session"
              onAction={() => setIsNewSessionModalOpen(true)}
            />
          </CardContent>
        </Card>
      )}

      {/* Main Workspace Content */}
      {sessions.length > 0 && (
        <>

          {/* TAB 1: OVERVIEW & FILES */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Session Summary Card */}
              <Card>
                <CardHeader>
                  <CardTitle icon={Headphones}>
                    <div className="flex items-center justify-between w-full">
                      <div>
                        <h2 className="text-base font-bold text-cobalt-950">
                          {sessionData?.title || 'Session Overview'}
                        </h2>
                        <p className="text-xs text-content-secondary">
                          {sessionData?.description || 'No session description provided.'}
                        </p>
                      </div>
                      <Badge variant={sessionData?.status === 'ready' ? 'purple' : 'navy'}>
                        {sessionData?.status ? sessionData.status.toUpperCase() : 'CREATED'}
                      </Badge>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 rounded-lg bg-surface-bg border border-surface-border">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-tangerine-600" />
                        <h3 className="text-sm font-bold text-cobalt-950">
                          {deliverables?.notes ? 'Update Learning Deliverables' : 'Generate Learning Deliverables'}
                        </h3>
                      </div>
                      <p className="text-xs text-content-secondary">
                        Executes 15-node LangGraph pipeline: Smart Notes, Flashcards, MCQs, Viva rubrics, and Diagrams.
                      </p>
                    </div>

                    <Button
                      variant="primary"
                      icon={processing ? Spinner : Play}
                      disabled={processing || !sessionData?.materials?.length}
                      onClick={handleRunWorkflow}
                    >
                      {processing ? 'Processing...' : deliverables?.notes ? 'Re-generate Resources' : 'Generate Learning Resources'}
                    </Button>
                  </div>

                  {processing && (
                    <div className="p-3 bg-tangerine-50 rounded-lg border border-tangerine-200 flex items-center gap-3 text-xs text-tangerine-900 font-medium animate-pulse">
                      <Spinner size="sm" />
                      <span>{progressText}</span>
                    </div>
                  )}

                  <div className="flex justify-between items-center pt-2">
                    <button
                      type="button"
                      onClick={() => handleDeleteSession(selectedSessionId)}
                      className="text-xs text-content-tertiary hover:text-red-600 flex items-center gap-1 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Session</span>
                    </button>

                    <Button
                      variant="outline"
                      size="sm"
                      icon={Upload}
                      onClick={() => setIsUploadModalOpen(true)}
                    >
                      Upload Lecture File
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Uploaded Materials List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-cobalt-950">
                    Attached Materials ({sessionData?.materials?.length || 0})
                  </h3>
                </div>

                {!sessionData?.materials || sessionData.materials.length === 0 ? (
                  <Card>
                    <CardContent>
                      <EmptyState
                        icon={Upload}
                        title="No lecture materials uploaded"
                        description="Upload your lecture audio recordings (MP3/WAV), video (MP4), slides (PDF/PPTX), or transcripts to generate resources."
                        actionLabel="Upload Material"
                        onAction={() => setIsUploadModalOpen(true)}
                      />
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {sessionData.materials.map((mat) => {
                      const isAudio = mat.fileType === 'mp3' || mat.fileType === 'wav' || mat.fileType === 'm4a';
                      const isVideo = mat.fileType === 'mp4';
                      const isSlide = mat.fileType === 'pptx' || mat.fileType === 'ppt' || mat.fileType === 'pdf';
                      const Icon = isAudio ? FileAudio : isVideo ? FileVideo : isSlide ? FileText : File;

                      return (
                        <Card key={mat._id} className="p-4 flex flex-col justify-between">
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2 truncate">
                                <Icon className="w-4 h-4 text-tangerine-600 flex-shrink-0" />
                                <span className="text-xs font-bold text-cobalt-950 truncate">
                                  {mat.originalFilename}
                                </span>
                              </div>
                              <Badge variant="tangerine" className="text-[10px] uppercase">
                                {mat.fileType}
                              </Badge>
                            </div>

                            <p className="text-[11px] text-content-secondary line-clamp-2">
                              {mat.extractedText?.slice(0, 100) || 'Content processed and ready.'}...
                            </p>
                          </div>

                          <div className="flex justify-end pt-3 mt-3 border-t border-surface-border">
                            <button
                              type="button"
                              onClick={() => handleDeleteMaterial(mat._id)}
                              className="text-xs text-content-tertiary hover:text-red-600 flex items-center gap-1 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: SMART NOTES (PART B OVERHAUL) */}
          {activeTab === 'notes' && (
            <div className="space-y-6">
              {!deliverables?.notes ? (
                <Card>
                  <CardContent>
                    <EmptyState
                      icon={BookOpen}
                      title="No Smart Notes generated yet"
                      description="Generate learning resources from the Overview tab to view structured academic study notes."
                      actionLabel="Go to Overview"
                      onAction={() => setActiveTab('overview')}
                    />
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-6">
                  {/* Topic Overview Hero */}
                  <Card className="border-tangerine-200 bg-gradient-to-br from-white to-tangerine-50/20">
                    <CardHeader>
                      <CardTitle icon={BookOpen}>
                        <div className="space-y-1">
                          <span className="text-[11px] font-bold text-tangerine-700 uppercase tracking-wider block">
                            Academic Examination Study Guide
                          </span>
                          <h2 className="text-lg font-bold text-cobalt-950">
                            {deliverables.notes.topicOverview?.topicName || deliverables.notes.title || sessionData?.title}
                          </h2>
                        </div>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-xs text-cobalt-900 leading-relaxed bg-cloud-white p-4 rounded-xl border border-surface-border">
                        {deliverables.notes.topicOverview?.introduction || deliverables.notes.summary}
                      </p>

                      {deliverables.notes.topicOverview?.whyItMatters && (
                        <div className="p-3 bg-tangerine-50/60 rounded-xl border border-tangerine-200/80 text-xs">
                          <span className="font-bold text-tangerine-900 block mb-0.5">Why This Concept Matters:</span>
                          <span className="text-cobalt-800">{deliverables.notes.topicOverview.whyItMatters}</span>
                        </div>
                      )}

                      {deliverables.notes.topicOverview?.learningObjectives?.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          <span className="text-xs font-bold text-cobalt-900 block">Learning Objectives:</span>
                          <div className="flex flex-wrap gap-2">
                            {deliverables.notes.topicOverview.learningObjectives.map((obj, i) => (
                              <Badge key={i} variant="tangerine" className="text-xs">
                                &bull; {obj}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Detailed Explanation Sections */}
                  {deliverables.notes.detailedExplanation?.length > 0 && (
                    <div className="space-y-4">
                      <h3 className="text-sm font-bold text-cobalt-950 flex items-center gap-2">
                        <Layers className="w-4 h-4 text-tangerine-600" />
                        <span>Detailed Academic Explanations &amp; Mechanisms</span>
                      </h3>

                      <div className="space-y-4">
                        {deliverables.notes.detailedExplanation.map((sec, idx) => (
                          <Card key={idx} className="p-5 space-y-3">
                            <div className="border-b border-surface-border pb-2">
                              <h4 className="text-sm font-bold text-cobalt-950">{sec.heading}</h4>
                              {sec.subheading && (
                                <p className="text-xs text-tangerine-700 font-medium mt-0.5">{sec.subheading}</p>
                              )}
                            </div>

                            <p className="text-xs text-cobalt-900 leading-relaxed whitespace-pre-line">
                              {sec.explanation}
                            </p>

                            {sec.terminology?.length > 0 && (
                              <div className="p-3 bg-surface-bg rounded-lg border border-surface-border space-y-1 text-xs">
                                <span className="font-bold text-cobalt-950 block">Key Terminology:</span>
                                <ul className="list-disc list-inside space-y-0.5 text-content-secondary">
                                  {sec.terminology.map((term, tIdx) => (
                                    <li key={tIdx}>{term}</li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {sec.examples?.length > 0 && (
                              <div className="p-3 bg-tangerine-50/40 rounded-lg border border-tangerine-100 text-xs">
                                <span className="font-bold text-tangerine-900 block mb-1">Illustrative Example:</span>
                                {sec.examples.map((ex, exIdx) => (
                                  <p key={exIdx} className="text-cobalt-800 italic">
                                    &ldquo;{ex}&rdquo;
                                  </p>
                                ))}
                              </div>
                            )}
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Important Definitions */}
                  {deliverables.notes.importantDefinitions?.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="text-sm font-bold text-cobalt-950 flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-tangerine-600" />
                        <span>Important Definitions</span>
                      </h3>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {deliverables.notes.importantDefinitions.map((d, i) => (
                          <Card key={i} className="p-4 space-y-1.5 bg-surface-bg border-surface-border">
                            <span className="text-xs font-bold text-cobalt-950 block">{d.term}</span>
                            <p className="text-xs text-content-secondary leading-relaxed">
                              {d.definition}
                            </p>
                            {d.simpleExplanation && d.simpleExplanation !== d.definition && (
                              <p className="text-[11px] text-tangerine-700 pt-1 border-t border-surface-border">
                                <strong>Intuitive Explanation:</strong> {d.simpleExplanation}
                              </p>
                            )}
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Working Principles & Mechanisms */}
                  {deliverables.notes.workingPrinciples?.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="text-sm font-bold text-cobalt-950 flex items-center gap-2">
                        <Clock className="w-4 h-4 text-tangerine-600" />
                        <span>Step-by-Step Working Principles &amp; Governing Rules</span>
                      </h3>

                      <div className="space-y-3">
                        {deliverables.notes.workingPrinciples.map((wp, i) => (
                          <Card key={i} className="p-4 space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-tangerine-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
                                {wp.stepNumber || i + 1}
                              </span>
                              <h4 className="text-xs font-bold text-cobalt-950">{wp.title}</h4>
                            </div>
                            <p className="text-xs text-content-secondary leading-relaxed pl-7">
                              {wp.mechanism}
                            </p>
                            {wp.formulaOrRule && (
                              <div className="ml-7 p-2.5 bg-cobalt-950 rounded-lg text-cobalt-300 font-mono text-xs">
                                <strong>Rule / Formula:</strong> {wp.formulaOrRule}
                              </div>
                            )}
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Comparison Tables */}
                  {deliverables.notes.comparisonTables?.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="text-sm font-bold text-cobalt-950 flex items-center gap-2">
                        <Table className="w-4 h-4 text-tangerine-600" />
                        <span>Concept Comparison Tables</span>
                      </h3>

                      {deliverables.notes.comparisonTables.map((tbl, i) => (
                        <Card key={i} className="overflow-hidden">
                          <CardHeader className="py-3 bg-surface-bg border-b border-surface-border">
                            <h4 className="text-xs font-bold text-cobalt-950">{tbl.title}</h4>
                          </CardHeader>
                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead>
                                <tr className="border-b border-surface-border bg-tangerine-50/50">
                                  {tbl.headers?.map((h, hIdx) => (
                                    <th key={hIdx} className="p-3 font-bold text-cobalt-950">
                                      {h}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {tbl.rows?.map((row, rIdx) => (
                                  <tr key={rIdx} className="border-b border-surface-border hover:bg-surface-bg/50">
                                    {row.map((cell, cIdx) => (
                                      <td key={cIdx} className="p-3 text-content-secondary">
                                        {cell}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}

                  {/* University Examination Points & Quick Revision */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {deliverables.notes.examinationPoints && (
                      <Card className="p-5 space-y-3 border-tangerine-200 bg-tangerine-50/20">
                        <h4 className="text-xs font-bold text-tangerine-900 uppercase tracking-wide">
                          High-Yield Examination Tips
                        </h4>
                        {deliverables.notes.examinationPoints.shortAnswerTips?.length > 0 && (
                          <div className="space-y-1 text-xs">
                            <span className="font-bold text-cobalt-900 block">Short Answer Preparation (2-Mark):</span>
                            <ul className="list-disc list-inside space-y-1 text-cobalt-800">
                              {deliverables.notes.examinationPoints.shortAnswerTips.map((tip, i) => (
                                <li key={i}>{tip}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {deliverables.notes.examinationPoints.longAnswerOutline?.length > 0 && (
                          <div className="space-y-1 text-xs pt-2 border-t border-tangerine-100">
                            <span className="font-bold text-cobalt-900 block">Long Answer Answer Structure (10-Mark):</span>
                            <ol className="list-decimal list-inside space-y-1 text-cobalt-800">
                              {deliverables.notes.examinationPoints.longAnswerOutline.map((point, i) => (
                                <li key={i}>{point}</li>
                              ))}
                            </ol>
                          </div>
                        )}
                      </Card>
                    )}

                    {deliverables.notes.quickRevision?.length > 0 && (
                      <Card className="p-5 space-y-3 border-surface-border bg-surface-bg">
                        <h4 className="text-xs font-bold text-cobalt-950 uppercase tracking-wide">
                          Quick Revision Checklist
                        </h4>
                        <ul className="space-y-2 text-xs">
                          {deliverables.notes.quickRevision.map((point, i) => (
                            <li key={i} className="flex items-start gap-2 text-cobalt-800">
                              <CheckCircle2 className="w-4 h-4 text-tangerine-600 shrink-0 mt-0.5" />
                              <span>{point}</span>
                            </li>
                          ))}
                        </ul>
                      </Card>
                    )}
                  </div>

                  {/* Source References Citations */}
                  {deliverables.notes.sourceReferences?.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 text-xs">
                      <span className="font-bold text-cobalt-950">Source Citations:</span>
                      {deliverables.notes.sourceReferences.map((ref, idx) => (
                        <Badge key={idx} variant="tangerine">
                          {ref.filename} {ref.pageOrSlide ? `(${ref.pageOrSlide})` : ''}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: FLASHCARDS (PART C OVERHAUL) */}
          {activeTab === 'flashcards' && (
            <div className="space-y-6">
              {!deliverables?.flashcards || deliverables.flashcards.length === 0 ? (
                <Card>
                  <CardContent>
                    <EmptyState
                      icon={Sparkles}
                      title="No Flashcards generated yet"
                      description="Generate learning resources from the Overview tab to view active recall flashcards."
                      actionLabel="Go to Overview"
                      onAction={() => setActiveTab('overview')}
                    />
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-6 max-w-xl mx-auto">
                  {/* Controls Toolbar: Filters, Shuffle & Generate More */}
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-surface-bg rounded-xl border border-surface-border text-xs">
                    <div className="flex items-center gap-2">
                      <Filter className="w-3.5 h-3.5 text-content-tertiary" />
                      <select
                        value={cardDifficultyFilter}
                        onChange={(e) => {
                          setCardDifficultyFilter(e.target.value);
                          setCurrentCardIndex(0);
                        }}
                        className="bg-cloud-white border border-surface-border text-cobalt-900 rounded p-1 text-xs"
                      >
                        <option value="All">All Difficulties</option>
                        <option value="Easy">Easy</option>
                        <option value="Medium">Medium</option>
                        <option value="Hard">Hard</option>
                      </select>

                      {uniqueTopics.length > 0 && (
                        <select
                          value={cardTopicFilter}
                          onChange={(e) => {
                            setCardTopicFilter(e.target.value);
                            setCurrentCardIndex(0);
                          }}
                          className="bg-cloud-white border border-surface-border text-cobalt-900 rounded p-1 text-xs max-w-[140px] truncate"
                        >
                          <option value="All">All Topics</option>
                          {uniqueTopics.map((t, idx) => (
                            <option key={idx} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="sm" icon={Shuffle} onClick={handleShuffleCards}>
                        Shuffle
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        icon={Plus}
                        onClick={() => setIsGenerateCardsModalOpen(true)}
                      >
                        Generate More
                      </Button>
                    </div>
                  </div>

                  {/* Mastery Progress Bar */}
                  <div className="flex items-center justify-between text-xs text-content-secondary px-1">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1 text-tangerine-700 font-semibold">
                        <BookmarkCheck className="w-3.5 h-3.5 text-tangerine-600" />
                        <span>{knownCards.size} Known</span>
                      </span>
                      <span className="flex items-center gap-1 text-tangerine-700 font-semibold">
                        <Flag className="w-3.5 h-3.5 text-tangerine-500" />
                        <span>{revisionCards.size} Needs Revision</span>
                      </span>
                    </div>

                    <span className="font-mono">
                      Card {filteredFlashcards.length ? currentCardIndex + 1 : 0} of {filteredFlashcards.length}
                    </span>
                  </div>

                  {/* Active Card Container */}
                  {filteredFlashcards.length === 0 ? (
                    <div className="text-center p-8 bg-surface-bg rounded-xl border border-surface-border text-xs text-content-secondary">
                      No cards match the active filters.
                    </div>
                  ) : (
                    (() => {
                      const card = filteredFlashcards[currentCardIndex];
                      const isKnown = knownCards.has(card.id || currentCardIndex);
                      const isRev = revisionCards.has(card.id || currentCardIndex);

                      return (
                        <div className="space-y-4">
                          <div
                            onClick={() => setIsCardFlipped(!isCardFlipped)}
                            className="min-h-[260px] bg-cloud-white border border-surface-border rounded-2xl p-6 sm:p-8 flex flex-col justify-between cursor-pointer select-none shadow-sm hover:border-tangerine-400 transition-all"
                          >
                            <div className="flex items-center justify-between">
                              <Badge variant="tangerine">{card.concept || 'Concept'}</Badge>
                              <Badge variant={card.difficulty === 'Hard' ? 'danger' : 'tangerine'}>
                                {card.difficulty || 'Medium'}
                              </Badge>
                            </div>

                            <div className="py-6 text-center space-y-3">
                              <span className="text-[10px] font-bold text-content-tertiary uppercase tracking-wider block">
                                {isCardFlipped ? 'Answer & Explanation' : 'Question / Prompt'}
                              </span>
                              <p className="text-base sm:text-lg font-bold text-cobalt-950 leading-relaxed">
                                {isCardFlipped ? card.back : card.front}
                              </p>

                              {isCardFlipped && card.example && (
                                <p className="text-xs text-tangerine-700 italic pt-2">
                                  <strong>Example:</strong> {card.example}
                                </p>
                              )}
                            </div>

                            <div className="text-center text-[11px] text-content-tertiary">
                              Click card to {isCardFlipped ? 'view question' : 'reveal answer'}
                            </div>
                          </div>

                          {/* Card Mastery & Navigation Actions */}
                          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                            <div className="flex items-center gap-2">
                              <Button
                                variant={isKnown ? 'primary' : 'outline'}
                                size="sm"
                                icon={Check}
                                onClick={() => handleToggleKnown(card.id || currentCardIndex)}
                              >
                                {isKnown ? 'Marked Known' : 'Mark Known'}
                              </Button>
                              <Button
                                variant={isRev ? 'secondary' : 'outline'}
                                size="sm"
                                icon={Flag}
                                onClick={() => handleToggleRevision(card.id || currentCardIndex)}
                              >
                                {isRev ? 'Flagged for Revision' : 'Needs Revision'}
                              </Button>
                            </div>

                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={currentCardIndex === 0}
                                onClick={() => {
                                  setCurrentCardIndex((prev) => Math.max(0, prev - 1));
                                  setIsCardFlipped(false);
                                }}
                              >
                                &larr; Prev
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={currentCardIndex >= filteredFlashcards.length - 1}
                                onClick={() => {
                                  setCurrentCardIndex((prev) => Math.min(filteredFlashcards.length - 1, prev + 1));
                                  setIsCardFlipped(false);
                                }}
                              >
                                Next &rarr;
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })()
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: VIVA SIMULATOR (PART D OVERHAUL) */}
          {activeTab === 'viva' && (
            <div className="space-y-6">
              {!deliverables?.viva || deliverables.viva.length === 0 ? (
                <Card>
                  <CardContent>
                    <EmptyState
                      icon={HelpCircle}
                      title="No Viva questions generated yet"
                      description="Configure and generate oral examination questions to simulate university viva evaluations."
                      actionLabel="Configure Viva Voce"
                      onAction={() => setIsVivaConfigModalOpen(true)}
                    />
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-6">
                  {/* Top Bar with Configure Button */}
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-bold text-cobalt-950">Oral Viva Voce Simulator</h2>
                      <p className="text-xs text-content-secondary">
                        Practice answering oral exam questions. Submit your spoken or written responses for instant rubric-based AI grading.
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      icon={Plus}
                      onClick={() => setIsVivaConfigModalOpen(true)}
                    >
                      New Viva Config
                    </Button>
                  </div>

                  {/* Interactive Oral Practice Runner */}
                  {(() => {
                    const currentViva = deliverables.viva[vivaActiveIndex];
                    const evalRecord = vivaEvaluations[currentViva?.id || vivaActiveIndex];

                    return (
                      <Card className="border-tangerine-300 shadow-md">
                        <CardHeader className="bg-surface-bg/50 border-b border-surface-border">
                          <div className="flex items-center justify-between w-full">
                            <div className="flex items-center gap-2">
                              <span className="w-6 h-6 rounded-full bg-tangerine-600 text-white flex items-center justify-center text-xs font-bold">
                                {vivaActiveIndex + 1}
                              </span>
                              <Badge variant="tangerine">{currentViva?.concept || 'Conceptual'}</Badge>
                              <Badge variant={currentViva?.difficulty === 'Hard' ? 'danger' : 'purple'}>
                                {currentViva?.difficulty || 'Medium'}
                              </Badge>
                            </div>
                            <span className="text-xs text-content-secondary font-mono">
                              Question {vivaActiveIndex + 1} of {deliverables.viva.length}
                            </span>
                          </div>
                        </CardHeader>
                        <CardContent className="p-6 space-y-5">
                          {/* Question Text */}
                          <div className="p-4 bg-cloud-white rounded-xl border border-surface-border">
                            <span className="text-[10px] font-bold text-tangerine-700 uppercase tracking-wider block mb-1">
                              Examiner Oral Question:
                            </span>
                            <p className="text-sm font-bold text-cobalt-950 leading-relaxed">
                              {currentViva?.question}
                            </p>
                          </div>

                          {/* Student Oral Response Textarea */}
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-cobalt-900 block">
                              Your Oral Response:
                            </label>
                            <textarea
                              rows={4}
                              value={studentVivaAnswer}
                              onChange={(e) => setStudentVivaAnswer(e.target.value)}
                              placeholder="Type your spoken answer here as if you were answering the professor..."
                              className="w-full p-3.5 text-xs text-cobalt-950 bg-surface-bg border border-surface-border rounded-xl focus:outline-none focus:ring-2 focus:ring-tangerine-500 leading-relaxed resize-none"
                            />
                            <div className="flex justify-between items-center text-[11px] text-content-tertiary">
                              <span>Be precise with technical terminology and mechanisms.</span>
                              <Button
                                variant="primary"
                                size="sm"
                                icon={evaluatingViva ? Spinner : Send}
                                disabled={evaluatingViva || !studentVivaAnswer.trim()}
                                onClick={handleEvaluateStudentVivaAnswer}
                              >
                                {evaluatingViva ? 'Evaluating...' : 'Submit Oral Answer'}
                              </Button>
                            </div>
                          </div>

                          {/* Instant Evaluation Report Card */}
                          {evalRecord && (
                            <div className="p-5 rounded-xl border border-tangerine-200 bg-tangerine-50/30 space-y-3 animate-fadeIn">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-tangerine-900 uppercase tracking-wide">
                                  Oral Examination Evaluation
                                </span>
                                <Badge
                                  variant={evalRecord.score >= 7 ? 'purple' : evalRecord.score >= 5 ? 'warning' : 'danger'}
                                  className="text-xs font-bold"
                                >
                                  Score: {evalRecord.score} / 10 &middot; {evalRecord.conceptualAccuracy}
                                </Badge>
                              </div>

                              {/* Progress bar */}
                              <div className="w-full bg-tangerine-100 rounded-full h-2 overflow-hidden">
                                <div
                                  className="bg-tangerine-600 h-2 rounded-full transition-all duration-300"
                                  style={{ width: `${Math.min(evalRecord.score * 10, 100)}%` }}
                                />
                              </div>

                              {evalRecord.missingPoints?.length > 0 && (
                                <div className="space-y-1 text-xs">
                                  <span className="font-bold text-red-900">Missing Key Points:</span>
                                  <ul className="list-disc list-inside space-y-0.5 text-red-950">
                                    {evalRecord.missingPoints.map((mp, i) => (
                                      <li key={i}>{mp}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {evalRecord.constructiveFeedback && (
                                <p className="text-xs text-cobalt-900 leading-relaxed">
                                  <strong>Feedback:</strong> {evalRecord.constructiveFeedback}
                                </p>
                              )}

                              {/* Model Answer Reveal */}
                              <div className="pt-2 border-t border-tangerine-200">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedVivaIndex(expandedVivaIndex === vivaActiveIndex ? null : vivaActiveIndex)
                                  }
                                  className="text-xs text-tangerine-700 hover:text-tangerine-900 font-semibold flex items-center gap-1"
                                >
                                  <span>{expandedVivaIndex === vivaActiveIndex ? 'Hide Model Answer' : 'Reveal Model Answer'}</span>
                                  {expandedVivaIndex === vivaActiveIndex ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                                </button>
                                {expandedVivaIndex === vivaActiveIndex && (
                                  <p className="mt-2 text-xs text-content-secondary bg-cloud-white p-3 rounded-lg border border-surface-border leading-relaxed">
                                    {evalRecord.modelAnswer || currentViva?.modelAnswer}
                                  </p>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Navigation between viva questions */}
                          <div className="flex justify-between items-center pt-3 border-t border-surface-border">
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={vivaActiveIndex === 0}
                              onClick={() => {
                                setVivaActiveIndex((prev) => Math.max(0, prev - 1));
                                setStudentVivaAnswer('');
                              }}
                            >
                              &larr; Previous Question
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={vivaActiveIndex >= deliverables.viva.length - 1}
                              onClick={() => {
                                setVivaActiveIndex((prev) => Math.min(deliverables.viva.length - 1, prev + 1));
                                setStudentVivaAnswer('');
                              }}
                            >
                              Next Question &rarr;
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: MCQS & EVALUATION (PART E OVERHAUL) */}
          {activeTab === 'assessment' && (
            <div className="space-y-6">
              {/* Active Quiz Runner */}
              {activeQuiz && (
                <Card className="border-tangerine-300 shadow-md">
                  <CardHeader>
                    <CardTitle icon={Award}>
                      <div className="flex items-center justify-between w-full">
                        <div>
                          <h2 className="text-base font-bold text-cobalt-950">{activeQuiz.title}</h2>
                          <p className="text-xs text-content-secondary">
                            Question {quizIndex + 1} of {activeQuiz.questions.length}
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            if (window.confirm('Cancel practice test?')) {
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
                    {(() => {
                      const q = activeQuiz.questions[quizIndex];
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
                                      ? 'border-tangerine-600 bg-tangerine-50/50 font-medium text-cobalt-950 ring-1 ring-tangerine-600'
                                      : 'border-surface-border bg-cloud-white text-content-secondary hover:border-tangerine-200'
                                  }`}
                                >
                                  <div className="flex items-center gap-3">
                                    <span
                                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold ${
                                        isSelected
                                          ? 'bg-tangerine-600 text-white'
                                          : 'bg-surface-bg text-content-secondary'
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
                              disabled={quizIndex === 0}
                              onClick={() => setQuizIndex((prev) => Math.max(0, prev - 1))}
                            >
                              &larr; Previous
                            </Button>

                            {quizIndex < activeQuiz.questions.length - 1 ? (
                              <Button
                                variant="primary"
                                size="sm"
                                onClick={() =>
                                  setQuizIndex((prev) =>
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
                                {submittingQuiz ? 'Evaluating...' : 'Submit Answers'}
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </CardContent>
                </Card>
              )}

              {/* Evaluated Quiz Report with Retry Incorrect */}
              {evaluatedQuiz && (
                <Card className="border-tangerine-200 bg-cloud-white shadow-md">
                  <CardHeader>
                    <CardTitle icon={Award}>
                      <div className="flex items-center justify-between w-full">
                        <div>
                          <h2 className="text-base font-bold text-cobalt-950">
                            Knowledge Evaluation Results
                          </h2>
                          <p className="text-xs text-content-secondary">{evaluatedQuiz.title}</p>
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
                    {evaluatedQuiz.weakTopics?.length > 0 && (
                      <Alert variant="danger" title="Weak Areas Detected">
                        Targeted review recommended for:{' '}
                        <strong>{evaluatedQuiz.weakTopics.join(', ')}</strong>.
                      </Alert>
                    )}

                    {evaluatedQuiz.revisionRecommendations?.length > 0 && (
                      <div className="p-4 bg-tangerine-50 rounded-lg border border-tangerine-200 space-y-1">
                        <h4 className="text-xs font-bold text-tangerine-900 uppercase tracking-wide">
                          Personalized Revision Advice
                        </h4>
                        <ul className="text-xs text-cobalt-950 space-y-1 list-disc list-inside">
                          {evaluatedQuiz.revisionRecommendations.map((r, i) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Explanations */}
                    <div className="space-y-3">
                      <h4 className="text-sm font-bold text-cobalt-950">Detailed Explanations</h4>
                      {evaluatedQuiz.questions.map((q, idx) => {
                        const sub = evaluatedQuiz.submissions?.[idx];
                        const isCorrect = sub?.isCorrect;
                        return (
                          <div
                            key={idx}
                            className={`p-4 rounded-lg border text-xs space-y-2 ${
                              isCorrect
                                ? 'border-tangerine-200 bg-tangerine-50/20'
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
                            <p className="text-content-secondary leading-relaxed pt-1 border-t border-surface-border">
                              <strong>Explanation:</strong> {q.explanation}
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-surface-border">
                      <Button
                        variant="primary"
                        size="sm"
                        icon={RotateCcw}
                        onClick={handleRetryIncorrect}
                      >
                        Retry Incorrect Questions
                      </Button>

                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setIsQuizConfigModalOpen(true)}
                        >
                          New Custom Test
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setEvaluatedQuiz(null)}>
                          Close Review
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Launcher Card with Configuration Button */}
              {!activeQuiz && !evaluatedQuiz && (
                <Card>
                  <CardHeader>
                    <CardTitle icon={Award}>
                      <h2 className="text-base font-semibold text-cobalt-950">
                        Diagnostic Comprehension Quiz
                      </h2>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-xs text-content-secondary">
                      Test your understanding of the lecture material with multiple-choice questions
                      derived directly from the session recordings, slides, and notes. Choose your question count (5, 10, 15, 20) and difficulty.
                    </p>

                    <div className="flex justify-end pt-2">
                      <Button
                        variant="primary"
                        icon={Play}
                        disabled={!sessionData?.materials?.length}
                        onClick={() => setIsQuizConfigModalOpen(true)}
                      >
                        Configure &amp; Start Test
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* TAB 6: ARCHITECTURE DIAGRAM (PART F OVERHAUL WITH MERMAIDVIEWER) */}
          {activeTab === 'diagram' && (
            <div className="space-y-6">
              {!deliverables?.diagram ? (
                <Card>
                  <CardContent>
                    <EmptyState
                      icon={Layout}
                      title="No diagrams generated yet"
                      description="Generate learning resources from the Overview tab to view technical architectural and concept flow diagrams."
                      actionLabel="Go to Overview"
                      onAction={() => setActiveTab('overview')}
                    />
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  <MermaidViewer
                    code={deliverables.diagram.mermaidCode || deliverables.diagram.diagramCode}
                    title={deliverables.diagram.title || `${sessionData?.title} Architecture`}
                    description={
                      deliverables.diagram.description ||
                      'Interactive architectural concept flowchart reflecting lecture mechanisms and components.'
                    }
                  />
                </div>
              )}
            </div>
          )}

          {/* TAB 7: EMBEDDED LESSON AI TUTOR */}
          {activeTab === 'tutor' && (
            <EmbeddedAITutor
              contextType="session"
              contextId={selectedSessionId}
              contextTitle={sessionData?.title || 'Lecture Session'}
              title="Lesson AI Tutor"
            />
          )}
        </>
      )}

      {/* New Session Modal */}
      <Modal
        isOpen={isNewSessionModalOpen}
        onClose={() => !creatingSession && setIsNewSessionModalOpen(false)}
        title="Create Learning Session"
      >
        <form onSubmit={handleCreateSession} className="space-y-4">
          <Input
            label="Session Title *"
            value={newSessionTitle}
            onChange={(e) => setNewSessionTitle(e.target.value)}
            placeholder="e.g. Distributed Consensus: Raft & Paxos"
            required
          />
          <Input
            label="Description / Lecture Context"
            value={newSessionDesc}
            onChange={(e) => setNewSessionDesc(e.target.value)}
            placeholder="e.g. Lecture 7 on leader election and log replication"
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={creatingSession}
              onClick={() => setIsNewSessionModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={creatingSession}>
              Create Session
            </Button>
          </div>
        </form>
      </Modal>

      {/* Upload Material Modal */}
      <Modal
        isOpen={isUploadModalOpen}
        onClose={() => !uploading && setIsUploadModalOpen(false)}
        title="Attach Lecture Material"
      >
        <form onSubmit={handleUploadMaterial} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-content-primary">
              Content Format *
            </label>
            <select
              value={uploadFileType}
              onChange={(e) => setUploadFileType(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-surface-border bg-cloud-white text-content-primary focus:outline-none focus:ring-2 focus:ring-tangerine-500 font-medium"
            >
              <option value="pdf">PDF Slide Deck / Notes (.pdf)</option>
              <option value="pptx">PowerPoint Presentation (.pptx)</option>
              <option value="mp3">Audio Recording (.mp3)</option>
              <option value="wav">Uncompressed Audio (.wav)</option>
              <option value="mp4">Video Lecture (.mp4)</option>
              <option value="txt">Transcript / Text Notes (.txt)</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-content-primary">
              Choose File or Paste Content
            </label>
            <input
              type="file"
              onChange={(e) => setUploadFileObj(e.target.files?.[0] || null)}
              className="block w-full text-xs text-content-secondary file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-tangerine-50 file:text-tangerine-700 hover:file:bg-tangerine-100 cursor-pointer"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-content-primary">
              Or Paste Transcript Text Directly
            </label>
            <textarea
              rows={4}
              value={uploadTextContent}
              onChange={(e) => setUploadTextContent(e.target.value)}
              placeholder="Paste raw transcript or class notes here..."
              className="w-full p-2.5 text-xs rounded-lg border border-surface-border bg-cloud-white focus:outline-none focus:ring-2 focus:ring-tangerine-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={uploading}
              onClick={() => setIsUploadModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={uploading}>
              Attach to Session
            </Button>
          </div>
        </form>
      </Modal>

      {/* Generate More Flashcards Modal */}
      <Modal
        isOpen={isGenerateCardsModalOpen}
        onClose={() => setIsGenerateCardsModalOpen(false)}
        title="Generate Additional Flashcards"
      >
        <div className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-content-primary">
              Number of Cards to Add
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[5, 10, 15, 20].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setCustomCardCount(num)}
                  className={`py-2 text-xs font-bold rounded-lg border transition ${
                    customCardCount === num
                      ? 'border-tangerine-600 bg-tangerine-50 text-tangerine-700'
                      : 'border-surface-border text-content-secondary hover:border-tangerine-300'
                  }`}
                >
                  +{num}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-content-primary">
              Difficulty Target
            </label>
            <select
              value={customCardDifficulty}
              onChange={(e) => setCustomCardDifficulty(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-surface-border bg-cloud-white text-content-primary"
            >
              <option value="Mixed">Mixed Difficulty</option>
              <option value="Easy">Easy (Definitions &amp; Core Terms)</option>
              <option value="Medium">Medium (Mechanisms &amp; Principles)</option>
              <option value="Hard">Hard (Deep Why/How &amp; Comparisons)</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setIsGenerateCardsModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={generatingMoreCards}
              onClick={handleGenerateMoreCards}
            >
              Generate Cards
            </Button>
          </div>
        </div>
      </Modal>

      {/* Viva Voce Configuration Modal */}
      <Modal
        isOpen={isVivaConfigModalOpen}
        onClose={() => setIsVivaConfigModalOpen(false)}
        title="Configure Oral Viva Voce Practice"
      >
        <div className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-content-primary">
              Number of Questions
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[5, 10, 15, 20].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setVivaCount(cnt)}
                  className={`py-2 text-xs font-bold rounded-lg border transition ${
                    vivaCount === cnt
                      ? 'border-tangerine-600 bg-tangerine-50 text-tangerine-700'
                      : 'border-surface-border text-content-secondary hover:border-tangerine-300'
                  }`}
                >
                  {cnt} Qs
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-content-primary">
              Difficulty
            </label>
            <select
              value={vivaDifficulty}
              onChange={(e) => setVivaDifficulty(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-surface-border bg-cloud-white"
            >
              <option value="Mixed">Mixed Difficulty</option>
              <option value="Easy">Easy (Definition &amp; Recall)</option>
              <option value="Medium">Medium (Conceptual Understanding)</option>
              <option value="Hard">Hard (Critical Trade-offs &amp; Probing)</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-content-primary">
              Question Style
            </label>
            <select
              value={vivaStyle}
              onChange={(e) => setVivaStyle(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-surface-border bg-cloud-white"
            >
              <option value="Conceptual">Conceptual Mastery</option>
              <option value="Why/How">Why &amp; How Deep Explanations</option>
              <option value="Application">Practical &amp; Engineering Application</option>
              <option value="Scenario-based">Scenario-based Oral Defense</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setIsVivaConfigModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={generatingViva}
              onClick={handleGenerateViva}
            >
              Generate Viva Set
            </Button>
          </div>
        </div>
      </Modal>

      {/* Quiz Configuration Modal */}
      <Modal
        isOpen={isQuizConfigModalOpen}
        onClose={() => setIsQuizConfigModalOpen(false)}
        title="Configure Diagnostic MCQ Assessment"
      >
        <div className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-content-primary">
              Number of Assessment Questions
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[5, 10, 15, 20].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setQuizCount(cnt)}
                  className={`py-2 text-xs font-bold rounded-lg border transition ${
                    quizCount === cnt
                      ? 'border-tangerine-600 bg-tangerine-50 text-tangerine-700'
                      : 'border-surface-border text-content-secondary hover:border-tangerine-300'
                  }`}
                >
                  {cnt} Questions
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-content-primary">
              Difficulty Level
            </label>
            <select
              value={quizDifficulty}
              onChange={(e) => setQuizDifficulty(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-surface-border bg-cloud-white"
            >
              <option value="Mixed">Mixed Difficulty</option>
              <option value="Easy">Easy (Foundation &amp; Definitions)</option>
              <option value="Medium">Medium (Mechanisms &amp; Analysis)</option>
              <option value="Hard">Hard (Complex Exam Level)</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setIsQuizConfigModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={startingQuiz}
              onClick={handleStartCustomQuiz}
            >
              Start Diagnostic Test
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default LectureToLearningPage;
