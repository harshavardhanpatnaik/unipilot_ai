import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Wand2,
  Image as ImageIcon,
  Sparkles,
  RotateCcw,
  Download,
  X,
  AlertCircle,
  CheckCircle2,
  Clock,
  Layers,
  Maximize2,
  Settings,
  StopCircle,
  ChevronRight,
  Sliders,
  Info,
} from 'lucide-react';
import { BorderBeam } from 'border-beam';

import imageJobService from '../services/imageJob.service.js';
import googleFlowService from '../services/googleFlow.service.js';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Alert from '../components/ui/Alert.jsx';
import Modal from '../components/ui/Modal.jsx';
import Spinner from '../components/ui/Spinner.jsx';

import VisualPreviewArea from '../components/image/VisualPreviewArea.jsx';
import GenerationStatusDrawer from '../components/image/GenerationStatusDrawer.jsx';
import GalleryDrawer from '../components/image/GalleryDrawer.jsx';
import CustomSelect from '../components/ui/CustomSelect.jsx';

// 11 Canonical Generation States
export const GENERATION_STATES = [
  { key: 'ready', label: 'Ready', desc: 'Ready for prompt' },
  { key: 'preparing', label: 'Preparing', desc: 'Validating generation request' },
  { key: 'opening_flow', label: 'Opening Flow', desc: 'Launching isolated browser session' },
  { key: 'configuring', label: 'Configuring', desc: 'Setting model, ratio & mode' },
  { key: 'submitting_prompt', label: 'Submitting', desc: 'Submitting prompt to Google Flow' },
  { key: 'generating', label: 'Generating', desc: 'Google Flow model rendering image' },
  { key: 'downloading', label: 'Downloading', desc: 'Retrieving high-res image stream' },
  { key: 'saving_result', label: 'Saving', desc: 'Validating magic bytes & saving' },
  { key: 'completed', label: 'Completed', desc: 'Image ready' },
  { key: 'failed', label: 'Failed', desc: 'Generation error' },
  { key: 'cancelled', label: 'Cancelled', desc: 'Job stopped' },
];

const SUPPORTED_MODELS = [
  { id: 'Nano Banana Pro', name: 'Nano Banana Pro', tag: 'High Fidelity' },
  { id: 'Nano Banana 2 Lite', name: 'Nano Banana 2 Lite', tag: 'Fast' },
  { id: 'Nano Banana 2.1', name: 'Nano Banana 2.1', tag: 'Experimental' },
];

const ASPECT_RATIOS = [
  { id: '16:9', label: '16:9', desc: 'Landscape' },
  { id: '4:3', label: '4:3', desc: 'Standard' },
  { id: '1:1', label: '1:1', desc: 'Square' },
  { id: '3:4', label: '3:4', desc: 'Portrait' },
  { id: '9:16', label: '9:16', desc: 'Vertical / Story' },
];

const IMAGE_COUNTS = [1, 2, 3, 4];

export function ImageGenerationPage() {
  // Generation inputs
  const [prompt, setPrompt] = useState('');
  const [model, setModel] = useState('Nano Banana Pro');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [imageCount, setImageCount] = useState(1);
  const [isPromptFocused, setIsPromptFocused] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Job status & polling
  const [activeJob, setActiveJob] = useState(null);
  const [pastJobs, setPastJobs] = useState([]);
  const [loadingPastJobs, setLoadingPastJobs] = useState(true);
  const [gfStatus, setGfStatus] = useState(null);
  const [checkingGf, setCheckingGf] = useState(true);

  // Drawers & modals
  const [isStatusDrawerOpen, setIsStatusDrawerOpen] = useState(false);
  const [isGalleryDrawerOpen, setIsGalleryDrawerOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Preview activation state - set immediately on Generate click for instant UI response
  const [previewActive, setPreviewActive] = useState(false);

  const pollIntervalRef = useRef(null);

  // Initial load: check Google Flow account status and fetch past jobs
  useEffect(() => {
    checkGoogleFlowStatus();
    loadPastJobs();

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, []);

  // Development helper for automated visual verification & state testing
  useEffect(() => {
    if (import.meta.env.DEV) {
      window.__setStudioPreview = ({ status, prompt: testPrompt, imageUrl: testImg, previewActive: testActive }) => {
        if (testPrompt !== undefined) setPrompt(testPrompt);
        if (testActive !== undefined) setPreviewActive(testActive);
        if (status !== undefined) {
          setActiveJob((prev) => ({
            ...prev,
            status,
            prompt: testPrompt !== undefined ? testPrompt : (prev?.prompt || prompt),
            images: testImg ? [{ url: testImg }] : (testImg === null ? [] : (prev?.images || [])),
          }));
        }
      };
      return () => {
        delete window.__setStudioPreview;
      };
    }
  }, [prompt]);

  const checkGoogleFlowStatus = async () => {
    try {
      setCheckingGf(true);
      const status = await googleFlowService.getStatus();
      setGfStatus(status);
    } catch (err) {
      setGfStatus({ status: 'disconnected', connected: false });
    } finally {
      setCheckingGf(false);
    }
  };

  const loadPastJobs = async () => {
    try {
      setLoadingPastJobs(true);
      const jobs = await imageJobService.listImageJobs({ limit: 20 });
      const jobList = Array.isArray(jobs) ? jobs : [];
      setPastJobs(jobList);
      // If no active generation is running, display the most recent completed creation
      setActiveJob((prev) => {
        if (!prev && jobList.length > 0) {
          const latestCompleted = jobList.find((j) => j.status === 'completed');
          return latestCompleted || null;
        }
        return prev;
      });
    } catch (err) {
      // non-fatal
    } finally {
      setLoadingPastJobs(false);
    }
  };

  // Poll active job status with persistent interval until terminal state
  const activeJobId = activeJob?._id;
  const isTerminalStatus = ['completed', 'failed', 'cancelled'].includes(activeJob?.status);

  useEffect(() => {
    if (!activeJobId || isTerminalStatus) {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
      if (isTerminalStatus) {
        loadPastJobs();
      }
      return;
    }

    const interval = setInterval(async () => {
      try {
        const updated = await imageJobService.getImageJob(activeJobId);
        if (updated && updated._id === activeJobId) {
          setActiveJob(updated);
          if (['completed', 'failed', 'cancelled'].includes(updated.status)) {
            clearInterval(interval);
            pollIntervalRef.current = null;
            loadPastJobs();
          }
        }
      } catch (pollErr) {
        console.warn('[ImageStudio] Polling job update non-fatal notice:', pollErr);
      }
    }, 2000);

    pollIntervalRef.current = interval;

    return () => {
      clearInterval(interval);
      if (pollIntervalRef.current === interval) {
        pollIntervalRef.current = null;
      }
    };
  }, [activeJobId, isTerminalStatus]);

  // Sync previewActive with job lifecycle
  useEffect(() => {
    if (!activeJob) {
      // No job - preview is only active if manually triggered (e.g., new generation started)
      return;
    }

    const status = activeJob.status;
    // Keep preview active during all working states
    const workingStates = ['ready', 'preparing', 'opening_flow', 'configuring', 'submitting_prompt', 'generating', 'downloading', 'saving_result'];

    if (workingStates.includes(status)) {
      setPreviewActive(true);
    } else if (status === 'completed') {
      // Keep preview active for completed - the reveal will be triggered by VisualPreviewArea
      setPreviewActive(true);
    } else {
      // Failed or cancelled - deactivate preview
      setPreviewActive(false);
    }
  }, [activeJob?.status]);

  const handleGenerate = async (e) => {
    if (e) e.preventDefault();
    if (isSubmitting || isGenerating) return;
    if (!prompt.trim()) {
      setFeedback({ type: 'warning', message: 'Please enter a descriptive image prompt.' });
      return;
    }

    if (gfStatus && !gfStatus.connected && gfStatus.status !== 'connected') {
      setFeedback({
        type: 'danger',
        message: 'Your Google Account is not connected. Please connect it in Settings before generating.',
      });
      return;
    }

    // IMMEDIATELY activate preview for instant visual response (SUBMITTING state)
    setPreviewActive(true);

    try {
      setIsSubmitting(true);
      setFeedback(null);
      const newJob = await imageJobService.createImageJob({
        prompt: prompt.trim(),
        model,
        aspectRatio,
        imageCount,
      });
      setActiveJob(newJob);
      setIsStatusDrawerOpen(true);
      setFeedback({ type: 'info', message: 'Generation started! Monitoring progress in Generation Status panel...' });
    } catch (err) {
      const errMsg =
        err.response?.data?.message || err.message || 'Failed to start image generation.';
      setFeedback({ type: 'danger', message: errMsg });
      // On error, deactivate preview
      setPreviewActive(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = async () => {
    if (!activeJob?._id) return;
    try {
      setCancelling(true);
      await imageJobService.cancelImageJob(activeJob._id);
      setActiveJob((prev) => (prev ? { ...prev, status: 'cancelled' } : null));
      setFeedback({ type: 'warning', message: 'Generation cancelled.' });
    } catch (err) {
      setFeedback({ type: 'danger', message: 'Failed to cancel generation job.' });
    } finally {
      setCancelling(false);
    }
  };

  const isGenerating =
    activeJob &&
    !['completed', 'failed', 'cancelled', 'ready'].includes(activeJob.status);

  const completedImage = activeJob?.status === 'completed'
    ? (activeJob.images?.[0]?.url || activeJob.imageUrl || null)
    : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 font-sans">
      {/* 3. Image Studio Header Navigation */}
      <header className="bg-white border border-cloud-border rounded-2xl shadow-sm p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Left: Breadcrumbs & Title */}
        <div className="space-y-1">
          <nav className="flex items-center gap-1.5 text-xs text-slate-500 font-inter">
            <Link to="/dashboard" className="hover:text-cobalt-950 transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3 h-3 text-slate-400" />
            <span className="font-semibold text-cobalt-900">Image Studio</span>
          </nav>
          <div className="flex items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-bold text-cobalt-950 font-manrope tracking-tight">
              Image Studio
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-cobalt-100 text-cobalt-900 text-xs font-semibold">
              Google Flow
            </span>
          </div>
        </div>

        {/* Center/Right Controls: Generation Status, Gallery & Suite Badge */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Generation Status Control */}
          <button
            type="button"
            onClick={() => setIsStatusDrawerOpen(true)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all ${
              isGenerating
                ? 'bg-tangerine-50 border-tangerine-500 text-tangerine-700 shadow-sm animate-pulse'
                : 'bg-cloud-offwhite hover:bg-slate-100 border-cloud-border text-cobalt-900'
            }`}
          >
            <Clock className="w-4 h-4 text-tangerine-600" />
            <span>Generation Status</span>
            {activeJob && (
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  activeJob.status === 'completed'
                    ? 'bg-emerald-100 text-emerald-800'
                    : activeJob.status === 'failed'
                    ? 'bg-red-100 text-red-800'
                    : 'bg-tangerine-100 text-tangerine-800'
                }`}
              >
                {activeJob.status.replace('_', ' ')}
              </span>
            )}
          </button>

          {/* Gallery Control */}
          <button
            type="button"
            onClick={() => setIsGalleryDrawerOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-cloud-offwhite hover:bg-slate-100 border border-cloud-border text-cobalt-900 transition-all"
          >
            <Layers className="w-4 h-4 text-cobalt-700" />
            <span>Gallery</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cobalt-950 text-white font-mono">
              {pastJobs.length}
            </span>
          </button>

          {/* Google Flow Connection State */}
          {checkingGf ? (
            <div className="inline-flex items-center gap-2 text-xs text-slate-500 px-3 py-1.5 rounded-xl bg-cloud-offwhite border border-cloud-border">
              <Spinner size="sm" />
            </div>
          ) : gfStatus?.connected || gfStatus?.status === 'connected' ? (
            <div
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold"
              title={`Authenticated via isolated profile: ${gfStatus.accountEmail}`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden sm:inline">Connected:</span> {gfStatus.accountEmail?.split('@')[0] || 'Google Account'}
            </div>
          ) : (
            <Link
              to="/settings"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold hover:bg-amber-100 transition"
            >
              <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
              <span>Google Flow Disconnected</span>
            </Link>
          )}

          {/* Academic AI Suite badge */}
          <span className="hidden lg:inline-flex items-center px-3 py-1 text-xs font-semibold rounded-full bg-tangerine-100 text-tangerine-800 border border-tangerine-200">
            Academic AI Suite
          </span>
        </div>
      </header>

      {feedback && (
        <Alert variant={feedback.type} onDismiss={() => setFeedback(null)}>
          {feedback.message}
        </Alert>
      )}

      {activeJob?.status === 'failed' && (
        <Alert variant="danger">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-bold text-xs">Generation Failed</p>
              <p className="text-xs text-red-900 mt-0.5">{activeJob.error || 'An unexpected automation error occurred.'}</p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={handleGenerate}
              className="border-red-600 text-red-800 hover:bg-red-100 font-semibold text-xs shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1" /> Retry Generation
            </Button>
          </div>
        </Alert>
      )}

      {/* 4. Main Image Creation Card */}
      <Card className="bg-white border-cloud-border shadow-sm rounded-2xl overflow-hidden">
        <CardHeader className="border-b border-cloud-border px-4 sm:px-6 py-4 bg-cloud-offwhite/40">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <span className="p-2 rounded-xl bg-cobalt-950 text-tangerine-500 shadow-sm shrink-0">
                <ImageIcon className="w-5 h-5" />
              </span>
              <CardTitle className="text-lg sm:text-xl font-bold text-cobalt-950 font-manrope whitespace-nowrap">
                Create an image
              </CardTitle>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-md bg-cobalt-50 border border-cobalt-200 text-cobalt-900 text-xs font-semibold whitespace-nowrap">
                Mode: Image
              </span>
              <span className="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-300 text-slate-700 text-xs font-semibold whitespace-nowrap">
                Agent: OFF
              </span>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-6 lg:p-7 grid grid-cols-1 lg:grid-cols-[minmax(300px,340px)_minmax(0,1fr)] gap-6 lg:gap-8 items-start">
          {/* Left column: All controls grouped in one container */}
          <div className="space-y-5 lg:col-start-1">
            {/* Prompt input with BorderBeam */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="prompt-input" className="block text-sm font-bold text-cobalt-950 font-manrope">
                  Prompt
                </label>
                <span className={`text-xs font-mono font-medium ${prompt.length > 900 ? 'text-tangerine-700 font-bold' : 'text-slate-500'}`}>
                  {prompt.length} / 1000
                </span>
              </div>

              {/* Prompt input container wrapped in BorderBeam */}
              <div className="relative">
                <BorderBeam
                  size="md"
                  colorVariant="sunset"
                  theme="light"
                  strength={0.7}
                  active={isPromptFocused || Boolean(prompt.trim())}
                  borderRadius={16}
                  className="w-full"
                >
                  <textarea
                    id="prompt-input"
                    rows={1}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    onFocus={() => setIsPromptFocused(true)}
                    onBlur={() => setIsPromptFocused(false)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleGenerate(e);
                      }
                    }}
                    disabled={isGenerating || isSubmitting}
                    placeholder="What do you want to create?"
                    className="w-full bg-white p-3.5 sm:p-4 text-cobalt-950 placeholder-slate-400 text-sm focus:outline-none resize-none rounded-xl font-inter leading-relaxed min-h-[48px] max-h-[60px]"
                  />
                  {prompt && (
                    <button
                      type="button"
                      onClick={() => setPrompt('')}
                      disabled={isGenerating}
                      className="absolute top-2 right-2 text-slate-400 hover:text-cobalt-950 p-1 rounded-lg bg-white/90 border border-cloud-border shadow-sm transition"
                      title="Clear prompt"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </BorderBeam>
              </div>
            </div>

            {/* Model Selection, Aspect Ratio, Generation Count */}
            <div className="space-y-4 pt-1">
              {/* 5. Model Selection */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-cobalt-900 uppercase tracking-wider font-manrope">
                  Model
                </label>
                <CustomSelect
                  value={model}
                  onChange={setModel}
                  options={SUPPORTED_MODELS}
                  placeholder="Select Model"
                  disabled={isGenerating}
                  aria-label="Select image generation model"
                />
              </div>

              {/* Controls Row: Aspect Ratio & Generation Count */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 6. Aspect Ratio Selection */}
                <div className="space-y-1.5">
                  <label htmlFor="aspect-ratio-select" className="block text-xs font-bold text-cobalt-900 uppercase tracking-wider font-manrope">
                    Aspect Ratio
                  </label>
                  <div className="relative">
                    <select
                      id="aspect-ratio-select"
                      value={aspectRatio}
                      onChange={(e) => setAspectRatio(e.target.value)}
                      disabled={isGenerating}
                      className="w-full bg-cloud-offwhite/70 border border-cloud-border rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-cobalt-950 focus:outline-none focus:ring-2 focus:ring-tangerine-500 focus:bg-white transition font-inter"
                    >
                      {ASPECT_RATIOS.map((ar) => (
                        <option key={ar.id} value={ar.id}>
                          {ar.label} — {ar.desc}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* 7. Generation Count */}
                <div className="space-y-1.5">
                  <label htmlFor="image-count-select" className="block text-xs font-bold text-cobalt-900 uppercase tracking-wider font-manrope">
                    Generation Count
                  </label>
                  <div className="relative">
                    <select
                      id="image-count-select"
                      value={imageCount}
                      onChange={(e) => setImageCount(Number(e.target.value))}
                      disabled={isGenerating}
                      className="w-full bg-cloud-offwhite/70 border border-cloud-border rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-cobalt-950 focus:outline-none focus:ring-2 focus:ring-tangerine-500 focus:bg-white transition font-inter"
                    >
                      {IMAGE_COUNTS.map((cnt) => (
                        <option key={cnt} value={cnt}>
                          {cnt} image{cnt > 1 ? 's' : ''} (x{cnt})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* 8. Generate Image Action & Reset Form */}
              <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-cloud-border">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setPrompt('')}
                  disabled={isGenerating || !prompt}
                  className="text-slate-600 hover:text-cobalt-950 font-medium text-xs sm:text-sm order-2 sm:order-1"
                >
                  <RotateCcw className="w-4 h-4 mr-1.5" /> Reset Form
                </Button>

                <div className="flex items-center gap-3 w-full sm:w-auto justify-end order-1 sm:order-2">
                  {isGenerating ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleCancel}
                      disabled={cancelling}
                      className="w-full sm:w-auto border-red-500 text-red-700 hover:bg-red-50 font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-xl flex items-center justify-center gap-2"
                    >
                      <StopCircle className="w-4 h-4 text-red-600" />
                      {cancelling ? 'Cancelling...' : 'Cancel Generation'}
                    </Button>
                  ) : (
                    <BorderBeam
                      size="sm"
                      colorVariant="sunset"
                      theme="light"
                      strength={0.8}
                      active={Boolean(prompt.trim()) && !isGenerating}
                      borderRadius={12}
                      className="w-full sm:w-auto"
                    >
                      <button
                        type="button"
                        onClick={handleGenerate}
                        disabled={!prompt.trim() || isSubmitting}
                        className="w-full sm:w-auto bg-tangerine-500 hover:bg-tangerine-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold px-7 py-3 rounded-xl shadow-lg shadow-tangerine-500/25 text-sm sm:text-base flex items-center justify-center gap-2 transition-all font-manrope"
                      >
                        <Sparkles className="w-4 h-4" />
                        <span>{isSubmitting ? 'Starting...' : 'Generate Image'}</span>
                      </button>
                    </BorderBeam>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right column: Visual Preview Area */}
          <div className="lg:col-start-2">
            <VisualPreviewArea
              imageUrl={completedImage}
              status={activeJob?.status || 'ready'}
              prompt={activeJob?.prompt || prompt}
              aspectRatio={activeJob?.aspectRatio || aspectRatio}
              error={activeJob?.error}
              previewActive={previewActive}
              onOpenPreview={() => completedImage && setPreviewImage({ url: completedImage, prompt: activeJob?.prompt || prompt, job: activeJob })}
            />
          </div>
        </CardContent>
      </Card>

      {/* Slide-Over Drawer: Generation Status */}
      <GenerationStatusDrawer
        isOpen={isStatusDrawerOpen}
        onClose={() => setIsStatusDrawerOpen(false)}
        activeJob={activeJob}
        onCancel={handleCancel}
        onRetry={handleGenerate}
        cancelling={cancelling}
      />

      {/* Slide-Over Drawer: Gallery */}
      <GalleryDrawer
        isOpen={isGalleryDrawerOpen}
        onClose={() => setIsGalleryDrawerOpen(false)}
        pastJobs={pastJobs}
        loading={loadingPastJobs}
        onRefresh={loadPastJobs}
        onPreview={(item) => {
          setPreviewImage(item);
          if (item?.job) {
            setActiveJob(item.job);
            if (item.job.prompt) {
              setPrompt(item.job.prompt);
            }
          }
        }}
      />

      {/* Full Resolution Preview Modal */}
      {previewImage && (
        <Modal
          isOpen={true}
          onClose={() => setPreviewImage(null)}
          title="Generated Image Preview"
          size="xl"
        >
          <div className="space-y-4 font-inter">
            <div className="rounded-xl overflow-hidden bg-cloud-offwhite border border-cloud-border max-h-[70vh] flex items-center justify-center shadow-inner">
              <img
                src={previewImage.url}
                alt={previewImage.prompt}
                className="max-h-[68vh] w-auto object-contain"
              />
            </div>
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-slate-700 italic max-w-xl font-medium">
                "{previewImage.prompt}"
              </p>
              <a
                href={previewImage.url}
                download="unipilot_generated_image.png"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-tangerine-500 hover:bg-tangerine-600 text-white text-xs font-bold shadow-md transition"
              >
                <Download className="w-4 h-4" /> Download Full Resolution
              </a>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

export default ImageGenerationPage;
