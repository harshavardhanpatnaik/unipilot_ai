import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare,
  Plus,
  Send,
  Trash2,
  Edit2,
  ThumbsUp,
  ThumbsDown,
  Copy,
  Check,
  RotateCcw,
  Sparkles,
  BookOpen,
  FileText,
  AlertCircle,
  Clock,
  Layers,
  Image,
  ExternalLink,
  ShieldAlert,
  Download,
  Info,
} from 'lucide-react';
import conversationService from '../services/conversation.service.js';
import lectureLearningService from '../services/lectureLearning.service.js';
import subjectService from '../services/subject.service.js';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Badge from '../components/ui/Badge.jsx';
import Alert from '../components/ui/Alert.jsx';
import Modal from '../components/ui/Modal.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import MermaidViewer from '../components/MermaidViewer.jsx';
import { BotAvatar } from 'bot-avatars';

/**
 * Safely parses and extracts user-facing message text from raw response content.
 * Handles:
 * - Plain markdown strings
 * - JSON responses (e.g. {"message": "...", "availableCommands": [...]})
 * - Structured responses (e.g. {"response": "...", "definitionSource": "..."})
 * - Markdown code blocks containing JSON
 * - Objects or error payloads
 *
 * Preserves technical metadata internally without polluting the visible chat prose.
 */
export function parseMessageContent(rawContent) {
  if (rawContent == null) return { text: '', metadata: null };

  if (typeof rawContent === 'object') {
    const text =
      rawContent.message ||
      rawContent.response ||
      rawContent.answer ||
      rawContent.text ||
      rawContent.content ||
      rawContent.explanation ||
      rawContent.reply ||
      rawContent.error;

    if (text && typeof text === 'string') {
      const metadata = { ...rawContent };
      delete metadata.message;
      delete metadata.response;
      delete metadata.answer;
      delete metadata.text;
      delete metadata.content;
      delete metadata.explanation;
      delete metadata.reply;
      delete metadata.error;
      return { text: text.trim(), metadata: Object.keys(metadata).length > 0 ? metadata : null };
    }
    return { text: JSON.stringify(rawContent, null, 2), metadata: rawContent };
  }

  if (typeof rawContent !== 'string') {
    return { text: String(rawContent), metadata: null };
  }

  const trimmed = rawContent.trim();
  if (
    (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
    (trimmed.startsWith('```') && trimmed.endsWith('```'))
  ) {
    try {
      let jsonStr = trimmed;
      if (trimmed.startsWith('```')) {
        const match = trimmed.match(/^```(?:json)?\s*(\{[\s\S]*?\})\s*```$/i);
        if (match) {
          jsonStr = match[1];
        }
      }
      const parsed = JSON.parse(jsonStr);
      if (parsed && typeof parsed === 'object') {
        const primaryText =
          parsed.message ||
          parsed.response ||
          parsed.answer ||
          parsed.text ||
          parsed.content ||
          parsed.explanation ||
          parsed.reply ||
          parsed.error;

        if (primaryText && typeof primaryText === 'string') {
          const metadata = { ...parsed };
          delete metadata.message;
          delete metadata.response;
          delete metadata.answer;
          delete metadata.text;
          delete metadata.content;
          delete metadata.explanation;
          delete metadata.reply;
          delete metadata.error;
          return { text: primaryText.trim(), metadata: Object.keys(metadata).length > 0 ? metadata : null };
        }
      }
    } catch (_) {
      // Not valid JSON, return as plain text
    }
  }

  return { text: rawContent, metadata: null };
}

/**
 * User Interaction - Your AI Academic Assistant Workspace
 *
 * Implements prompts/REQUIREMENTS.md & ERROR_03 Part G & H:
 * - Dedicated full workspace for student-AI academic collaboration.
 * - Persistent conversation history, renaming, clearing, and deletion.
 * - Academic grounding to student's own Subjects or Learning Sessions.
 * - Source-grounded answers with citations (filename, page/slide).
 * - Helpful / Unhelpful feedback controls.
 * - Playwright / Google Flow image generation workflow with 2FA human approval and fallbacks.
 */
export function UserInteractionPage() {
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [currentConversation, setCurrentConversation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [inputQuery, setInputQuery] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Context selection states
  const [contextType, setContextType] = useState('general'); // 'general' | 'subject' | 'session'
  const [contextId, setContextId] = useState('');
  const [contextTitle, setContextTitle] = useState('General Academic');
  const [subjectsList, setSubjectsList] = useState([]);
  const [sessionsList, setSessionsList] = useState([]);

  // Modals & UI controls
  const [renameModalOpen, setRenameModalOpen] = useState(false);
  const [renameTitle, setRenameTitle] = useState('');
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState(null);

  // Image job active tracking
  const [activeImageJob, setActiveImageJob] = useState(null);
  const [approvingJob, setApprovingJob] = useState(false);

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  // Auto-scroll to latest message
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [currentConversation?.messages, sending, activeImageJob]);

  // Load user's conversations and academic subjects/sessions on mount
  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      setError('');

      const [convs, subjects, sessions] = await Promise.all([
        conversationService.getUserConversations().catch(() => []),
        subjectService.getSubjects().catch(() => []),
        lectureLearningService.getSessions().catch(() => []),
      ]);

      setConversations(convs);
      setSubjectsList(subjects);
      setSessionsList(sessions);

      if (convs.length > 0) {
        selectConversation(convs[0]._id);
      } else {
        // Create an initial default conversation if none exist
        await handleNewConversation('General Academic');
      }
    } catch (err) {
      setError(err.message || 'Failed to initialize academic assistant.');
    } finally {
      setLoading(false);
    }
  };

  // Fetch full conversation details when active conversation changes
  const selectConversation = async (convId) => {
    try {
      setActiveConversationId(convId);
      setError('');
      const fullConv = await conversationService.getConversation(convId);
      setCurrentConversation(fullConv);
      setContextType(fullConv.contextType || 'general');
      setContextId(fullConv.contextId || '');
      setContextTitle(fullConv.contextTitle || 'General Academic');

      // Check if last message has an active image job
      const lastMsgWithJob = [...fullConv.messages].reverse().find((m) => m.imageJobId);
      if (lastMsgWithJob?.imageJobId) {
        checkImageJobStatus(lastMsgWithJob.imageJobId);
      } else {
        setActiveImageJob(null);
      }
    } catch (err) {
      setError(err.message || 'Failed to load conversation messages.');
    }
  };

  const handleNewConversation = async (forcedContextTitle = null) => {
    try {
      setLoading(true);
      setError('');
      const newConv = await conversationService.createConversation({
        title: 'New Academic Conversation',
        contextType,
        contextId: contextId || null,
        contextTitle: forcedContextTitle || contextTitle,
      });

      setConversations((prev) => [newConv, ...prev]);
      setActiveConversationId(newConv._id);
      setCurrentConversation(newConv);
      setActiveImageJob(null);
    } catch (err) {
      setError(err.message || 'Failed to create conversation.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e) => {
    e?.preventDefault();
    if (!inputQuery.trim() || sending) return;

    const query = inputQuery.trim();
    setInputQuery('');
    setSending(true);
    setError('');

    // Optimistically update conversation UI with user message
    const tempUserMsg = {
      _id: `temp_${Date.now()}`,
      role: 'user',
      content: query,
      citations: [],
      createdAt: new Date(),
    };

    setCurrentConversation((prev) => ({
      ...prev,
      messages: [...(prev?.messages || []), tempUserMsg],
    }));

    try {
      const res = await conversationService.sendMessage(activeConversationId, query);

      // Refresh full conversation to sync persistent IDs and citations
      const updated = await conversationService.getConversation(activeConversationId);
      setCurrentConversation(updated);

      // Update sidebar title if conversation was renamed
      if (res.conversationTitle) {
        setConversations((prev) =>
          prev.map((c) => (c._id === activeConversationId ? { ...c, title: res.conversationTitle } : c))
        );
      }

      if (res.imageJob) {
        setActiveImageJob(res.imageJob);
      }
    } catch (err) {
      setError(err.message || 'Failed to process academic query. Please ensure your BYOK key is active.');
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleFeedback = async (messageId, feedbackType) => {
    if (!activeConversationId || !messageId) return;
    try {
      const current = currentConversation.messages.find((m) => m._id === messageId);
      const newFeedback = current?.feedback === feedbackType ? null : feedbackType;

      await conversationService.updateMessageFeedback(activeConversationId, messageId, newFeedback);

      setCurrentConversation((prev) => ({
        ...prev,
        messages: prev.messages.map((m) => (m._id === messageId ? { ...m, feedback: newFeedback } : m)),
      }));
    } catch {
      // Non-critical feedback error
    }
  };

  const handleCopy = (messageId, text) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedMsgId(messageId);
      setTimeout(() => setCopiedMsgId(null), 2000);
    });
  };

  const handleRename = async () => {
    if (!renameTitle.trim() || !activeConversationId) return;
    try {
      const updated = await conversationService.renameConversation(activeConversationId, renameTitle.trim());
      setCurrentConversation((prev) => ({ ...prev, title: updated.title }));
      setConversations((prev) =>
        prev.map((c) => (c._id === activeConversationId ? { ...c, title: updated.title } : c))
      );
      setRenameModalOpen(false);
      setSuccessMsg('Conversation renamed.');
    } catch (err) {
      setError(err.message || 'Failed to rename conversation.');
    }
  };

  const handleDeleteConversation = async () => {
    if (!activeConversationId) return;
    try {
      await conversationService.deleteConversation(activeConversationId);
      const remaining = conversations.filter((c) => c._id !== activeConversationId);
      setConversations(remaining);
      setDeleteConfirmOpen(false);

      if (remaining.length > 0) {
        selectConversation(remaining[0]._id);
      } else {
        await handleNewConversation('General Academic');
      }
      setSuccessMsg('Conversation deleted.');
    } catch (err) {
      setError(err.message || 'Failed to delete conversation.');
    }
  };

  const handleClearMessages = async () => {
    if (!activeConversationId) return;
    try {
      const cleared = await conversationService.clearConversation(activeConversationId);
      setCurrentConversation(cleared);
      setClearConfirmOpen(false);
      setActiveImageJob(null);
      setSuccessMsg('Conversation messages cleared.');
    } catch (err) {
      setError(err.message || 'Failed to clear messages.');
    }
  };

  // Image Job Polling & Human Approval Handling
  const checkImageJobStatus = async (jobId) => {
    try {
      const job = await conversationService.getImageJob(jobId);
      setActiveImageJob(job);
    } catch {
      // Silent error
    }
  };

  const handleApproveImage = async (preferredFallback = 'google_flow') => {
    if (!activeImageJob?._id) return;
    try {
      setApprovingJob(true);
      setError('');
      const updated = await conversationService.approveImageJob(activeImageJob._id, {
        preferredFallback,
      });
      setActiveImageJob(updated);
      setSuccessMsg('Image approval recorded. Generation proceeding.');
    } catch (err) {
      setError(err.message || 'Approval execution failed.');
    } finally {
      setApprovingJob(false);
    }
  };

  const handleCancelImage = async () => {
    if (!activeImageJob?._id) return;
    try {
      await conversationService.cancelImageJob(activeImageJob._id);
      setActiveImageJob((prev) => ({ ...prev, status: 'cancelled' }));
      setSuccessMsg('Image generation cancelled.');
    } catch (err) {
      setError(err.message || 'Failed to cancel job.');
    }
  };

  // Context Selection Change
  const handleContextChange = (type, id = '', title = '') => {
    setContextType(type);
    setContextId(id);
    setContextTitle(title || (type === 'general' ? 'General Academic' : 'Target Context'));
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4.5rem)] max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 gap-4">
      {/* Top Banner & Alert Messages */}
      {error && <Alert variant="error" title="Academic Assistant Alert" message={error} onClose={() => setError('')} />}
      {successMsg && <Alert variant="success" message={successMsg} onClose={() => setSuccessMsg('')} />}

      {/* Main Workspace Grid: Sidebar + Chat Thread */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-4 min-h-0 bg-cloud-offwhite/80 rounded-2xl border border-surface-border p-2 overflow-hidden shadow-xl">
        {/* Left Sidebar: Conversations List */}
        <div className="hidden md:flex flex-col bg-cloud-white border border-surface-border rounded-xl overflow-hidden">
          {/* New Chat Button */}
          <div className="p-3 border-b border-navy-800">
            <button
              onClick={() => handleNewConversation()}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-tangerine-600 hover:bg-tangerine-700 text-white font-medium text-xs rounded-lg shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              <span>New Conversation</span>
            </button>
          </div>

          {/* Conversations History */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            <div className="px-2 py-1 text-[10px] font-bold text-cobalt-500 uppercase tracking-wider">
              Recent Chats
            </div>

            {loading && conversations.length === 0 ? (
              <div className="flex justify-center p-6">
                <Spinner size="sm" />
              </div>
            ) : conversations.length === 0 ? (
              <div className="text-center p-6 text-xs text-cobalt-500">No chats yet.</div>
            ) : (
              conversations.map((conv) => {
                const isActive = conv._id === activeConversationId;
                return (
                  <div
                    key={conv._id}
                    onClick={() => selectConversation(conv._id)}
                    className={`group flex items-center justify-between p-2.5 rounded-lg text-xs cursor-pointer transition ${
                      isActive
                        ? 'bg-tangerine-100 border border-tangerine-300 text-cobalt-950 font-semibold shadow-xs'
                        : 'text-cloud-textSecondary hover:bg-cloud-offWhite hover:text-cloud-text'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <MessageSquare className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-tangerine-600' : 'text-cloud-textSecondary'}`} />
                      <span className="truncate">{conv.title || 'Academic Conversation'}</span>
                    </div>

                    {isActive && (
                      <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setRenameTitle(conv.title);
                            setRenameModalOpen(true);
                          }}
                          className="p-1 hover:text-tangerine-600 rounded"
                          title="Rename"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteConfirmOpen(true);
                          }}
                          className="p-1 hover:text-red-400 rounded"
                          title="Delete"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Context Selector Footer */}
          <div className="p-3 bg-cloud-offWhite border-t border-cloud-border text-[11px] space-y-1.5">
            <span className="text-[10px] font-bold text-cloud-textSecondary uppercase tracking-wider block">
              Academic Grounding
            </span>
            <select
              value={contextType === 'general' ? 'general' : `${contextType}:${contextId}`}
              onChange={(e) => {
                const val = e.target.value;
                if (val === 'general') {
                  handleContextChange('general', '', 'General Academic');
                } else {
                  const [t, id] = val.split(':');
                  const item =
                    t === 'session'
                      ? sessionsList.find((s) => s._id === id)
                      : subjectsList.find((s) => s._id === id);
                  handleContextChange(t, id, item?.title || item?.name || 'Selected Context');
                }
              }}
              className="w-full bg-cloud-white border border-cloud-border text-cloud-text text-xs rounded-lg p-2 focus:ring-2 focus:ring-tangerine-500 focus:outline-none transition shadow-xs"
            >
              <option value="general">Global Academic Knowledge</option>
              {sessionsList.length > 0 && (
                <optgroup label="Learning Sessions">
                  {sessionsList.map((s) => (
                    <option key={s._id} value={`session:${s._id}`}>
                      Lecture: {s.title}
                    </option>
                  ))}
                </optgroup>
              )}
              {subjectsList.length > 0 && (
                <optgroup label="Course Subjects">
                  {subjectsList.map((sub) => (
                    <option key={sub._id} value={`subject:${sub._id}`}>
                      Subject: {sub.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>
        </div>

        {/* Right Main Chat Thread Area */}
        <div className="md:col-span-3 flex flex-col bg-cloud-white border border-surface-border rounded-xl overflow-hidden">
          {/* Header Bar */}
          <div className="flex items-center justify-between px-5 py-3.5 bg-cobalt-950 border-b border-surface-border">
            <div className="flex items-center gap-3">
              <BotAvatar
                type="flower"
                state={sending ? "working" : "default"}
                size={32}
                color="#F08A4B"
                seed={currentConversation?._id || 'guest'}
                className="rounded-lg shadow-xs"
                aria-label="Academic Assistant"
              />
              <div>
                <h2 className="text-sm font-bold text-white tracking-wide">
                  {currentConversation?.title || 'Academic Conversation'}
                </h2>
                <div className="flex items-center gap-2 text-[11px] text-cobalt-300">
                  <Badge variant="tangerine">
                    {contextType === 'session'
                      ? `Lecture: ${contextTitle}`
                      : contextType === 'subject'
                      ? `Subject: ${contextTitle}`
                      : 'General Academic'}
                  </Badge>
                  <span>&bull;</span>
                  <span>BYOK Isolation Active</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setClearConfirmOpen(true)}
                disabled={!currentConversation?.messages?.length}
                title="Clear Chat Messages"
                className="text-cobalt-300 hover:text-white hover:bg-cobalt-900 border border-cobalt-800/80"
              >
                Clear Messages
              </Button>
            </div>
          </div>

          {/* Messages Scroll Area */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            {!currentConversation?.messages?.length ? (
              <EmptyState
                icon={Sparkles}
                title="Your Academic AI Partner is Ready"
                description="Ask anything about your university subjects, uploaded lecture slides, formulas, or request technical diagrams."
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-lg mt-4 text-left">
                  {[
                    'Explain the core working principle from my lecture',
                    'Compare two fundamental concepts in a table',
                    'Generate an image explaining CNN convolutional layers',
                    'What are the high-yield 10-mark examination questions?',
                  ].map((sample, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setInputQuery(sample);
                        textareaRef.current?.focus();
                      }}
                      className="p-2.5 text-xs bg-cobalt-950 hover:bg-cobalt-900 border border-surface-border rounded-lg text-cobalt-200 hover:text-white transition text-left"
                    >
                      &ldquo;{sample}&rdquo;
                    </button>
                  ))}
                </div>
              </EmptyState>
            ) : (
              currentConversation.messages.map((msg, index) => {
                const isUser = msg.role === 'user';
                const parsedContent = parseMessageContent(msg.content);
                return (
                  <div
                    key={msg._id || index}
                    className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <BotAvatar
                        type="star"
                        state={msg._id?.startsWith('temp_') || (index === currentConversation?.messages?.length - 1 && sending) ? 'working' : 'default'}
                        size={28}
                        color="#F08A4B"
                        seed={msg._id || `ai-${index}`}
                        className="shrink-0 shadow-xs"
                        aria-label="AI Assistant"
                      />
                    )}

                    <div className="max-w-[85%] sm:max-w-[75%] space-y-2">
                      <div
                        className={`p-4 rounded-2xl text-xs leading-relaxed shadow-sm ${
                          isUser
                            ? 'bg-tangerine-600 text-white rounded-tr-none font-medium'
                            : 'bg-cobalt-950 border border-cobalt-800 text-white rounded-tl-none whitespace-pre-wrap'
                        }`}
                      >
                        {parsedContent.text}
                      </div>

                      {/* Grounded Citations Badges */}
                      {!isUser && msg.citations && msg.citations.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10px]">
                          <span className="text-cloud-textSecondary font-medium">Sources Grounded:</span>
                          {msg.citations.map((c, cIdx) => (
                            <span
                              key={cIdx}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cobalt-900 border border-cobalt-800 text-tangerine-300 font-mono shadow-xs"
                              title={c.snippet || c.filename}
                            >
                              <FileText className="w-2.5 h-2.5 text-tangerine-400" />
                              <span>{c.filename}</span>
                              {c.pageOrSlide && <span className="opacity-80">({c.pageOrSlide})</span>}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Assistant Actions Bar: Copy & Feedback */}
                      {!isUser && (
                        <div className="flex items-center gap-3 pt-0.5 text-cloud-textSecondary text-[11px]">
                          <button
                            onClick={() => handleCopy(msg._id, parsedContent.text)}
                            className="flex items-center gap-1 hover:text-cobalt-950 transition font-medium"
                            title="Copy Response"
                          >
                            {copiedMsgId === msg._id ? (
                              <Check className="w-3.5 h-3.5 text-success" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>{copiedMsgId === msg._id ? 'Copied' : 'Copy'}</span>
                          </button>

                          <span className="opacity-40">&bull;</span>

                          <button
                            onClick={() => handleFeedback(msg._id, 'helpful')}
                            className={`p-1 rounded hover:text-cobalt-950 transition ${
                              msg.feedback === 'helpful' ? 'text-tangerine-600 font-bold' : ''
                            }`}
                            title="Helpful Answer"
                          >
                            <ThumbsUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleFeedback(msg._id, 'unhelpful')}
                            className={`p-1 rounded hover:text-cobalt-950 transition ${
                              msg.feedback === 'unhelpful' ? 'text-error font-bold' : ''
                            }`}
                            title="Not Helpful"
                          >
                            <ThumbsDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {isUser && (
                      <div className="w-7 h-7 rounded-full bg-cobalt-900 border border-cobalt-700 flex items-center justify-center text-white shrink-0 text-xs font-bold shadow-xs">
                        You
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {/* Active Image Generation Job Card (Playwright / Google Flow / Human-in-the-Loop) */}
            {activeImageJob && (
              <Card className="border-tangerine-500/40 bg-cobalt-950/80 shadow-lg">
                <CardHeader>
                  <CardTitle icon={Image}>
                    <div className="flex items-center justify-between w-full">
                      <span className="text-xs font-bold text-white">
                        Educational Visual Generation ({activeImageJob.provider})
                      </span>
                      <Badge
                        variant={
                          activeImageJob.status === 'completed'
                            ? 'green'
                            : activeImageJob.status === 'waiting_approval' ||
                              activeImageJob.status === 'waiting_verification'
                            ? 'warning'
                            : activeImageJob.status === 'failed'
                            ? 'danger'
                            : 'tangerine'
                        }
                      >
                        {activeImageJob.status.replace('_', ' ').toUpperCase()}
                      </Badge>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-xs text-cobalt-300">
                    <strong>Prompt:</strong> &ldquo;{activeImageJob.prompt}&rdquo;
                  </p>

                  {/* 2-Step Verification / Human Approval Challenge */}
                  {(activeImageJob.status === 'waiting_approval' ||
                    activeImageJob.status === 'waiting_verification' ||
                    activeImageJob.status === 'login_required') && (
                    <div className="p-3.5 rounded-xl bg-tangerine-950/40 border border-tangerine-500/30 space-y-3">
                      <div className="flex items-start gap-2.5 text-xs text-tangerine-200">
                        <ShieldAlert className="w-4 h-4 text-tangerine-400 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-white">External Service Verification Gateway</p>
                          <p className="text-cobalt-300 mt-0.5">
                            {activeImageJob.verificationMessage ||
                              'Google Flow browser session requires explicit student confirmation or 2-Step Verification.'}
                          </p>
                        </div>
                      </div>

                      {activeImageJob.screenshotData && (
                        <div className="rounded-lg overflow-hidden border border-cobalt-800 max-h-48 flex justify-center bg-cobalt-950">
                          <img
                            src={activeImageJob.screenshotData}
                            alt="Verification Challenge Screenshot"
                            className="object-contain max-h-48"
                          />
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleApproveImage('google_flow')}
                          loading={approvingJob}
                        >
                          Approve &amp; Continue
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleApproveImage('dall-e-3')}
                          loading={approvingJob}
                        >
                          Use OpenAI DALL-E (BYOK)
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleApproveImage('diagram')}
                          loading={approvingJob}
                        >
                          Generate Concept Diagram
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleCancelImage}
                          disabled={approvingJob}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Completed Output */}
                  {activeImageJob.status === 'completed' && (
                    <div className="space-y-3 pt-2">
                      {activeImageJob.imageFormat === 'mermaid' ? (
                        <MermaidViewer
                          code={activeImageJob.imageUrl}
                          title={activeImageJob.prompt}
                          description="Generated concept architecture diagram."
                        />
                      ) : (
                        <div className="rounded-xl overflow-hidden border border-cobalt-800 bg-cobalt-950 flex flex-col items-center">
                          <img
                            src={activeImageJob.imageUrl}
                            alt={activeImageJob.prompt}
                            className="w-full max-h-96 object-cover"
                          />
                          <div className="w-full p-2.5 bg-cobalt-900 border-t border-cobalt-800 flex items-center justify-between">
                            <span className="text-[11px] text-cobalt-300">Generated Educational Visual</span>
                            <a
                              href={activeImageJob.imageUrl}
                              download={`unipilot_${Date.now()}.png`}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-1 text-xs text-tangerine-400 hover:text-tangerine-300 font-medium"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download</span>
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Failed State */}
                  {activeImageJob.status === 'failed' && (
                    <Alert
                      variant="error"
                      title="Generation Unsuccessful"
                      message={activeImageJob.error || 'Failed to complete image generation.'}
                    />
                  )}
                </CardContent>
              </Card>
            )}

            {sending && (
              <div className="flex items-center gap-2 text-xs text-tangerine-300 animate-pulse pl-9">
                <Spinner size="sm" />
                <span>UniPilot AI is analyzing grounded course materials &amp; synthesizing answer...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Bottom Message Input Bar */}
          <div className="p-3 sm:p-4 bg-cobalt-950 border-t border-surface-border">
            <form onSubmit={handleSendMessage} className="space-y-2">
              <div className="relative flex items-end bg-cobalt-900 border border-cobalt-700 rounded-xl focus-within:border-tangerine-500 focus-within:ring-1 focus-within:ring-tangerine-500">
                <textarea
                  ref={textareaRef}
                  value={inputQuery}
                  onChange={(e) => setInputQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={`Ask anything about ${contextTitle}... (e.g. "Explain the formula step-by-step", "Generate an image for CNN")`}
                  rows={2}
                  className="w-full bg-transparent px-3.5 py-2.5 text-xs text-white placeholder-cobalt-300 focus:outline-none resize-none leading-relaxed"
                />

                <div className="p-2">
                  <button
                    type="submit"
                    disabled={!inputQuery.trim() || sending}
                    className="p-2 bg-tangerine-600 hover:bg-tangerine-700 disabled:opacity-40 text-white rounded-lg transition shadow-sm"
                    title="Send message"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-cobalt-300 px-1">
                <span className="flex items-center gap-1">
                  <Info className="w-3 h-3 text-tangerine-400" />
                  <span>Grounding: <strong>{contextTitle}</strong></span>
                </span>
                <span className="hidden sm:inline">Press Enter to send, Shift+Enter for new line</span>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Rename Modal */}
      <Modal
        isOpen={renameModalOpen}
        onClose={() => setRenameModalOpen(false)}
        title="Rename Academic Conversation"
      >
        <div className="space-y-4">
          <input
            type="text"
            value={renameTitle}
            onChange={(e) => setRenameTitle(e.target.value)}
            className="w-full bg-cloud-white border border-cloud-border rounded-lg p-2.5 text-xs text-cloud-text placeholder-cloud-textMuted focus:outline-none focus:ring-2 focus:ring-tangerine-500 shadow-xs"
            placeholder="Conversation title"
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setRenameModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleRename}>
              Save Title
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        title="Delete Conversation"
      >
        <div className="space-y-4 text-xs text-cloud-textSecondary">
          <p>
            Are you sure you want to permanently delete this academic conversation? This action cannot be
            undone.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setDeleteConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={handleDeleteConversation}>
              Delete Conversation
            </Button>
          </div>
        </div>
      </Modal>

      {/* Clear Messages Confirmation Modal */}
      <Modal
        isOpen={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        title="Clear Conversation History"
      >
        <div className="space-y-4 text-xs text-cloud-textSecondary">
          <p>
            Are you sure you want to clear all messages in this conversation thread? Grounding settings will
            be retained.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setClearConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={handleClearMessages}>
              Clear Messages
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default UserInteractionPage;

