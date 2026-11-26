import React, { useEffect, useCallback } from 'react';
import { X } from 'lucide-react';

/**
 * Accessible Claymorphism modal dialog with backdrop, keyboard dismiss, and scroll lock.
 */
export function Modal({ isOpen, onClose, title, children, footer, size = 'md' }) {
  const sizeClasses = {
    sm: 'max-w-sm',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
  };

  const handleEscape = useCallback(
    (e) => {
      if (e.key === 'Escape') onClose();
    },
    [onClose],
  );

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [isOpen, handleEscape]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-clay-forestDeep/45 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Clay Panel */}
      <div
        className={`relative clay-surface-ivory clay-reveal
          w-full ${sizeClasses[size]} max-h-[85vh] flex flex-col overflow-hidden`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-clay-forest/10">
          <h2 id="modal-title" className="text-lg font-bold text-clay-forest">
            {title}
          </h2>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full clay-pill-ivory flex items-center justify-center text-clay-olive hover:text-clay-forest"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 overflow-y-auto flex-1">{children}</div>

        {/* Footer */}
        {footer && (
          <div className="px-6 py-4 border-t border-clay-forest/10 flex items-center justify-end gap-3 bg-clay-ivoryDeep/40">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export default Modal;
