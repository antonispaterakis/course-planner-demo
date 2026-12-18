import React, { useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, MapPin, X } from 'lucide-react';
import { courseTerm, specializations } from '../data/courses';
import { useModalAccessibility } from '../lib/useModalAccessibility';
import '../styles/course-detail-sheet.css';

const COPY = {
  el: {
    close: 'Κλείσιμο λεπτομερειών μαθήματος',
    eyebrow: 'Λεπτομέρειες μαθήματος',
    summary: 'Στοιχεία και τοποθέτηση του μαθήματος στο πλάνο.',
    ects: 'ECTS',
    type: 'Τύπος',
    core: 'Υποχρεωτικό',
    elective: 'Επιλογής',
    term: 'Περίοδος',
    winter: 'Χειμερινό',
    spring: 'Εαρινό',
    semester: 'εξάμηνο',
    specializations: 'Ειδικεύσεις',
    noSpecializations: 'Δεν προσμετράται σε συγκεκριμένη ειδίκευση.',
    status: 'Κατάσταση',
    placement: 'Τρέχουσα τοποθέτηση',
    outsidePlan: 'Εκτός πλάνου',
    availablePool: 'Διαθέσιμα μαθήματα',
    placementTitle: 'Τοποθέτηση στο πλάνο',
    placementHint: 'Η προβολή δεν αλλάζει το πλάνο. Επίλεξε προορισμό μόνο όταν θέλεις να τοποθετήσεις το μάθημα.',
    current: 'Τρέχουσα',
    place: 'Τοποθέτηση',
    unavailable: 'Μη διαθέσιμο',
    noTargets: 'Δεν υπάρχουν διαθέσιμοι προορισμοί για αυτό το μάθημα.',
    statuses: {
      passed: 'Περασμένο',
      pending: 'Σε αναμονή',
      owed: 'Οφειλόμενο',
      planned: 'Στο πλάνο',
      available: 'Διαθέσιμο'
    }
  },
  en: {
    close: 'Close course details',
    eyebrow: 'Course details',
    summary: 'Course information and placement in your plan.',
    ects: 'ECTS',
    type: 'Type',
    core: 'Core',
    elective: 'Elective',
    term: 'Term',
    winter: 'Winter',
    spring: 'Spring',
    semester: 'semester',
    specializations: 'Specializations',
    noSpecializations: 'Does not count toward a specific specialization.',
    status: 'Status',
    placement: 'Current placement',
    outsidePlan: 'Outside the plan',
    availablePool: 'Available courses',
    placementTitle: 'Place in plan',
    placementHint: 'Viewing details does not change your plan. Choose a destination only when you want to place this course.',
    current: 'Current',
    place: 'Place here',
    unavailable: 'Unavailable',
    noTargets: 'There are no destinations available for this course.',
    statuses: {
      passed: 'Passed',
      pending: 'Pending',
      owed: 'Owed',
      planned: 'Planned',
      available: 'Available'
    }
  }
};

function containerLabel(container, lang, fallback) {
  if (container?.label || container?.title) return container.label || container.title;
  const id = container?.id || fallback;
  const copy = COPY[lang] || COPY.el;

  if (!id) return copy.outsidePlan;
  if (id === 'pool') return copy.availablePool;

  const semester = /^sem-(\d+)$/.exec(id);
  if (semester) {
    return lang === 'en'
      ? `Semester ${semester[1]}`
      : `Εξάμηνο ${semester[1]}`;
  }

  return id;
}

function validTarget(canDrop, course, containerId) {
  if (typeof canDrop !== 'function') return false;

  try {
    return Boolean(canDrop(course, containerId));
  } catch {
    return false;
  }
}

export function CourseDetailSheet({
  isOpen,
  course,
  currentContainerId,
  containers = [],
  canDrop,
  onPlace,
  onClose,
  lang = 'el'
}) {
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();
  const placementTitleId = useId();
  const prefersReducedMotion = useReducedMotion();
  const open = Boolean(isOpen && course);

  useModalAccessibility({
    isOpen: open,
    onClose,
    dialogRef,
    initialFocusRef: closeButtonRef
  });

  if (!open) return null;

  const copy = COPY[lang] || COPY.el;
  const code = course.code || course.id;
  const homeSemester = course.semester ?? course.defaultSemester ?? null;
  const term = courseTerm(course);
  const termLabel = term === 'ΧΕ'
    ? copy.winter
    : term === 'ΕΕ'
      ? copy.spring
      : '—';
  const placementContainer = containers.find((container) => container.id === currentContainerId);
  const currentPlacement = currentContainerId
    ? containerLabel(placementContainer, lang, currentContainerId)
    : copy.outsidePlan;
  const statusKey = copy.statuses[course.status]
    ? course.status
    : currentContainerId && currentContainerId !== 'pool'
      ? 'planned'
      : 'available';
  const courseSpecializations = (course.specs || []).map((specId) => {
    const specialization = specializations.find((item) => item.id === specId);
    return specialization || { id: specId, name: specId, short: specId, color: '#7b8cff' };
  });
  const canPlace = typeof onPlace === 'function';
  const targets = containers.map((container) => {
    const isCurrent = container.id === currentContainerId;
    const allowed = !isCurrent
      && canPlace
      && validTarget(canDrop, course, container.id);

    return {
      ...container,
      label: containerLabel(container, lang),
      isCurrent,
      allowed
    };
  });
  const hasValidTarget = targets.some((target) => target.allowed);

  const handlePlace = (target) => {
    if (!target.allowed) return;
    onPlace(target.id);
  };

  return createPortal(
    <motion.div
      className="course-detail-sheet__scrim"
      data-course-detail-sheet
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      initial={prefersReducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.18 }}
    >
      <motion.section
        className="course-detail-sheet"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        initial={prefersReducedMotion ? false : { y: '100%' }}
        animate={{ y: 0 }}
        transition={prefersReducedMotion
          ? { duration: 0 }
          : { type: 'spring', stiffness: 420, damping: 40, mass: 0.9 }}
      >
        <div className="course-detail-sheet__grabber" aria-hidden="true" />

        <header className="course-detail-sheet__header">
          <div className="course-detail-sheet__heading">
            <p className="course-detail-sheet__eyebrow">{copy.eyebrow}</p>
            <h2 id={titleId}>{course.name}</h2>
            <p id={descriptionId} className="course-detail-sheet__summary">
              <span className="course-detail-sheet__code">{code}</span>
              <span>{copy.summary}</span>
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="course-detail-sheet__close"
            onClick={onClose}
            aria-label={copy.close}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className="course-detail-sheet__body">
          <section className="course-detail-sheet__facts" aria-label={copy.eyebrow}>
            <dl className="course-detail-sheet__fact-grid">
              <div>
                <dt>{copy.ects}</dt>
                <dd>{course.ects ?? '—'}</dd>
              </div>
              <div>
                <dt>{copy.type}</dt>
                <dd>{course.type === 'core' ? copy.core : copy.elective}</dd>
              </div>
              <div>
                <dt>{copy.term}</dt>
                <dd>
                  {termLabel}
                  {homeSemester ? <small>{homeSemester}ο {copy.semester}</small> : null}
                </dd>
              </div>
              <div>
                <dt>{copy.status}</dt>
                <dd>
                  <span className={`course-detail-sheet__status is-${statusKey}`}>
                    {copy.statuses[statusKey]}
                  </span>
                </dd>
              </div>
            </dl>

            <div className="course-detail-sheet__fact-row">
              <span>{copy.placement}</span>
              <strong><MapPin size={16} aria-hidden="true" />{currentPlacement}</strong>
            </div>

            <div className="course-detail-sheet__specializations">
              <h3>{copy.specializations}</h3>
              {courseSpecializations.length > 0 ? (
                <ul>
                  {courseSpecializations.map((specialization) => (
                    <li key={specialization.id} style={{ '--spec-color': specialization.color }}>
                      <span aria-hidden="true" />
                      <abbr title={specialization.name}>{specialization.short}</abbr>
                      <strong>{specialization.name}</strong>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>{copy.noSpecializations}</p>
              )}
            </div>
          </section>

          <section className="course-detail-sheet__placement" aria-labelledby={placementTitleId}>
            <div className="course-detail-sheet__section-heading">
              <h3 id={placementTitleId}>{copy.placementTitle}</h3>
              <p>{copy.placementHint}</p>
            </div>

            {!hasValidTarget && (
              <p className="course-detail-sheet__empty" role="status">{copy.noTargets}</p>
            )}

            <ul className="course-detail-sheet__targets">
              {targets.map((target) => (
                <li key={target.id}>
                  <button
                    type="button"
                    className={[
                      'course-detail-sheet__target',
                      target.isCurrent ? 'is-current' : '',
                      !target.isCurrent && !target.allowed ? 'is-blocked' : ''
                    ].filter(Boolean).join(' ')}
                    disabled={!target.allowed}
                    aria-current={target.isCurrent ? 'true' : undefined}
                    onClick={() => handlePlace(target)}
                    data-placement-target={target.id}
                  >
                    <span className="course-detail-sheet__target-label">{target.label}</span>
                    {target.isCurrent ? (
                      <span className="course-detail-sheet__target-state">
                        <Check size={15} aria-hidden="true" />{copy.current}
                      </span>
                    ) : target.allowed ? (
                      <span className="course-detail-sheet__target-action">
                        {copy.place}<ArrowRight size={16} aria-hidden="true" />
                      </span>
                    ) : (
                      <span className="course-detail-sheet__target-state">{copy.unavailable}</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </motion.section>
    </motion.div>,
    document.body
  );
}

export default CourseDetailSheet;
