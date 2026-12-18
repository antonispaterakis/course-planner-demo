import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { X, Check, ArrowRight } from 'lucide-react';
import { courseTerm } from '../data/courses';
import { t } from '../lib/i18n';
import { useModalAccessibility } from '../lib/useModalAccessibility';
import '../styles/move-sheet.css';

const SEM_ID_RE = /^sem-(\d+)$/;
const POOL_ID = 'pool';

function reasonKeyFor(course, containerId) {
  if (containerId === POOL_ID) {
    return course.type === 'core' ? 'move_reason_core' : 'move_reason_unavailable';
  }

  if (SEM_ID_RE.test(containerId)) {
    const term = courseTerm(course);
    if (term === 'ΧΕ') return 'move_reason_winter';
    if (term === 'ΕΕ') return 'move_reason_spring';
    return 'move_reason_unavailable';
  }

  if (course.status === 'passed') return 'move_reason_passed';

  return 'move_reason_unavailable';
}

export function MoveCourseSheet({
  isOpen,
  course,
  containers,
  currentContainerId,
  canDrop,
  onMove,
  onClose,
  lang = 'el'
}) {
  const dialogRef = useRef(null);
  const firstOptionRef = useRef(null);

  useModalAccessibility({ isOpen, onClose, dialogRef, initialFocusRef: firstOptionRef });

  const prefersReducedMotion = useReducedMotion();
  const open = Boolean(isOpen && course);

  const options = open
    ? (containers || []).map((container) => {
        const isCurrent = container.id === currentContainerId;
        const allowed = !isCurrent && Boolean(canDrop?.(course, container.id));
        return {
          id: container.id,
          label: container.label,
          isCurrent,
          allowed,
          reasonKey: isCurrent || allowed ? null : reasonKeyFor(course, container.id)
        };
      })
    : [];

  const firstEnabledIndex = options.findIndex((option) => option.allowed);

  const handleSelect = (containerId) => {
    onMove(containerId);
    onClose();
  };

  if (!open) return null;

  return createPortal(
    (
        <motion.div
          className="move-sheet__scrim"
          onClick={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        >
          <motion.div
            className="move-sheet"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="move-sheet-title"
            tabIndex={-1}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.5 }}
            dragSnapToOrigin
            onDragEnd={(event, info) => {
              if (info.offset.y > 80 || info.velocity.y > 300) {
                onClose();
              }
            }}
            style={{ paddingBottom: 'env(safe-area-inset-bottom, 16px)' }}
            initial={prefersReducedMotion ? { opacity: 0 } : { y: '100%' }}
            animate={prefersReducedMotion ? { opacity: 1 } : { y: 0 }}
            transition={
              prefersReducedMotion
                ? { duration: 0.15 }
                : { type: 'spring', stiffness: 420, damping: 40, mass: 0.9 }
            }
          >
            <div
              className="move-sheet__grabber"
              aria-hidden="true"
              style={{ cursor: 'grab', touchAction: 'none' }}
            />

            <div className="move-sheet__header">
              <div className="move-sheet__heading">
                <h3 id="move-sheet-title" className="move-sheet__title">
                  {t(lang, 'move_sheet_title')}
                </h3>
                <p className="move-sheet__subtitle">
                  <span className="move-sheet__course-name">{course.name}</span>
                  <span className="course-code-badge move-sheet__course-code">{course.id}</span>
                </p>
              </div>
              <button
                type="button"
                className="icon-btn move-sheet__close"
                onClick={onClose}
                aria-label={t(lang, 'move_sheet_close')}
              >
                <X size={20} />
              </button>
            </div>

            <div className="move-sheet__body">
              {firstEnabledIndex === -1 && (
                <p className="move-sheet__empty">{t(lang, 'move_sheet_empty')}</p>
              )}

              <ul className="move-sheet__list">
                {options.map((option, index) => (
                  <li key={option.id} className="move-sheet__item">
                    <button
                      type="button"
                      ref={index === firstEnabledIndex ? firstOptionRef : undefined}
                      className={[
                        'move-sheet__option',
                        option.isCurrent ? 'move-sheet__option--current' : '',
                        !option.isCurrent && !option.allowed ? 'move-sheet__option--blocked' : ''
                      ].filter(Boolean).join(' ')}
                      style={{ minHeight: '44px' }}
                      disabled={!option.allowed}
                      aria-current={option.isCurrent ? 'true' : undefined}
                      onClick={() => handleSelect(option.id)}
                    >
                      <span className="move-sheet__option-label">{option.label}</span>

                      {option.isCurrent && (
                        <span className="lg-chip lg-chip--muted move-sheet__badge">
                          <Check size={13} aria-hidden="true" />
                          {t(lang, 'move_sheet_current')}
                        </span>
                      )}

                      {option.reasonKey && (
                        <span className="lg-chip lg-chip--muted move-sheet__badge move-sheet__badge--reason">
                          {t(lang, option.reasonKey)}
                        </span>
                      )}

                      {option.allowed && (
                        <ArrowRight size={16} className="move-sheet__arrow" aria-hidden="true" />
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        </motion.div>
    ),
    document.body
  );
}

export default MoveCourseSheet;
