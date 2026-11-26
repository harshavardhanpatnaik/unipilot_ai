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
  Sparkles,
  FileText,
  Image,
  ShieldAlert,
  Download,
  Info,
  Paperclip,
  PanelLeftOpen,
} from 'lucide-react';
import conversationService from '../services/conversation.service.js';
import lectureLearningService from '../services/lectureLearning.service.js';
import subjectService from '../services/subject.service.js';
import imageJobService from '../services/imageJob.service.js';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Badge from '../components/ui/Badge.jsx';
import Alert from '../components/ui/Alert.jsx';
import Modal from '../components/ui/Modal.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import MermaidViewer from '../components/MermaidViewer.jsx';
import ClayMarkdown from '../components/ui/ClayMarkdown.jsx';
import ChatImageCard from '../components/image/ChatImageCard.jsx';
import { BotAvatar } from 'bot-avatars';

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
        if (match) jsonStr = match[1];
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
    } catch {
      // Plain text fallback
    }
  }

  return { text: rawContent, metadata: null };
}

export function UserInteractionPage() {
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [currentConversation, setCurrentConversation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [inputQuery, setInputQuery] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showHistory, setShowHistory] = useState(true);

  const [contextType, setContextType] = useState('general');
  const [contextId, setContextId] = useState('');
  const [contextTitle, setContextTitle] = useState('General Academic');
  const [subjectsList, setSubjectsList] = useState([]);
  const [sessionsList, setSessionsList] = useState([]);

  const [renameModalOpen, setRenameModalOpen] = useState(false);
  const [renameTitle, setRenameTitle] = useState('');
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState(null);

  const [activeImageJob, setActiveImageJob] = useState(null);
  const [approvingJob, setApprovingJob] = useState(false);

  // Persistent Image Style Memory Modal state
  const [imageMemoryOpen, setImageMemoryOpen] = useState(false);
  const [imageInstructions, setImageInstructions] = useState('');
  const [savingInstructions, setSavingInstructions] = useState(false);

  const chatScrollRef = useRef(null);
  const textareaRef = useRef(null);

  const scrollToBottom = () => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTo({
        top: chatScrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [currentConversation?.messages, sending, activeImageJob]);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      setError('');

      const [convs, subjects, sessions, imgInstr] = await Promise.all([
        conversationService.getUserConversations().catch(() => []),
        subjectService.getSubjects().catch(() => []),
        lectureLearningService.getSessions().catch(() => []),
        imageJobService.getImageInstructions().catch(() => ({ imageInstructions: '' })),
      ]);

      setImageInstructions(imgInstr?.imageInstructions || '');
      setConversations(convs);
      setSubjectsList(subjects);
      setSessionsList(sessions);

      if (convs.length > 0) {
        selectConversation(convs[0]._id);
      } else {
        await handleNewConversation('General Academic');
      }
    } catch (err) {
      setError(err.message || 'Failed to initialize academic assistant.');
    } finally {
      setLoading(false);
    }
  };

  const selectConversation = async (convId) => {
    try {
      setActiveConversationId(convId);
      setError('');
      const fullConv = await conversationService.getConversation(convId);
      setCurrentConversation(fullConv);
      setContextType(fullConv.contextType || 'general');
      setContextId(fullConv.contextId || '');
      setContextTitle(fullConv.contextTitle || 'General Academic');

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
      const updated = await conversationService.getConversation(activeConversationId);
      setCurrentConversation(updated);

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
      // Non-critical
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

  const checkImageJobStatus = async (jobId) => {
    try {
      const job = await conversationService.getImageJob(jobId);
      setActiveImageJob(job);
    } catch {
      // Silent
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

  const handleContextChange = (type, id = '', title = '') => {
    setContextType(type);
    setContextId(id);
    setContextTitle(title || (type === 'general' ? 'General Academic' : 'Target Context'));
  };

  return (
    <div className="flex flex-col h-[calc(100vh-7.5rem)] max-w-7xl mx-auto gap-4">
      {error && (
        <Alert variant="error" title="Academic Assistant Alert" onDismiss={() => setError('')}>
          {error}
        </Alert>
      )}
      {successMsg && (
        <Alert variant="success" onDismiss={() => setSuccessMsg('')}>
          {successMsg}
        </Alert>
      )}

      {/* Main Clay Workspace Grid */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-5 min-h-0">
        {/* Left Sidebar: Conversations History */}
        {showHistory && (
          <aside className="hidden md:flex md:col-span-3 flex-col clay-surface-ivory p-4 min-h-0">
            <button
              onClick={() => handleNewConversation()}
              className="w-full clay-pill-primary py-2.5 px-4 text-xs flex items-center justify-center gap-2 mb-4"
            >
              <Plus className="w-4 h-4" />
              <span>New Conversation</span>
            </button>

            <div className="px-2 pb-2 text-[10px] font-extrabold text-clay-olive uppercase tracking-wider">
              Recent Chats
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
              {loading && conversations.length === 0 ? (
                <div className="flex justify-center p-6">
                  <Spinner size="sm" label="" />
                </div>
              ) : conversations.length === 0 ? (
                <div className="text-center p-6 text-xs text-clay-olive">No chats yet.</div>
              ) : (
                conversations.map((conv) => {
                  const isActive = conv._id === activeConversationId;
                  return (
                    <div
                      key={conv._id}
                      onClick={() => selectConversation(conv._id)}
                      className={`group flex items-center justify-between p-2.5 rounded-2xl text-xs cursor-pointer transition-all ${
                        isActive
                          ? 'clay-pill-sage text-clay-forest font-bold'
                          : 'text-clay-olive hover:text-clay-forest hover:bg-clay-ivoryDeep/60'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <MessageSquare
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isActive ? 'text-clay-terracotta' : 'text-clay-olive'
                          }`}
                        />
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
                            className="p-1 hover:text-clay-terracotta rounded"
                            title="Rename"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteConfirmOpen(true);
                            }}
                            className="p-1 hover:text-clay-terracottaDeep rounded"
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
          </aside>
        )}

        {/* Right Main Chat Thread & Docked Dark Recessed Composer */}
        <div
          className={`${
            showHistory ? 'md:col-span-9' : 'md:col-span-12'
          } flex flex-col clay-surface-ivory p-4 sm:p-5 min-h-0 gap-4`}
        >
          {/* Top Header Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-clay-forest/10">
            <div className="flex items-center gap-3 min-w-0">
              <BotAvatar
                type="flower"
                state={sending ? 'working' : 'default'}
                size={34}
                color="#E06D53"
                seed={currentConversation?._id || 'guest'}
                className="rounded-xl shadow-sm"
                aria-label="Academic Assistant"
              />
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-extrabold text-clay-forest truncate">
                  {currentConversation?.title || 'Academic Conversation'}
                </h2>
                <div className="flex items-center gap-2 text-[11px] text-clay-olive">
                  <Badge variant="sage">BYOK Active</Badge>
                  <span className="truncate font-semibold">{contextTitle}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Subject / Grounding Context Selector Pill */}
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
                aria-label="Academic Grounding Context"
                className="clay-recessed-ivory rounded-full px-3.5 py-1.5 text-xs font-bold text-clay-forest max-w-[200px]"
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

              <button
                type="button"
                onClick={() => setImageMemoryOpen(true)}
                className={`clay-pill-ivory px-3 py-1.5 text-xs inline-flex items-center gap-1.5 ${
                  imageInstructions ? 'ring-1 ring-clay-terracotta/40' : ''
                }`}
                title="View or edit saved Image Style Memory"
              >
                <Image className="w-3.5 h-3.5 text-clay-terracotta" />
                <span>Image Memory</span>
              </button>

              <button
                type="button"
                onClick={() => setShowHistory(!showHistory)}
                className="hidden md:inline-flex clay-pill-ivory px-3 py-1.5 text-xs items-center gap-1.5"
                title="Toggle History"
              >
                <PanelLeftOpen className="w-3.5 h-3.5" />
                <span>History</span>
              </button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setClearConfirmOpen(true)}
                disabled={!currentConversation?.messages?.length}
                title="Clear Chat Messages"
              >
                Clear
              </Button>
            </div>
          </div>

          {/* Center Conversation Stream */}
          <div ref={chatScrollRef} className="flex-1 overflow-y-auto px-1 sm:px-3 py-2 space-y-5">
            {!currentConversation?.messages?.length ? (
              <div className="py-8 flex flex-col items-center">
                <EmptyState
                  icon={Sparkles}
                  title="Your Academic AI Partner is Ready"
                  description="Ask anything about your university subjects, uploaded lecture slides, formulas, or request technical diagrams."
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl w-full mt-2">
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
                      className="clay-recessed-ivory p-3.5 text-xs font-semibold text-clay-forest hover:bg-clay-sage/40 transition-all text-left"
                    >
                      &ldquo;{sample}&rdquo;
                    </button>
                  ))}
                </div>
              </div>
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
                        size={30}
                        color="#E06D53"
                        seed={msg._id || `ai-${index}`}
                        className="shrink-0 mt-1"
                        aria-label="AI Assistant"
                      />
                    )}

                    <div className="max-w-[85%] sm:max-w-[75%] space-y-2">
                      {/* User: Sage Clay right-aligned soft bubble; AI: Sculpted Ivory left-aligned clay card with rich Markdown & Inline Image Card */}
                      <div
                        className={`p-4 text-xs sm:text-sm leading-relaxed ${
                          isUser
                            ? 'clay-surface-sage rounded-3xl rounded-tr-md font-semibold text-clay-forest whitespace-pre-wrap'
                            : 'clay-surface-ivory rounded-3xl rounded-tl-md text-clay-forest'
                        }`}
                      >
                        {isUser ? (
                          parsedContent.text
                        ) : (
                          <>
                            <ClayMarkdown content={parsedContent.text} />
                            {(msg.imageJobId || msg.metadata?.jobId) && (
                              <ChatImageCard
                                conversationId={activeConversationId}
                                messageId={msg._id}
                                initialJobId={msg.imageJobId}
                                initialMetadata={msg.metadata || {}}
                                onInstructionsUpdated={(updated) => setImageInstructions(updated)}
                              />
                            )}
                          </>
                        )}
                      </div>

                      {!isUser && msg.citations && msg.citations.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10px]">
                          <span className="text-clay-olive font-bold">Sources Grounded:</span>
                          {msg.citations.map((c, cIdx) => (
                            <span
                              key={cIdx}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full clay-recessed-ivory text-clay-forest font-mono"
                              title={c.snippet || c.filename}
                            >
                              <FileText className="w-2.5 h-2.5 text-clay-terracotta" />
                              <span>{c.filename}</span>
                              {c.pageOrSlide && <span className="opacity-75">({c.pageOrSlide})</span>}
                            </span>
                          ))}
                        </div>
                      )}

                      {!isUser && (
                        <div className="flex items-center gap-3 pt-0.5 text-clay-olive text-[11px]">
                          <button
                            onClick={() => handleCopy(msg._id, parsedContent.text)}
                            className="flex items-center gap-1 hover:text-clay-forest transition font-semibold"
                            title="Copy Response"
                          >
                            {copiedMsgId === msg._id ? (
                              <Check className="w-3.5 h-3.5 text-clay-terracotta" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>{copiedMsgId === msg._id ? 'Copied' : 'Copy'}</span>
                          </button>

                          <span className="opacity-40">&bull;</span>

                          <button
                            onClick={() => handleFeedback(msg._id, 'helpful')}
                            className={`p-1 rounded-full hover:text-clay-forest transition ${
                              msg.feedback === 'helpful' ? 'text-clay-terracotta font-bold' : ''
                            }`}
                            title="Helpful Answer"
                          >
                            <ThumbsUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleFeedback(msg._id, 'unhelpful')}
                            className={`p-1 rounded-full hover:text-clay-forest transition ${
                              msg.feedback === 'unhelpful' ? 'text-clay-terracottaDeep font-bold' : ''
                            }`}
                            title="Not Helpful"
                          >
                            <ThumbsDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {isUser && (
                      <div className="w-8 h-8 rounded-2xl clay-pill-primary flex items-center justify-center text-clay-ivory shrink-0 text-[11px] font-extrabold mt-1">
                        You
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {/* Active Image Generation Job Card */}
            {activeImageJob && (
              <Card surface="forest">
                <CardHeader>
                  <CardTitle icon={Image}>
                    <div className="flex items-center justify-between w-full">
                      <span className="text-xs font-bold text-clay-ivory">
                        Educational Visual Generation ({activeImageJob.provider})
                      </span>
                      <Badge variant="terracotta">
                        {activeImageJob.status.replace('_', ' ').toUpperCase()}
                      </Badge>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-xs text-clay-sage">
                    <strong>Prompt:</strong> &ldquo;{activeImageJob.prompt}&rdquo;
                  </p>

                  {(activeImageJob.status === 'waiting_approval' ||
                    activeImageJob.status === 'waiting_verification' ||
                    activeImageJob.status === 'login_required') && (
                    <div className="clay-recessed-forest p-4 space-y-3">
                      <div className="flex items-start gap-2.5 text-xs text-clay-ivory">
                        <ShieldAlert className="w-4 h-4 text-clay-terracotta shrink-0 mt-0.5" />
                        <div>
                          <p className="font-bold">External Service Verification Gateway</p>
                          <p className="text-clay-sage/85 mt-0.5">
                            {activeImageJob.verificationMessage ||
                              'Google Flow browser session requires explicit student confirmation or 2-Step Verification.'}
                          </p>
                        </div>
                      </div>

                      {activeImageJob.screenshotData && (
                        <div className="rounded-xl overflow-hidden max-h-48 flex justify-center bg-black/40">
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
                          variant="sage"
                          size="sm"
                          onClick={() => handleApproveImage('dall-e-3')}
                          loading={approvingJob}
                        >
                          Use OpenAI DALL-E (BYOK)
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleApproveImage('diagram')}
                          loading={approvingJob}
                        >
                          Generate Concept Diagram
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handleCancelImage}
                          disabled={approvingJob}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}

                  {activeImageJob.status === 'completed' && (
                    <div className="space-y-3 pt-2">
                      {activeImageJob.imageFormat === 'mermaid' ? (
                        <MermaidViewer
                          code={activeImageJob.imageUrl}
                          title={activeImageJob.prompt}
                          description="Generated concept architecture diagram."
                        />
                      ) : (
                        <div className="rounded-2xl overflow-hidden clay-recessed-forest flex flex-col items-center">
                          <img
                            src={activeImageJob.imageUrl}
                            alt={activeImageJob.prompt}
                            className="w-full max-h-96 object-cover"
                          />
                          <div className="w-full p-3 flex items-center justify-between">
                            <span className="text-[11px] text-clay-sage">Generated Educational Visual</span>
                            <a
                              href={activeImageJob.imageUrl}
                              download={`unipilot_${Date.now()}.png`}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-1.5 text-xs text-clay-terracotta hover:underline font-bold"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download</span>
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {activeImageJob.status === 'failed' && (
                    <Alert variant="error" title="Generation Unsuccessful">
                      {activeImageJob.error || 'Failed to complete image generation.'}
                    </Alert>
                  )}
                </CardContent>
              </Card>
            )}

            {sending && (
              <div className="flex items-center gap-2 text-xs text-clay-terracotta font-semibold animate-pulse pl-10">
                <Spinner size="sm" label="" />
                <span>UniPilot AI is analyzing grounded course materials &amp; synthesizing answer...</span>
              </div>
            )}
          </div>

          {/* Bottom Docked Deep Forest Charcoal Clay Prompt Composer */}
          <div className="clay-surface-forest p-3.5 sm:p-4 rounded-[26px]">
            <form onSubmit={handleSendMessage} className="space-y-2">
              <div className="clay-recessed-forest flex items-end gap-2 p-2">
                <button
                  type="button"
                  onClick={() => textareaRef.current?.focus()}
                  className="w-9 h-9 rounded-full bg-clay-forestLight hover:bg-clay-sage/20 text-clay-sage flex items-center justify-center flex-shrink-0 transition-colors"
                  title={`Grounded to: ${contextTitle}`}
                  aria-label="Context attachment"
                >
                  <Paperclip className="w-4 h-4" />
                </button>

                <textarea
                  ref={textareaRef}
                  value={inputQuery}
                  onChange={(e) => setInputQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={`Ask anything about ${contextTitle}... (e.g. "Explain step-by-step")`}
                  rows={2}
                  className="w-full bg-transparent px-2 py-1.5 text-xs sm:text-sm text-clay-ivory placeholder-clay-sage/60 focus:outline-none resize-none leading-relaxed"
                />

                <button
                  type="submit"
                  disabled={!inputQuery.trim() || sending}
                  className="w-10 h-10 rounded-full clay-pill-primary flex items-center justify-center flex-shrink-0 disabled:opacity-40"
                  title="Send message"
                  aria-label="Send message"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center justify-between text-[11px] text-clay-sage/80 px-1">
                <span className="flex items-center gap-1.5">
                  <Info className="w-3 h-3 text-clay-terracotta" />
                  <span>
                    Grounding: <strong className="text-clay-ivory">{contextTitle}</strong>
                  </span>
                </span>
                <span className="hidden sm:inline">Enter to send, Shift+Enter for new line</span>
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
            className="w-full clay-recessed-ivory p-3 text-sm text-clay-forest placeholder-clay-olive/70"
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
        <div className="space-y-4 text-xs text-clay-olive">
          <p>
            Are you sure you want to permanently delete this academic conversation? This action cannot be undone.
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
        <div className="space-y-4 text-xs text-clay-olive">
          <p>
            Are you sure you want to clear all messages in this conversation thread? Grounding settings will be retained.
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

      {/* Image Style Memory Modal */}
      <Modal
        isOpen={imageMemoryOpen}
        onClose={() => setImageMemoryOpen(false)}
        title="Saved Image Style Memory"
      >
        <div className="space-y-4">
          <p className="text-xs text-clay-olive leading-relaxed">
            Any visual preferences learned from your feedback (or edited here) are automatically applied whenever you ask the AI Academic Assistant to generate diagrams or illustrations.
          </p>
          <textarea
            rows={5}
            maxLength={1500}
            value={imageInstructions}
            onChange={(e) => setImageInstructions(e.target.value)}
            placeholder="e.g. Always use clean minimal vector diagrams with dark legible labels and warm pastel backgrounds."
            className="w-full clay-recessed-ivory p-3.5 text-xs sm:text-sm text-clay-forest placeholder-clay-olive/70 resize-y"
          />
          <div className="flex items-center justify-between gap-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              disabled={savingInstructions || !imageInstructions}
              onClick={async () => {
                setSavingInstructions(true);
                try {
                  await imageJobService.updateImageInstructions('');
                  setImageInstructions('');
                  setSuccessMsg('Image Style Memory cleared.');
                  setImageMemoryOpen(false);
                } finally {
                  setSavingInstructions(false);
                }
              }}
            >
              Reset Memory
            </Button>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => setImageMemoryOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                loading={savingInstructions}
                onClick={async () => {
                  setSavingInstructions(true);
                  try {
                    const res = await imageJobService.updateImageInstructions(imageInstructions);
                    setImageInstructions(res.imageInstructions || '');
                    setSuccessMsg('Image Style Memory saved.');
                    setImageMemoryOpen(false);
                  } catch (err) {
                    setError(err.message || 'Failed to save Image Style Memory.');
                  } finally {
                    setSavingInstructions(false);
                  }
                }}
              >
                Save Instructions
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default UserInteractionPage;
