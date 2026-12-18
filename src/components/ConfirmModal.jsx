import React, { useRef } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useModalAccessibility } from '../lib/useModalAccessibility';
import '../styles/ios-auxiliary.css';

export function ConfirmModal({ isOpen, onClose, onConfirm, title, message, confirmLabel, cancelLabel, closeLabel = 'Close modal' }) {
  const dialogRef = useRef(null);
  const cancelButtonRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();
  useModalAccessibility({ isOpen, onClose, dialogRef, initialFocusRef: cancelButtonRef });

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="modal-overlay lg-scrim ios-auxiliary-scrim ios-auxiliary-scrim--alert"
          onClick={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        >
          <motion.div
            className="modal-content bento-box confirm-modal ios-auxiliary-sheet"
            ref={dialogRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-modal-title"
            aria-describedby="confirm-modal-message"
            tabIndex={-1}
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.92, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: 12 }}
            transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 32 }}
          >
            <div className="confirm-modal__header">
              <div className="confirm-modal__title-row">
                <AlertTriangle size={22} className="confirm-modal__icon" aria-hidden="true" />
                <h3 id="confirm-modal-title" className="confirm-modal__title">{title}</h3>
              </div>
              <button type="button" className="icon-btn confirm-modal__close" onClick={onClose} aria-label={closeLabel}>
                <X size={20} />
              </button>
            </div>

            <div className="confirm-modal__body">
              <p id="confirm-modal-message" className="confirm-modal__message">
                {message}
              </p>

              <div className="confirm-modal__actions">
                <button
                  ref={cancelButtonRef}
                  type="button"
                  className="lg-btn lg-btn--glass confirm-modal__cancel"
                  onClick={onClose}
                >
                  {cancelLabel || 'Cancel'}
                </button>
                <button
                  type="button"
                  className="lg-btn lg-btn--prominent is-danger confirm-modal__confirm"
                  onClick={onConfirm}
                >
                  {confirmLabel || 'Confirm'}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
