import React, { useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { X, RefreshCw, Sparkles, ArrowRight } from 'lucide-react';
import { t } from '../lib/i18n';
import { useModalAccessibility } from '../lib/useModalAccessibility';
import '../styles/ios-auxiliary.css';

export function SmartSwapModal({
  isOpen,
  onClose,
  proposal,
  onConfirm,
  lang = 'el'
}) {
  const dialogRef = useRef(null);
  const cancelButtonRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();
  useModalAccessibility({ isOpen, onClose, dialogRef, initialFocusRef: cancelButtonRef });

  if (!proposal) return null;

  const categoryName = t(lang, `cat_${proposal.dislikedCategory}`) || proposal.dislikedCategory;
  const dislikedCourseName = proposal.dislikedCourse?.name || '';
  const courseA = proposal.replacementCourses?.[0];
  const courseB = proposal.replacementCourses?.[1];

  const message = t(lang, 'smart_swap_msg', {
    category: categoryName,
    dislikedCourse: dislikedCourseName,
    courseA: courseA?.name || '',
    courseB: courseB?.name || ''
  });

  const handleConfirm = () => {
    onConfirm(proposal.proposedItems);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="modal-overlay lg-scrim ios-auxiliary-scrim"
          onClick={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        >
          <motion.div
            className="modal-content bento-box smart-swap-modal ios-auxiliary-sheet"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="smart-swap-modal-title"
            aria-describedby="smart-swap-modal-description"
            tabIndex={-1}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 32 }}
          >
            <div className="modal-header">
              <div className="modal-header__title-row">
                <Sparkles size={20} className="modal-header__icon modal-header__icon--swap" aria-hidden="true" />
                <h3 id="smart-swap-modal-title" className="modal-header__title">{t(lang, 'smart_swap_title')}</h3>
              </div>
              <button type="button" className="icon-btn modal-close-btn" onClick={onClose} aria-label={lang === 'el' ? 'Κλείσιμο πρότασης' : 'Close suggestion'}>
                <X size={20} />
              </button>
            </div>

            <div className="modal-body">
              <p id="smart-swap-modal-description" className="modal-body__description smart-swap-description">
                {message}
              </p>

              <div className="smart-swap-cards">
                <div className="smart-swap-card smart-swap-card--disliked">
                  <span className="smart-swap-card__tag">{categoryName}</span>
                  <div className="smart-swap-card__name">{proposal.dislikedCourse?.name}</div>
                  <div className="smart-swap-card__meta">{proposal.dislikedCourse?.id} · {proposal.dislikedCourse?.ects} ECTS</div>
                </div>

                <div className="smart-swap-arrow" aria-hidden="true">
                  <ArrowRight size={20} />
                </div>

                <div className="smart-swap-card-group">
                  {courseA && (
                    <div className="smart-swap-card smart-swap-card--replacement">
                      <div className="smart-swap-card__name">{courseA.name}</div>
                      <div className="smart-swap-card__meta">{courseA.id} · {courseA.ects} ECTS</div>
                    </div>
                  )}
                  {courseB && (
                    <div className="smart-swap-card smart-swap-card--replacement">
                      <div className="smart-swap-card__name">{courseB.name}</div>
                      <div className="smart-swap-card__meta">{courseB.id} · {courseB.ects} ECTS</div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="modal-footer smart-swap-footer">
              <button ref={cancelButtonRef} type="button" className="lg-btn lg-btn--secondary" onClick={onClose}>
                {t(lang, 'cancel_btn')}
              </button>
              <button type="button" className="lg-btn lg-btn--primary" onClick={handleConfirm}>
                <RefreshCw size={15} />
                <span>{t(lang, 'confirm_swap_btn')}</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
