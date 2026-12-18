import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { specializations, courseTerm } from '../data/courses';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Clock3,
  MoveRight,
  RefreshCw,
} from 'lucide-react';
import { t } from '../lib/i18n';

function BaseCourseCard({ course, isOverlay, attributes, listeners, setNodeRef, style, isDragging, isDraggable, lang = 'el' }) {
  const getSpecColor = (specId) => {
    const spec = specializations.find(s => s.id === specId);
    return spec ? spec.color : '#cbd5e1';
  };

  const getSpecName = (specId) => {
    const spec = specializations.find(s => s.id === specId);
    return spec ? spec.name : '';
  };

  const handleSwap = (e) => {
    e.stopPropagation();
    window.dispatchEvent(new CustomEvent('request-swap', { detail: { course } }));
  };

  const handleOpenSyllabus = (e) => {
    e.stopPropagation();
    window.dispatchEvent(new CustomEvent('request-syllabus', { detail: { course } }));
  };

  const handleRequestMove = (e) => {
    e.stopPropagation();
    window.dispatchEvent(new CustomEvent('request-move', { detail: { course } }));
  };

  const specs = course.specs || [];
  const term = courseTerm(course);
  const statusLabel = course.sept
    ? t(lang, 'badge_sept')
    : course.status === 'passed'
      ? t(lang, 'badge_passed').replace(/^✓\s*/, '')
      : course.status === 'pending'
        ? t(lang, 'badge_pending')
        : course.status === 'owed'
          ? t(lang, 'badge_owed')
          : '';

  const StatusIcon = course.sept
    ? CalendarDays
    : course.status === 'passed'
      ? CheckCircle2
      : course.status === 'pending'
        ? Clock3
        : course.status === 'owed'
          ? CircleAlert
          : null;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...(isDraggable ? attributes : {})}
      {...(isDraggable ? listeners : {})}
      className={`course-card ios-course-row ${course.type === 'core' ? 'core-course' : ''} ${course.status || ''} ${isDragging ? 'is-dragging' : ''} ${isOverlay ? 'is-overlay' : ''}`}
      data-course-id={course.id}
      data-course-status={course.status || 'planned'}
    >
      <div className="course-row__main">
        {StatusIcon && (
          <span className="course-row__status-icon" aria-hidden="true">
            <StatusIcon size={19} strokeWidth={2} />
          </span>
        )}

        <div className="course-row__copy">
          <div className="course-title">{course.name}</div>
          <div className="course-row__meta">
            <span className="course-row__code">{course.id}</span>
            {term && (
              <span
                className={`term-chip term-${term === 'ΧΕ' ? 'winter' : 'spring'}`}
                title={term === 'ΧΕ' ? t(lang, 'term_winter_title') : t(lang, 'term_spring_title')}
              >
                <i aria-hidden="true" />
                {term === 'ΧΕ' ? t(lang, 'winter_term') : t(lang, 'spring_term')}
              </span>
            )}
            {statusLabel && <span className="course-status-badge">{statusLabel}</span>}
          </div>
        </div>

        <span className="course-ects" aria-label={`${course.ects} ECTS`}>
          <strong>{course.ects}</strong>
          <small>ECTS</small>
        </span>
      </div>

      <div className="course-row__support">
        <div
          className="course-specs course-row__specializations"
          aria-label={specs.length > 0
            ? (lang === 'el' ? 'Ειδικεύσεις μαθήματος' : 'Course specializations')
            : undefined}
        >
          {specs.map(specId => (
            <span
              key={specId}
              className="spec-dot"
              style={{ '--spec-color': getSpecColor(specId) }}
              title={getSpecName(specId)}
            />
          ))}
        </div>

        {!isOverlay && (
          <div className="course-footer course-row__actions">
            <button
              type="button"
              onClick={handleOpenSyllabus}
              onPointerDown={e => e.stopPropagation()}
              onKeyDown={e => e.stopPropagation()}
              className="syllabus-btn"
              title={t(lang, 'view_syllabus_btn')}
              aria-label={`${t(lang, 'view_syllabus_btn')} — ${course.name}`}
            >
              <BookOpen size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleRequestMove}

              onPointerDown={e => e.stopPropagation()}
              onKeyDown={e => e.stopPropagation()}
              className="move-btn"
              title={t(lang, 'move_cta')}
              aria-label={`${t(lang, 'move_cta')} ${course.name}`}
            >
              <MoveRight size={18} aria-hidden="true" />
            </button>
          {course.type === 'elective' && course.status !== 'passed' && (
            <button
              type="button"
              onClick={handleSwap}
              onPointerDown={e => e.stopPropagation()}
              onKeyDown={e => e.stopPropagation()}
              className="swap-btn"
              title={t(lang, 'change_course_title')}
              aria-label={`${t(lang, 'change_course_title')} — ${course.name}`}
            >
              <RefreshCw size={18} aria-hidden="true" />
            </button>
          )}
          </div>
        )}
      </div>
    </div>
  );
}

function SortableCourseCard({ course, isOverlay, lang = 'el' }) {
  const isDraggable = !isOverlay && course.status !== 'passed';
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: course.id,
    disabled: !isDraggable || !!isOverlay,
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  return (
    <BaseCourseCard
      course={course}
      isOverlay={isOverlay}
      attributes={attributes}
      listeners={listeners}
      setNodeRef={setNodeRef}
      style={style}
      isDragging={isDragging}
      isDraggable={isDraggable}
      lang={lang}
    />
  );
}

export function CourseCard({ course, isOverlay, lang = 'el' }) {
  if (isOverlay) {
    return (
      <BaseCourseCard
        course={course}
        isOverlay={true}
        attributes={{}}
        listeners={{}}
        setNodeRef={null}
        style={{}}
        isDragging={false}
        isDraggable={false}
        lang={lang}
      />
    );
  }
  return <SortableCourseCard course={course} isOverlay={isOverlay} lang={lang} />;
}
