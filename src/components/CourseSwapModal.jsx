import React, { useRef } from 'react';
import { X, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { specializations } from '../data/courses';
import { t } from '../lib/i18n';
import { useModalAccessibility } from '../lib/useModalAccessibility';
import '../styles/ios-auxiliary.css';

export function CourseSwapModal({ isOpen, onClose, courseToSwap, poolCourses, onSwap, lang = 'el' }) {
  const dialogRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();
  useModalAccessibility({ isOpen, onClose, dialogRef });

  const matchingCourses = (poolCourses || []).filter(c => {
    if (c.id === courseToSwap?.id) return false;
    if (c.type === 'core') return false;
    if (!c.specs || !courseToSwap?.specs) return false;
    return c.specs.some(spec => courseToSwap.specs.includes(spec));
  });

  const getSpecColor = (specId) => {
    const spec = specializations.find(s => s.id === specId);
    return spec ? spec.color : '#cbd5e1';
  };

  const getSpecName = (specId) => {
    const spec = specializations.find(s => s.id === specId);
    return spec ? spec.name : '';
  };

  return (
    <AnimatePresence>
      {isOpen && courseToSwap && (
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
            className="modal-content bento-box swap-modal ios-auxiliary-sheet"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="swap-modal-title"
            aria-describedby="swap-modal-description"
            tabIndex={-1}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 32 }}
          >
            <div className="modal-header">
              <div className="modal-header__title-row">
                <RefreshCw size={20} className="modal-header__icon modal-header__icon--swap" aria-hidden="true" />
                <h3 id="swap-modal-title" className="modal-header__title">{t(lang, 'swap_title', { name: courseToSwap.name })}</h3>
              </div>
              <button type="button" className="icon-btn modal-close-btn" onClick={onClose} aria-label={lang === 'el' ? 'Κλείσιμο αντικατάστασης' : 'Close swap'}>
                <X size={20} />
              </button>
            </div>

            <div className="modal-body">
              <p id="swap-modal-description" className="modal-body__description">
                {t(lang, 'swap_instructions')}
              </p>

              {matchingCourses.length === 0 ? (
                <div className="no-results swap-empty">
                  {t(lang, 'swap_no_results')}
                </div>
              ) : (
                <div className="course-list">
                  {matchingCourses.map(course => (
                    <button
                      type="button"
                      key={course.id}
                      className="list-item swap-candidate-item"
                      onClick={() => onSwap(courseToSwap, course)}
                      aria-label={`${t(lang, 'select_btn')}: ${course.name}`}
                    >
                      <div className="list-item-info">
                        <div className="list-item-title">{course.name}</div>
                        <div className="list-item-meta">
                          <span className="course-code-badge">{course.id}</span>
                          <span className="lg-chip lg-chip--muted">{course.ects} ECTS</span>
                          <div className="course-specs">
                            {course.specs.map(specId => (
                              <span
                                key={specId}
                                className="spec-dot"
                                style={{ '--spec-color': getSpecColor(specId) }}
                                title={getSpecName(specId)}
                              ></span>
                            ))}
                          </div>
                        </div>
                      </div>
                      <div className="list-item-action">
                        <span className="lg-btn lg-btn--glass swap-action-btn">
                          <RefreshCw size={14} />
                          {t(lang, 'select_btn')}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
