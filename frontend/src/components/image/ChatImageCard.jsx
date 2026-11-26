import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Download,
  Wand2,
  ChevronDown,
  ChevronUp,
  Check,
  X,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import imageJobService from '../../services/imageJob.service.js';
import Spinner from '../ui/Spinner.jsx';
import MermaidViewer from '../MermaidViewer.jsx';

const WORKING_STATUSES = [
  'queued',
  'running',
  'preparing',
  'opening_flow',
  'configuring',
  'submitting_prompt',
  'generating',
  'downloading',
  'saving_result',
];

const QUICK_CHIPS = [
  'Simpler & cleaner',
  'Better text labels',
  'More realistic',
  'Diagram / flowchart style',
  'Brighter colors',
];

/**
 * Inline Claymorphism Image Card rendered inside AI Academic Assistant messages.
 * Handles live status polling, collapsible polished prompt preview,
 * completed image display, and the Satisfied / Needs Changes feedback loop.
 */
export function ChatImageCard({
  conversationId,
  messageId,
  initialMetadata = {},
  initialJobId = null,
  onInstructionsUpdated,
}) {
  const navigate = useNavigate();
  const [activeJobId, setActiveJobId] = useState(initialMetadata?.jobId || initialJobId || null);
  const [job, setJob] = useState(
    initialMetadata?.jobId
      ? {
          _id: initialMetadata.jobId,
          status: initialMetadata.status || 'preparing',
          prompt: initialMetadata.polishedPrompt || '',
          aspectRatio: initialMetadata.aspectRatio || '16:9',
          imageUrl: initialMetadata.imageUrl || null,
        }
      : null
  );

  const [promptExpanded, setPromptExpanded] = useState(false);
  const [feedbackState, setFeedbackState] = useState(initialMetadata?.feedbackState || null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [selectedChips, setSelectedChips] = useState([]);
  const [customFeedback, setCustomFeedback] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState('');

  // Poll job status until terminal state
  useEffect(() => {
    if (!activeJobId) return;
    let cancelled = false;

    const fetchStatus = async () => {
      try {
        const data = await imageJobService.getImageJob(activeJobId);
        if (!cancelled && data) {
          setJob(data);
        }
      } catch {
        // Non-fatal polling error
      }
    };

    fetchStatus();

    const interval = setInterval(async () => {
      if (cancelled) return;
      try {
        const data = await imageJobService.getImageJob(activeJobId);
        if (!cancelled && data) {
          setJob(data);
          if (!WORKING_STATUSES.includes(data.status)) {
            clearInterval(interval);
          }
        }
      } catch {
        // Keep polling transiently
      }
    }, 2500);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [activeJobId]);

  const polishedPrompt = job?.prompt || initialMetadata?.polishedPrompt || '';
  const appliedInstructions = initialMetadata?.appliedInstructions || '';
  const aspectRatio = job?.aspectRatio || initialMetadata?.aspectRatio || '16:9';
  const status = job?.status || initialMetadata?.status || 'preparing';
  const isWorking = WORKING_STATUSES.includes(status);
  const completedUrl =
    status === 'completed'
      ? job?.images?.[0]?.url || job?.imageUrl || initialMetadata?.imageUrl || (activeJobId ? imageJobService.getImageUrl(activeJobId, 0) : null)
      : null;

  const toggleChip = (chip) => {
    setSelectedChips((prev) =>
      prev.includes(chip) ? prev.filter((c) => c !== chip) : [...prev, chip]
    );
  };

  const handleSatisfied = async () => {
    try {
      setSubmittingFeedback(true);
      const res = await imageJobService.submitImageFeedback({
        jobId: activeJobId,
        messageId,
        conversationId,
        satisfied: true,
        polishedPrompt,
        aspectRatio,
      });
      setFeedbackState('satisfied');
      setFeedbackOpen(false);
      setFeedbackNotice('Style preference reinforced');
      if (onInstructionsUpdated && res?.imageInstructions !== undefined) {
        onInstructionsUpdated(res.imageInstructions);
      }
    } catch {
      setFeedbackNotice('Could not save feedback.');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const handleSubmitChanges = async (regenerate = false) => {
    const combinedFeedback = [...selectedChips, customFeedback.trim()].filter(Boolean).join('; ');
    if (!combinedFeedback) return;

    try {
      setSubmittingFeedback(true);
      const res = await imageJobService.submitImageFeedback({
        jobId: activeJobId,
        messageId,
        conversationId,
        satisfied: false,
        feedbackText: combinedFeedback,
        polishedPrompt,
        aspectRatio,
        regenerate,
      });

      setFeedbackState('needs_changes');
      setFeedbackOpen(false);
      setSelectedChips([]);
      setCustomFeedback('');

      if (onInstructionsUpdated && res?.imageInstructions !== undefined) {
        onInstructionsUpdated(res.imageInstructions);
      }

      if (regenerate && res?.regeneratedJob?._id) {
        setActiveJobId(res.regeneratedJob._id);
        setJob(res.regeneratedJob);
        setFeedbackState(null);
        setFeedbackNotice('Instructions updated & regenerating improved image...');
      } else {
        setFeedbackNotice('Preference saved for future image generations.');
      }
    } catch {
      setFeedbackNotice('Failed to submit feedback.');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  return (
    <div className="mt-3 space-y-3">
      {/* 1. Collapsible Polished Prompt & Applied Preferences Pill */}
      {polishedPrompt && (
        <div className="clay-recessed-ivory rounded-2xl p-3 text-xs">
          <button
            type="button"
            onClick={() => setPromptExpanded(!promptExpanded)}
            className="w-full flex items-center justify-between gap-2 font-bold text-clay-forest"
          >
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-clay-terracotta" />
              <span>Polished Prompt &amp; Applied Preferences</span>
            </span>
            {promptExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {promptExpanded && (
            <div className="mt-2.5 pt-2.5 border-t border-clay-forest/10 space-y-2 text-[11px] text-clay-olive">
              <p className="leading-relaxed">
                <strong className="text-clay-forest">Polished Prompt:</strong> {polishedPrompt}
              </p>
              {appliedInstructions && (
                <p className="leading-relaxed">
                  <strong className="text-clay-forest">Applied Image Memory:</strong> {appliedInstructions}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* 2. Live Generation Progress Card */}
      {isWorking && (
        <div className="clay-surface-sage p-4 rounded-2xl flex items-center justify-between gap-3 animate-pulse">
          <div className="flex items-center gap-3">
            <Spinner size="sm" label="" />
            <div>
              <p className="text-xs font-extrabold text-clay-forest">
                Generating in Image Studio...
              </p>
              <p className="text-[11px] text-clay-forest/80 capitalize">
                Stage: {status.replace(/_/g, ' ')} ({aspectRatio})
              </p>
            </div>
          </div>
          <span className="clay-pill-ivory px-3 py-1 text-[10px] font-bold uppercase">
            Live
          </span>
        </div>
      )}

      {/* 3. Completed Clay Image Card */}
      {status === 'completed' && completedUrl && (
        <div className="clay-surface-ivory p-3 sm:p-4 rounded-2xl space-y-3">
          {job?.imageFormat === 'mermaid' ? (
            <MermaidViewer
              code={completedUrl}
              title={polishedPrompt}
              description="Generated academic concept diagram."
            />
          ) : (
            <div className="clay-recessed-ivory p-2 rounded-2xl overflow-hidden flex justify-center">
              <img
                src={completedUrl}
                alt={polishedPrompt || 'Generated academic visual'}
                className="w-full max-h-[420px] object-contain rounded-xl"
              />
            </div>
          )}

          {/* Quick Action Pills */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-clay-olive">
              Ratio {aspectRatio} • Image Studio
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={completedUrl}
                download={`unipilot_${activeJobId || Date.now()}.png`}
                target="_blank"
                rel="noreferrer"
                className="clay-pill-primary px-3.5 py-1.5 text-xs inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Image</span>
              </a>
              <button
                type="button"
                onClick={() => navigate('/image-generation', { state: { prompt: polishedPrompt } })}
                className="clay-pill-ivory px-3.5 py-1.5 text-xs inline-flex items-center gap-1.5"
              >
                <Wand2 className="w-3.5 h-3.5 text-clay-terracotta" />
                <span>Open in Image Studio</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Failed / Waiting States */}
      {status === 'failed' && (
        <div className="clay-recessed-ivory p-3.5 rounded-2xl flex items-center gap-2.5 text-xs text-clay-terracottaDeep font-semibold">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{job?.error || 'Image generation failed. You can retry or open Image Studio.'}</span>
        </div>
      )}

      {/* 4. Interactive Satisfaction & Persistent Preference Learning Bar */}
      {(status === 'completed' || status === 'waiting_approval' || status === 'waiting_verification') && (
        <div className="clay-recessed-ivory p-3.5 rounded-2xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <span className="text-xs font-bold text-clay-forest">
              Are you satisfied with this generated image?
            </span>

            {feedbackState === 'satisfied' ? (
              <span className="clay-pill-sage px-3 py-1 text-xs inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-clay-forest" />
                <span>Style preference reinforced</span>
              </span>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={submittingFeedback}
                  onClick={handleSatisfied}
                  className="clay-pill-sage px-3.5 py-1.5 text-xs inline-flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>✓ Yes, looks great</span>
                </button>
                <button
                  type="button"
                  disabled={submittingFeedback}
                  onClick={() => setFeedbackOpen(!feedbackOpen)}
                  className="clay-pill-ivory px-3.5 py-1.5 text-xs inline-flex items-center gap-1.5 text-clay-terracottaDeep border border-clay-terracotta/30"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>✕ Needs changes</span>
                </button>
              </div>
            )}
          </div>

          {feedbackNotice && feedbackState !== 'satisfied' && (
            <p className="text-[11px] font-semibold text-clay-forest/85">{feedbackNotice}</p>
          )}

          {/* Inline Compact Feedback Drawer */}
          {feedbackOpen && (
            <div className="pt-2.5 border-t border-clay-forest/10 space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {QUICK_CHIPS.map((chip) => {
                  const active = selectedChips.includes(chip);
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => toggleChip(chip)}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all ${
                        active
                          ? 'clay-pill-primary'
                          : 'bg-white/75 text-clay-forest hover:bg-white'
                      }`}
                    >
                      {chip}
                    </button>
                  );
                })}
              </div>

              <input
                type="text"
                value={customFeedback}
                onChange={(e) => setCustomFeedback(e.target.value)}
                placeholder="Tell me what to improve for this & future images..."
                className="w-full px-3.5 py-2 text-xs bg-white/80 rounded-xl border border-clay-forest/10 text-clay-forest placeholder-clay-olive/70 focus:outline-none focus:ring-2 focus:ring-clay-terracotta"
              />

              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={submittingFeedback || (!selectedChips.length && !customFeedback.trim())}
                  onClick={() => handleSubmitChanges(false)}
                  className="clay-pill-ivory px-3.5 py-1.5 text-xs disabled:opacity-50"
                >
                  Save Preference Only
                </button>
                <button
                  type="button"
                  disabled={submittingFeedback || (!selectedChips.length && !customFeedback.trim())}
                  onClick={() => handleSubmitChanges(true)}
                  className="clay-pill-primary px-4 py-1.5 text-xs inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${submittingFeedback ? 'animate-spin' : ''}`} />
                  <span>Update Instructions &amp; Regenerate</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default ChatImageCard;
