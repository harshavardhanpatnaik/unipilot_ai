import React, { useEffect } from 'react';
import {
  X,
  Clock,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  StopCircle,
  RotateCcw,
  Info,
} from 'lucide-react';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Spinner from '../ui/Spinner.jsx';
import Alert from '../ui/Alert.jsx';
import EmptyState from '../ui/EmptyState.jsx';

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

export function GenerationStatusDrawer({
  isOpen,
  onClose,
  activeJob,
  onCancel,
  onRetry,
  cancelling,
}) {
  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isGenerating =
    activeJob &&
    !['completed', 'failed', 'cancelled', 'ready'].includes(activeJob.status);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden" aria-labelledby="slide-over-title" role="dialog" aria-modal="true">
      {/* Dimmed backdrop */}
      <div
        className="fixed inset-0 bg-cobalt-950/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-lg bg-white border-l border-cloud-border shadow-2xl flex flex-col justify-between">
          {/* Drawer Header */}
          <div className="p-5 border-b border-cloud-border flex items-center justify-between bg-cloud-offwhite/50">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-cobalt-950 text-tangerine-500 shadow-sm">
                <Clock className="w-5 h-5" />
              </span>
              <div>
                <h2 id="slide-over-title" className="text-lg font-bold text-cobalt-950 font-manrope">
                  Generation Status
                </h2>
                <p className="text-xs text-slate-500 font-inter">Live lifecycle progress and runtime logs</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {activeJob && (
                <Badge
                  variant={
                    activeJob.status === 'completed'
                      ? 'success'
                      : activeJob.status === 'failed'
                      ? 'danger'
                      : activeJob.status === 'cancelled'
                      ? 'warning'
                      : 'primary'
                  }
                  className="capitalize text-xs font-semibold px-2.5 py-0.5"
                >
                  {activeJob.status.replace('_', ' ')}
                </Badge>
              )}
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl text-slate-400 hover:text-cobalt-950 hover:bg-slate-100 transition"
                aria-label="Close panel"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Drawer Body - Scrollable */}
          <div className="flex-1 overflow-y-auto p-5 space-y-6">
            {activeJob ? (
              <div className="space-y-6">
                {/* Active Job Meta */}
                <div className="bg-cloud-offwhite border border-cloud-border rounded-xl p-4 space-y-2.5 text-xs text-slate-700 font-inter">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Job ID:</span>
                    <span className="font-mono font-bold text-cobalt-950">{activeJob._id}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Model:</span>
                    <span className="text-cobalt-950 font-semibold">{activeJob.model}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Ratio & Count:</span>
                    <span className="text-cobalt-950 font-semibold">
                      {activeJob.aspectRatio} • x{activeJob.imageCount}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-cloud-border">
                    <span className="text-slate-500 font-medium block mb-1">Prompt:</span>
                    <p className="text-cobalt-950 italic line-clamp-2 font-medium">"{activeJob.prompt}"</p>
                  </div>
                </div>

                {/* 11 States Timeline */}
                <div className="space-y-2.5">
                  <label className="block text-xs font-bold text-cobalt-900 uppercase tracking-wider font-manrope">
                    Progress Pipeline
                  </label>
                  <div className="bg-cloud-offwhite border border-cloud-border rounded-xl p-3.5 space-y-2.5">
                    {GENERATION_STATES.slice(1, 9).map((step, idx) => {
                      const stateOrder = [
                        'preparing',
                        'opening_flow',
                        'configuring',
                        'submitting_prompt',
                        'generating',
                        'downloading',
                        'saving_result',
                        'completed',
                      ];
                      const currentIndex = stateOrder.indexOf(activeJob.status);
                      const thisIndex = stateOrder.indexOf(step.key);

                      let stepState = 'pending';
                      if (activeJob.status === 'completed' || (currentIndex !== -1 && thisIndex < currentIndex)) {
                        stepState = 'done';
                      } else if (thisIndex === currentIndex) {
                        stepState = 'active';
                      }

                      return (
                        <div key={step.key} className="flex items-center gap-3 text-xs font-inter">
                          <div className="flex-shrink-0">
                            {stepState === 'done' ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            ) : stepState === 'active' ? (
                              <Spinner size="sm" className="text-tangerine-500" />
                            ) : (
                              <div className="w-4 h-4 rounded-full border border-slate-300 bg-white flex items-center justify-center text-[10px] font-bold text-slate-500">
                                {idx + 1}
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <span
                              className={`font-semibold ${
                                stepState === 'active'
                                  ? 'text-tangerine-600 font-bold'
                                  : stepState === 'done'
                                  ? 'text-cobalt-950'
                                  : 'text-slate-400'
                              }`}
                            >
                              {step.label}
                            </span>
                            <span className="text-[11px] sm:text-xs text-slate-500 ml-1.5 font-normal">
                              — {step.desc}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Execution Logs Terminal */}
                {Array.isArray(activeJob.logs) && activeJob.logs.length > 0 && (
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-cobalt-900 uppercase tracking-wider font-manrope">
                      Execution Logs
                    </label>
                    <div className="bg-cobalt-950 border border-cobalt-900 rounded-xl p-3.5 max-h-48 overflow-y-auto space-y-1.5 font-mono text-[12px] text-cobalt-100 shadow-inner">
                      {activeJob.logs.map((lg, i) => (
                        <div key={i} className="flex items-start gap-2 leading-relaxed">
                          <span className="text-slate-400 text-[11px] font-mono shrink-0">
                            {new Date(lg.timestamp).toLocaleTimeString()}
                          </span>
                          <span className="text-tangerine-400 font-semibold shrink-0">[{lg.status}]</span>
                          <span className="text-cobalt-50 break-words">{lg.message}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Error Display if Failed */}
                {activeJob.status === 'failed' && (
                  <Alert variant="danger">
                    <div className="space-y-1.5">
                      <p className="font-bold text-xs flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4 text-red-600" /> Generation Failed
                      </p>
                      <p className="text-xs text-red-900 font-medium">
                        {activeJob.error || 'An unexpected automation error occurred.'}
                      </p>
                      {onRetry && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={onRetry}
                          className="mt-2 border-red-600 text-red-800 hover:bg-red-100 font-semibold text-xs"
                        >
                          <RotateCcw className="w-3.5 h-3.5 mr-1" /> Retry Generation
                        </Button>
                      )}
                    </div>
                  </Alert>
                )}

                {/* Active Action Controls (Cancel) */}
                {isGenerating && onCancel && (
                  <div className="pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={onCancel}
                      disabled={cancelling}
                      className="w-full border-red-500 text-red-700 hover:bg-red-50 font-semibold text-xs sm:text-sm py-2.5 rounded-xl flex items-center justify-center gap-2"
                    >
                      <StopCircle className="w-4 h-4 text-red-600" />
                      {cancelling ? 'Cancelling...' : 'Cancel Generation'}
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <EmptyState
                icon={Sparkles}
                title="No Active Job"
                description="Configure your prompt and settings in the Image Studio and click 'Generate Image' to monitor live progress."
                className="py-12"
              />
            )}
          </div>

          {/* Drawer Footer Notice */}
          <div className="p-4 border-t border-cloud-border bg-cloud-offwhite/50 text-xs text-slate-500 flex items-center gap-2 font-inter">
            <Info className="w-4 h-4 text-cobalt-800 flex-shrink-0" />
            <span>Dedicated profile isolation guarantees multi-tenant job privacy.</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default GenerationStatusDrawer;
