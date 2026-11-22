import React, { useEffect } from 'react';
import {
  X,
  Layers,
  RotateCcw,
  Maximize2,
  Download,
  Image as ImageIcon,
} from 'lucide-react';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Spinner from '../ui/Spinner.jsx';
import EmptyState from '../ui/EmptyState.jsx';

export function GalleryDrawer({
  isOpen,
  onClose,
  pastJobs = [],
  loading = false,
  onRefresh,
  onPreview,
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

  return (
    <div className="fixed inset-0 z-50 overflow-hidden" aria-labelledby="gallery-drawer-title" role="dialog" aria-modal="true">
      {/* Dimmed backdrop */}
      <div
        className="fixed inset-0 bg-cobalt-950/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-2xl bg-white border-l border-cloud-border shadow-2xl flex flex-col justify-between">
          {/* Drawer Header */}
          <div className="p-5 border-b border-cloud-border flex items-center justify-between bg-cloud-offwhite/50">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-cobalt-950 text-tangerine-500 shadow-sm">
                <Layers className="w-5 h-5" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h2 id="gallery-drawer-title" className="text-lg font-bold text-cobalt-950 font-manrope">
                    Generated Gallery
                  </h2>
                  <Badge variant="outline" className="text-xs font-semibold text-cobalt-900 border-cobalt-300 bg-cobalt-50">
                    {pastJobs.length} Job{pastJobs.length !== 1 ? 's' : ''}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 font-inter">Your securely stored high-resolution creations</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={onRefresh}
                disabled={loading}
                className="text-slate-600 hover:text-cobalt-950 text-xs font-medium"
              >
                <RotateCcw className={`w-3.5 h-3.5 mr-1 ${loading ? 'animate-spin' : ''}`} /> Refresh
              </Button>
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
          <div className="flex-1 overflow-y-auto p-5">
            {loading && pastJobs.length === 0 ? (
              <div className="py-20 flex justify-center items-center">
                <Spinner size="lg" />
              </div>
            ) : pastJobs.length === 0 ? (
              <EmptyState
                icon={ImageIcon}
                title="No Images Generated Yet"
                description="Your completed generations will appear here. They are permanently and securely stored in your isolated profile directory."
                className="py-16"
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {pastJobs.map((j) => {
                  const hasImages = Array.isArray(j.images) && j.images.length > 0;
                  const primaryImg = hasImages ? j.images[0] : null;
                  const imgUrl = primaryImg ? primaryImg.url : j.imageUrl;

                  return (
                    <div
                      key={j._id}
                      className="bg-white border border-cloud-border rounded-xl overflow-hidden hover:border-cobalt-300 hover:shadow-md transition group flex flex-col justify-between"
                    >
                      <div className="relative aspect-video bg-cloud-offwhite border-b border-cloud-border flex items-center justify-center overflow-hidden">
                        {imgUrl ? (
                          <img
                            src={imgUrl}
                            alt={j.prompt}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                            onError={(e) => {
                              e.target.style.display = 'none';
                            }}
                          />
                        ) : (
                          <div className="flex flex-col items-center gap-2 text-slate-500 text-xs p-4 text-center">
                            <ImageIcon className="w-8 h-8 opacity-40 text-slate-400" />
                            <span className="font-medium">
                              {j.status === 'completed' ? 'Processing image' : `Status: ${j.status}`}
                            </span>
                          </div>
                        )}

                        {imgUrl && (
                          <div className="absolute inset-0 bg-cobalt-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                            <button
                              type="button"
                              onClick={() => onPreview && onPreview({ url: imgUrl, prompt: j.prompt, job: j })}
                              className="p-2.5 rounded-full bg-cobalt-900 text-white hover:bg-tangerine-500 transition shadow-lg"
                              title="View Full Resolution"
                            >
                              <Maximize2 className="w-4 h-4" />
                            </button>
                            <a
                              href={imgUrl}
                              download={`unipilot_${j._id}.png`}
                              className="p-2.5 rounded-full bg-cobalt-900 text-white hover:bg-tangerine-500 transition shadow-lg"
                              title="Download Image"
                            >
                              <Download className="w-4 h-4" />
                            </a>
                          </div>
                        )}

                        <div className="absolute top-2.5 left-2.5">
                          <Badge
                            variant={
                              j.status === 'completed'
                                ? 'success'
                                : j.status === 'failed'
                                ? 'danger'
                                : 'warning'
                            }
                            className="text-[10px] px-2 py-0.5 uppercase tracking-wider font-bold shadow-sm"
                          >
                            {j.status}
                          </Badge>
                        </div>

                        <div className="absolute top-2.5 right-2.5">
                          <span className="px-2 py-0.5 rounded-md bg-cobalt-950 text-[10px] text-white font-mono font-semibold shadow-sm">
                            {j.aspectRatio || '16:9'}
                          </span>
                        </div>
                      </div>

                      <div className="p-3.5 space-y-2 font-inter">
                        <p className="text-xs text-cobalt-950 line-clamp-2 font-medium" title={j.prompt}>
                          "{j.prompt}"
                        </p>
                        <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium pt-2 border-t border-cloud-border">
                          <span className="font-semibold text-cobalt-900">{j.model || 'Nano Banana Pro'}</span>
                          <span>{new Date(j.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Drawer Footer */}
          <div className="p-4 border-t border-cloud-border bg-cloud-offwhite/50 text-xs text-slate-500 flex items-center justify-between font-inter">
            <span>Showing authenticated user creations</span>
            <span className="font-semibold text-cobalt-950">{pastJobs.length} total</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default GalleryDrawer;
