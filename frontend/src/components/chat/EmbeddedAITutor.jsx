import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Send, Sparkles, RotateCcw, ExternalLink, FileText, Paperclip } from 'lucide-react';
import { BotAvatar } from 'bot-avatars';
import conversationService from '../../services/conversation.service.js';
import ClayMarkdown from '../ui/ClayMarkdown.jsx';
import ChatImageCard from '../image/ChatImageCard.jsx';
import Spinner from '../ui/Spinner.jsx';
import Alert from '../ui/Alert.jsx';

/**
 * Embedded Contextual AI Tutor for Exam Rescue (Subject-grounded)
 * and Lecture-to-Learning (Session-grounded).
 */
export function EmbeddedAITutor({
  contextType = 'subject',
  contextId,
  contextTitle = 'Course Material',
  title = 'Subject AI Tutor',
}) {
  const [conversation, setConversation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [inputQuery, setInputQuery] = useState('');
  const [error, setError] = useState('');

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
  }, [conversation?.messages, sending]);

  useEffect(() => {
    if (!contextId) return;
    let cancelled = false;

    async function initContextualThread() {
      try {
        setLoading(true);
        setError('');
        const allConvs = await conversationService.getUserConversations().catch(() => []);
        const existing = allConvs.find(
          (c) => c.contextType === contextType && String(c.contextId) === String(contextId)
        );

        let fullConv;
        if (existing) {
          fullConv = await conversationService.getConversation(existing._id);
        } else {
          fullConv = await conversationService.createConversation({
            title: `${contextTitle} Tutor`,
            contextType,
            contextId,
            contextTitle,
          });
        }

        if (!cancelled) {
          setConversation(fullConv);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Could not initialize contextual AI tutor.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    initContextualThread();
    return () => {
      cancelled = true;
    };
  }, [contextType, contextId, contextTitle]);

  const handleSendMessage = async (e) => {
    e?.preventDefault();
    if (!inputQuery.trim() || sending || !conversation?._id) return;

    const query = inputQuery.trim();
    setInputQuery('');
    setSending(true);
    setError('');

    const tempMsg = {
      _id: `temp_${Date.now()}`,
      role: 'user',
      content: query,
      citations: [],
    };

    setConversation((prev) => ({
      ...prev,
      messages: [...(prev?.messages || []), tempMsg],
    }));

    try {
      await conversationService.sendMessage(conversation._id, query);
      const updated = await conversationService.getConversation(conversation._id);
      setConversation(updated);
    } catch (err) {
      setError(err.message || 'Failed to get response. Ensure your BYOK key is configured in Settings.');
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    if (!conversation?._id) return;
    try {
      const cleared = await conversationService.clearConversation(conversation._id);
      setConversation(cleared);
    } catch (err) {
      setError(err.message || 'Failed to clear thread.');
    }
  };

  const samplePrompts =
    contextType === 'subject'
      ? [
          `Summarize the highest-yield topics in ${contextTitle}`,
          'Explain the toughest concept from my syllabus in simple terms',
          'Generate a visual diagram of the core architecture',
        ]
      : [
          `Give me a 2-minute beginner summary of ${contextTitle}`,
          'Explain the key formulas or mechanisms step-by-step',
          'Generate a visual diagram explaining this lecture',
        ];

  return (
    <div className="clay-surface-ivory p-4 sm:p-6 flex flex-col h-[560px] gap-4 clay-reveal">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-clay-forest/10">
        <div className="flex items-center gap-3 min-w-0">
          <BotAvatar
            type="flower"
            state={sending ? 'working' : 'default'}
            size={32}
            color="#E06D53"
            seed={contextId || 'tutor'}
          />
          <div className="min-w-0">
            <h2 className="text-base font-extrabold text-clay-forest truncate">{title}</h2>
            <p className="text-xs text-clay-olive truncate">
              Grounded in <strong className="text-clay-forest">{contextTitle}</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleClear}
            disabled={!conversation?.messages?.length}
            className="clay-pill-ivory px-3 py-1.5 text-xs inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
          <Link
            to="/user-interaction"
            className="clay-pill-sage px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
          >
            <span>Full Workspace</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {error && (
        <Alert variant="error" dismissible onDismiss={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* Internal Scrollable Chat Stream */}
      <div ref={chatScrollRef} className="flex-1 overflow-y-auto px-1 sm:px-2 space-y-4">
        {loading ? (
          <div className="h-full flex items-center justify-center">
            <Spinner size="md" label="Loading contextual tutor..." />
          </div>
        ) : !conversation?.messages?.length ? (
          <div className="py-6 flex flex-col items-center text-center space-y-4">
            <div className="w-12 h-12 clay-squircle-sage flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-clay-forest" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-clay-forest">
                Ask anything about {contextTitle}
              </h3>
              <p className="text-xs text-clay-olive mt-1 max-w-md">
                Answers are grounded in your uploaded materials and explained in clear, beginner-friendly language.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full max-w-2xl">
              {samplePrompts.map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setInputQuery(p);
                    textareaRef.current?.focus();
                  }}
                  className="clay-recessed-ivory p-3 text-xs font-semibold text-clay-forest hover:bg-clay-sage/40 transition-all text-left"
                >
                  &ldquo;{p}&rdquo;
                </button>
              ))}
            </div>
          </div>
        ) : (
          conversation.messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg._id || idx}
                className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div className="max-w-[85%] space-y-1.5">
                  <div
                    className={`p-3.5 text-xs sm:text-sm leading-relaxed ${
                      isUser
                        ? 'clay-surface-sage rounded-3xl rounded-tr-md font-semibold text-clay-forest whitespace-pre-wrap'
                        : 'clay-surface-ivory rounded-3xl rounded-tl-md text-clay-forest'
                    }`}
                  >
                    {isUser ? (
                      msg.content
                    ) : (
                      <>
                        <ClayMarkdown content={msg.content} />
                        {(msg.imageJobId || msg.metadata?.jobId) && (
                          <ChatImageCard
                            conversationId={conversation._id}
                            messageId={msg._id}
                            initialJobId={msg.imageJobId}
                            initialMetadata={msg.metadata || {}}
                          />
                        )}
                      </>
                    )}
                  </div>

                  {!isUser && msg.citations && msg.citations.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                      {msg.citations.map((c, cIdx) => (
                        <span
                          key={cIdx}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full clay-recessed-ivory text-clay-forest font-mono"
                        >
                          <FileText className="w-2.5 h-2.5 text-clay-terracotta" />
                          <span>{c.filename}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-clay-terracotta font-semibold animate-pulse">
            <Spinner size="sm" label="" />
            <span>Synthesizing grounded answer...</span>
          </div>
        )}
      </div>

      {/* Bottom Docked Dark Forest Composer */}
      <form onSubmit={handleSendMessage} className="clay-surface-forest p-3 rounded-[22px]">
        <div className="clay-recessed-forest flex items-end gap-2 p-2">
          <span
            className="w-8 h-8 rounded-full bg-clay-forestLight text-clay-sage flex items-center justify-center flex-shrink-0"
            title={`Grounded to ${contextTitle}`}
          >
            <Paperclip className="w-3.5 h-3.5" />
          </span>
          <textarea
            ref={textareaRef}
            rows={1}
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage(e);
              }
            }}
            placeholder={`Ask about ${contextTitle}...`}
            className="w-full bg-transparent px-2 py-1.5 text-xs sm:text-sm text-clay-ivory placeholder-clay-sage/60 focus:outline-none resize-none"
          />
          <button
            type="submit"
            disabled={!inputQuery.trim() || sending}
            className="w-9 h-9 rounded-full clay-pill-primary flex items-center justify-center flex-shrink-0 disabled:opacity-40"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}

export default EmbeddedAITutor;
