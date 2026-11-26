import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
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
  StopCircle,
  Maximize2,
} from 'lucide-react';

import imageJobService from '../services/imageJob.service.js';
import googleFlowService from '../services/googleFlow.service.js';
import Button from '../components/ui/Button.jsx';
import Alert from '../components/ui/Alert.jsx';
import Modal from '../components/ui/Modal.jsx';
import Spinner from '../components/ui/Spinner.jsx';

import VisualPreviewArea from '../components/image/VisualPreviewArea.jsx';
import GenerationStatusDrawer from '../components/image/GenerationStatusDrawer.jsx';
import GalleryDrawer from '../components/image/GalleryDrawer.jsx';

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
  { id: '16:9', label: '16:9', desc: 'Wide', boxClass: 'w-8 h-[18px]' },
  { id: '4:3', label: '4:3', desc: 'Classic', boxClass: 'w-7 h-[21px]' },
  { id: '1:1', label: '1:1', desc: 'Square', boxClass: 'w-6 h-6' },
  { id: '3:4', label: '3:4', desc: 'Portrait', boxClass: 'w-[18px] h-6' },
  { id: '9:16', label: '9:16', desc: 'Story', boxClass: 'w-[14px] h-6' },
];

const IMAGE_COUNTS = [1, 2, 3, 4];

export function ImageGenerationPage() {
  const location = useLocation();
  const [prompt, setPrompt] = useState(location.state?.prompt || '');
  const [model, setModel] = useState('Nano Banana Pro');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [imageCount, setImageCount] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [activeJob, setActiveJob] = useState(null);
  const [pastJobs, setPastJobs] = useState([]);
  const [loadingPastJobs, setLoadingPastJobs] = useState(true);
  const [gfStatus, setGfStatus] = useState(null);
  const [checkingGf, setCheckingGf] = useState(true);

  const [isStatusDrawerOpen, setIsStatusDrawerOpen] = useState(false);
  const [isGalleryDrawerOpen, setIsGalleryDrawerOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [previewActive, setPreviewActive] = useState(false);

  const pollIntervalRef = useRef(null);

  useEffect(() => {
    checkGoogleFlowStatus();
    loadPastJobs();

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, []);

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
    } catch {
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
      setActiveJob((prev) => {
        if (!prev && jobList.length > 0) {
          const latestCompleted = jobList.find((j) => j.status === 'completed');
          return latestCompleted || null;
        }
        return prev;
      });
    } catch {
      // non-fatal
    } finally {
      setLoadingPastJobs(false);
    }
  };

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

  useEffect(() => {
    if (!activeJob) return;
    const status = activeJob.status;
    const workingStates = ['ready', 'preparing', 'opening_flow', 'configuring', 'submitting_prompt', 'generating', 'downloading', 'saving_result'];

    if (workingStates.includes(status) || status === 'completed') {
      setPreviewActive(true);
    } else {
      setPreviewActive(false);
    }
  }, [activeJob?.status]);

  const isGenerating =
    activeJob &&
    !['completed', 'failed', 'cancelled', 'ready'].includes(activeJob.status);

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
    } catch {
      setFeedback({ type: 'danger', message: 'Failed to cancel generation job.' });
    } finally {
      setCancelling(false);
    }
  };

  const completedImage = activeJob?.status === 'completed'
    ? (activeJob.images?.[0]?.url || activeJob.imageUrl || null)
    : null;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Studio Top Header */}
      <header className="clay-surface-ivory p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 clay-reveal">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 clay-squircle-forest flex items-center justify-center flex-shrink-0">
            <Wand2 className="w-6 h-6 text-clay-sage" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-extrabold text-clay-forest">
                Image Studio
              </h1>
              <span className="clay-pill-sage px-3 py-0.5 text-xs">
                Google Flow
              </span>
            </div>
            <p className="text-xs sm:text-sm text-clay-olive mt-0.5">
              Sculpt academic illustrations, visual diagrams, and study posters.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsStatusDrawerOpen(true)}
            className={`px-4 py-2 text-xs sm:text-sm inline-flex items-center gap-2 ${
              isGenerating ? 'clay-pill-primary animate-pulse' : 'clay-pill-ivory'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Generation Status</span>
            {activeJob && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-white/30">
                {activeJob.status.replace('_', ' ')}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsGalleryDrawerOpen(true)}
            className="clay-pill-ivory px-4 py-2 text-xs sm:text-sm inline-flex items-center gap-2"
          >
            <Layers className="w-4 h-4 text-clay-terracotta" />
            <span>Gallery</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-clay-forest text-clay-ivory font-mono">
              {pastJobs.length}
            </span>
          </button>

          {checkingGf ? (
            <div className="clay-recessed-ivory px-3 py-1.5 rounded-full">
              <Spinner size="sm" label="" />
            </div>
          ) : gfStatus?.connected || gfStatus?.status === 'connected' ? (
            <div
              className="clay-pill-sage px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
              title={`Authenticated via isolated profile: ${gfStatus.accountEmail}`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-clay-forest" />
              <span>{gfStatus.accountEmail?.split('@')[0] || 'Connected'}</span>
            </div>
          ) : (
            <Link
              to="/settings"
              className="clay-pill-ivory px-3.5 py-2 text-xs inline-flex items-center gap-1.5 text-clay-terracottaDeep"
            >
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Connect Google Flow</span>
            </Link>
          )}
        </div>
      </header>

      {feedback && (
        <Alert variant={feedback.type} onDismiss={() => setFeedback(null)}>
          {feedback.message}
        </Alert>
      )}

      {activeJob?.status === 'failed' && (
        <Alert variant="danger" title="Generation Failed">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-clay-forest">
              {activeJob.error || 'An unexpected automation error occurred.'}
            </p>
            <Button size="sm" variant="primary" onClick={handleGenerate} icon={RotateCcw}>
              Retry Generation
            </Button>
          </div>
        </Alert>
      )}

      {/* Strict 12-Column Desktop Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Control Studio (lg:col-span-5) — Never clipped by overflow-hidden */}
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-5 clay-surface-ivory p-5 sm:p-6 space-y-5 clay-reveal clay-stagger-1"
        >
          <div className="flex items-center justify-between pb-3 border-b border-clay-forest/10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 clay-squircle-forest flex items-center justify-center">
                <ImageIcon className="w-5 h-5 text-clay-sage" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-clay-forest">Control Studio</h2>
                <p className="text-xs text-clay-olive">Craft prompt & parameters</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="clay-pill-sage px-3 py-1 text-[11px]">Mode: Image</span>
              <span className="clay-recessed-ivory px-3 py-1 text-[11px] font-bold text-clay-olive rounded-full">Agent: OFF</span>
            </div>
          </div>

          {/* 1. Deeply Recessed Clay Prompt Well */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="prompt-input" className="text-xs font-bold uppercase tracking-wider text-clay-forest">
                Prompt
              </label>
              <span className={`text-xs font-mono font-bold ${prompt.length > 900 ? 'text-clay-terracotta' : 'text-clay-olive'}`}>
                {prompt.length} / 1000
              </span>
            </div>
            <div className="relative clay-recessed-ivory p-1">
              <textarea
                id="prompt-input"
                rows={4}
                maxLength={1000}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleGenerate(e);
                  }
                }}
                disabled={isGenerating || isSubmitting}
                placeholder="Describe the academic diagram, illustration, or visual concept you want to create..."
                className="w-full bg-transparent p-3 text-sm text-clay-forest placeholder-clay-olive/70 focus:outline-none resize-none leading-relaxed"
              />
              {prompt && (
                <button
                  type="button"
                  onClick={() => setPrompt('')}
                  disabled={isGenerating}
                  className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full clay-pill-ivory flex items-center justify-center text-clay-olive hover:text-clay-forest"
                  title="Clear prompt"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* 2. Model Selector Pill Group */}
          <div className="space-y-2">
            <span className="block text-xs font-bold uppercase tracking-wider text-clay-forest">
              Model
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2">
              {SUPPORTED_MODELS.map((m) => {
                const isSelected = model === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={isGenerating}
                    onClick={() => setModel(m.id)}
                    className={`px-4 py-2.5 rounded-2xl text-left flex items-center justify-between transition-all ${
                      isSelected
                        ? 'clay-pill-sage text-clay-forest'
                        : 'clay-recessed-ivory text-clay-olive hover:text-clay-forest'
                    }`}
                  >
                    <span className="text-xs font-bold truncate">{m.name}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isSelected ? 'bg-clay-forest text-clay-ivory' : 'bg-white/60 text-clay-olive'
                    }`}>
                      {m.tag}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Visual Aspect Ratio Tactile Tile Grid */}
          <div className="space-y-2">
            <span className="block text-xs font-bold uppercase tracking-wider text-clay-forest">
              Aspect Ratio
            </span>
            <div className="grid grid-cols-5 gap-2">
              {ASPECT_RATIOS.map((ar) => {
                const isSelected = aspectRatio === ar.id;
                return (
                  <button
                    key={ar.id}
                    type="button"
                    disabled={isGenerating}
                    onClick={() => setAspectRatio(ar.id)}
                    className={`p-2 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all ${
                      isSelected
                        ? 'clay-surface-sage ring-2 ring-clay-terracotta/50'
                        : 'clay-recessed-ivory hover:bg-clay-ivory'
                    }`}
                  >
                    <div className="h-7 flex items-center justify-center">
                      <div
                        className={`${ar.boxClass} rounded-[4px] border-2 ${
                          isSelected ? 'border-clay-forest bg-clay-terracotta/25' : 'border-clay-olive/60 bg-white/50'
                        }`}
                      />
                    </div>
                    <span className="text-[11px] font-extrabold text-clay-forest">{ar.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Generation Count Segmented Clay Pill */}
          <div className="space-y-2">
            <span className="block text-xs font-bold uppercase tracking-wider text-clay-forest">
              Generation Count
            </span>
            <div className="clay-recessed-ivory p-1.5 grid grid-cols-4 gap-1.5 rounded-full">
              {IMAGE_COUNTS.map((cnt) => {
                const isSelected = imageCount === cnt;
                return (
                  <button
                    key={cnt}
                    type="button"
                    disabled={isGenerating}
                    onClick={() => setImageCount(cnt)}
                    className={`py-2 rounded-full text-xs font-extrabold transition-all ${
                      isSelected
                        ? 'clay-pill-forest text-clay-ivory'
                        : 'text-clay-olive hover:text-clay-forest'
                    }`}
                  >
                    {cnt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Anchored Primary Action Bar (Always Visible & High-Contrast) */}
          <div className="pt-4 border-t border-clay-forest/10 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setPrompt('')}
              disabled={isGenerating || !prompt}
              className="clay-pill-ivory px-4 py-2.5 text-xs inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Form</span>
            </button>

            {isGenerating ? (
              <button
                type="button"
                onClick={handleCancel}
                disabled={cancelling}
                className="clay-pill-forest px-5 py-3 text-sm inline-flex items-center gap-2 flex-1 justify-center"
              >
                <StopCircle className="w-4 h-4 text-clay-terracotta" />
                <span>{cancelling ? 'Cancelling...' : 'Cancel Generation'}</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={isSubmitting}
                className="clay-pill-primary px-6 py-3 text-sm inline-flex items-center justify-center gap-2 flex-1 sm:flex-initial"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isSubmitting ? 'Starting...' : 'Generate Image'}</span>
              </button>
            )}
          </div>
        </form>

        {/* Right Preview Canvas (lg:col-span-7) */}
        <div className="lg:col-span-7 clay-surface-ivory p-5 sm:p-6 space-y-4 clay-reveal clay-stagger-2">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-clay-forest/10">
            <div>
              <h2 className="text-lg font-extrabold text-clay-forest">Preview Canvas</h2>
              <p className="text-xs text-clay-olive">
                Ratio {activeJob?.aspectRatio || aspectRatio} • {activeJob?.model || model}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {completedImage && (
                <>
                  <button
                    type="button"
                    onClick={() => setPreviewImage({ url: completedImage, prompt: activeJob?.prompt || prompt, job: activeJob })}
                    className="clay-pill-ivory px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Expand</span>
                  </button>
                  <a
                    href={completedImage}
                    download="unipilot_generated_image.png"
                    className="clay-pill-primary px-4 py-2 text-xs inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </a>
                </>
              )}
            </div>
          </div>

          <div className="clay-recessed-ivory p-3 sm:p-4 rounded-[24px]">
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
        </div>
      </div>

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
          size="lg"
        >
          <div className="space-y-4">
            <div className="clay-recessed-ivory p-3 flex items-center justify-center max-h-[65vh] overflow-hidden">
              <img
                src={previewImage.url}
                alt={previewImage.prompt}
                className="max-h-[60vh] w-auto object-contain rounded-xl"
              />
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <p className="text-xs text-clay-olive italic max-w-xl font-medium">
                "{previewImage.prompt}"
              </p>
              <a
                href={previewImage.url}
                download="unipilot_generated_image.png"
                className="clay-pill-primary px-5 py-2.5 text-xs inline-flex items-center justify-center gap-1.5 flex-shrink-0"
              >
                <Download className="w-4 h-4" />
                <span>Download Full Resolution</span>
              </a>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

export default ImageGenerationPage;
