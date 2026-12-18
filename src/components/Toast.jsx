import React, { useEffect } from 'react';
import { AlertCircle, X, CheckCircle, Info } from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import '../styles/ios-auxiliary.css';

export function Toast({ toast, onClose }) {
  const prefersReducedMotion = useReducedMotion();
  const toastKey = toast
    ? `${toast.title ?? ''}|${toast.message}|${toast.type}|${toast.duration ?? ''}`
    : null;

  useEffect(() => {
    if (!toastKey) return;
    const duration = toast.duration ?? 2600;
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [toastKey, onClose, toast?.duration]);

  const toastType = toast?.type || 'info';
  const duration = toast?.duration ?? 2600;

  return (
    <div className="toast-layer ios-auxiliary-toast-layer" aria-live="polite" aria-atomic="true">
      <AnimatePresence>
        {toast && (
          <motion.div
            className={`custom-toast ios-auxiliary-toast toast--${toastType}`}
            initial={prefersReducedMotion ? false : { opacity: 0, y: -18, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.95 }}
            transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 400, damping: 28 }}
          >
          <div className="toast-icon" aria-hidden="true">
            {toastType === 'error' ? (
              <AlertCircle className="toast-icon-svg toast-icon-svg--error" size={20} />
            ) : toastType === 'success' ? (
              <CheckCircle className="toast-icon-svg toast-icon-svg--success" size={20} />
            ) : (
              <Info className="toast-icon-svg toast-icon-svg--info" size={20} />
            )}
          </div>

          <div className="toast-content">
            {toast.title && <div className="toast-title">{toast.title}</div>}
            <div className="toast-message">{toast.message}</div>
            {toast.action && (
              <button
                type="button"
                className="toast-action-btn"
                onClick={() => {
                  toast.action.onClick();
                  onClose();
                }}
              >
                {toast.action.label}
              </button>
            )}
          </div>

          <button
            type="button"
            className="toast-close"
            onClick={onClose}
            aria-label="Dismiss toast"
          >
            <X size={16} />
          </button>

          <motion.div
            className={`toast-progress-bar toast-progress-bar--${toastType}`}
            aria-hidden="true"
            initial={{ scaleX: 1 }}
            animate={{ scaleX: prefersReducedMotion ? 1 : 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : duration / 1000, ease: 'linear' }}
          />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
