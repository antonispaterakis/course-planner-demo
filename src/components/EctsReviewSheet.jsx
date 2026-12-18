import { THESIS_ID, INTERNSHIP_ID } from '../data/courses';
import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, GraduationCap, TriangleAlert, X } from 'lucide-react';
import { t } from '../lib/i18n';
import { useModalAccessibility } from '../lib/useModalAccessibility';
import '../styles/move-sheet.css';
import '../styles/ects-review-sheet.css';

const sumEcts = (courses) => courses.reduce((sum, course) => sum + (course.ects || 0), 0);

export function EctsReviewSheet({
  isOpen,
  summary,
  coursesInPlan = [],
  onClose,
  lang = 'el'
}) {
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  useModalAccessibility({
    isOpen,
    onClose,
    dialogRef,
    initialFocusRef: closeButtonRef
  });

  if (!isOpen || !summary) return null;

  const coreEcts = sumEcts(coursesInPlan.filter(course => course.type === 'core' && course.id !== THESIS_ID));
  const electiveEcts = sumEcts(coursesInPlan.filter(course => course.type === 'elective' && course.id !== INTERNSHIP_ID));
  const progress = Math.min(100, Math.round((summary.totalPlannedEcts / summary.totalGraduationEcts) * 100));
  const hasGap = summary.ectsGap > 0;

  const rows = [
    { label: t(lang, 'ects_review_core'), value: coreEcts, target: summary.fixedCoreEcts },
    { label: t(lang, 'ects_review_thesis'), value: summary.thesisEcts, target: 20 },
    { label: t(lang, 'ects_review_internship'), value: summary.internshipEcts, target: 10, optional: true },
    { label: t(lang, 'ects_review_electives'), value: electiveEcts, target: summary.requiredElectiveEcts }
  ];

  return createPortal(
    <motion.div
      className="move-sheet__scrim"
      data-ects-review-sheet
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
    >
      <motion.section
        className="move-sheet ects-review-sheet"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ects-review-title"
        tabIndex={-1}
        initial={prefersReducedMotion ? { opacity: 0 } : { y: '100%' }}
        animate={prefersReducedMotion ? { opacity: 1 } : { y: 0 }}
        transition={prefersReducedMotion
          ? { duration: 0.15 }
          : { type: 'spring', stiffness: 420, damping: 40, mass: 0.9 }}
      >
        <div className="move-sheet__grabber" aria-hidden="true" />

        <header className="move-sheet__header">
          <div className="move-sheet__heading">
            <h3 id="ects-review-title" className="move-sheet__title">
              {t(lang, 'ects_review_title')}
            </h3>
            <p className="move-sheet__subtitle ects-review__subtitle">
              {t(lang, 'ects_review_subtitle')}
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="icon-btn move-sheet__close"
            onClick={onClose}
            aria-label={t(lang, 'move_sheet_close')}
          >
            <X size={20} />
          </button>
        </header>

        <div className="move-sheet__body ects-review__body">
          <section className={`ects-review__hero ${hasGap ? 'has-gap' : 'is-complete'}`}>
            <div className="ects-review__hero-top">
              <GraduationCap size={22} aria-hidden="true" />
              <span>{t(lang, 'ects_review_planned')}</span>
            </div>
            <p className="ects-review__total">
              <strong>{summary.totalPlannedEcts}</strong>
              <span>/ {summary.totalGraduationEcts} ECTS</span>
            </p>
            <div
              className="ects-review__progress"
              role="progressbar"
              aria-label={t(lang, 'ects_review_planned')}
              aria-valuemin="0"
              aria-valuemax={summary.totalGraduationEcts}
              aria-valuenow={Math.min(summary.totalPlannedEcts, summary.totalGraduationEcts)}
              aria-valuetext={`${summary.totalPlannedEcts} / ${summary.totalGraduationEcts} ECTS`}
            >
              <span style={{ width: `${progress}%` }} />
            </div>
            <p className="ects-review__gap">
              {hasGap
                ? <><TriangleAlert size={16} aria-hidden="true" /> {t(lang, 'ects_review_missing', { gap: summary.ectsGap })}</>
                : <><CheckCircle2 size={16} aria-hidden="true" /> {t(lang, 'ects_review_complete')}</>}
            </p>
          </section>

          <section className="ects-review__breakdown" aria-labelledby="ects-breakdown-title">
            <h4 id="ects-breakdown-title">{t(lang, 'ects_review_breakdown')}</h4>
            <dl>
              {rows.map(row => (
                <div className="ects-review__row" key={row.label}>
                  <dt>{row.label}{row.optional ? ` (${lang === 'el' ? 'προαιρετική' : 'optional'})` : ''}</dt>
                  <dd><strong>{row.value}</strong> / {row.target} ECTS</dd>
                </div>
              ))}
            </dl>
          </section>

          {hasGap && <p className="ects-review__next">{t(lang, 'ects_review_next')}</p>}

          <button
            type="button"
            className="lg-btn lg-btn--primary ects-review__done"
            onClick={onClose}
          >
            {t(lang, 'ects_review_close')}
          </button>
        </div>
      </motion.section>
    </motion.div>,
    document.body
  );
}

export default EctsReviewSheet;
