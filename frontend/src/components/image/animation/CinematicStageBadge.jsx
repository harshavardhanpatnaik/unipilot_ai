import React from 'react';
import { Sparkles, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

const STAGE_DESCRIPTIONS = {
  ready: 'Ready to create',
  preparing: 'Synthesizing visual concepts...',
  opening_flow: 'Opening isolated generation space...',
  configuring: 'Harmonizing model & aspect ratio...',
  submitting_prompt: 'Composing neural prompt field...',
  generating: 'Rendering high-resolution artwork...',
  downloading: 'Resolving crystal clarity & color grade...',
  saving_result: 'Validating magic bytes & saving to vault...',
  completed: 'Creation Complete',
  failed: 'Generation interrupted',
  cancelled: 'Generation stopped',
};

export function CinematicStageBadge({ status = 'ready', moodTheme }) {
  const isWorking = ['preparing', 'opening_flow', 'configuring', 'submitting_prompt', 'generating', 'downloading', 'saving_result'].includes(status);
  const isCompleted = status === 'completed';
  const isFailed = status === 'failed';
  const label = STAGE_DESCRIPTIONS[status] || status.replace('_', ' ');

  const accentColor = moodTheme?.accentGlow || 'rgba(249, 115, 22, 0.7)';

  return (
    <div
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full backdrop-blur-xl bg-slate-950/70 border border-white/15 text-white shadow-2xl transition-all duration-500 font-inter text-xs select-none pointer-events-none"
      style={{
        boxShadow: `0 0 25px -5px ${accentColor}`,
      }}
    >
      {isWorking ? (
        <span className="relative flex h-2.5 w-2.5">
          <span
            className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
            style={{ backgroundColor: accentColor }}
          />
          <span
            className="relative inline-flex rounded-full h-2.5 w-2.5 shadow-sm"
            style={{ backgroundColor: accentColor }}
          />
        </span>
      ) : isCompleted ? (
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
      ) : isFailed ? (
        <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
      ) : (
        <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
      )}

      <span className="font-semibold tracking-wide text-slate-100 font-manrope">
        {label}
      </span>
    </div>
  );
}

export default CinematicStageBadge;
