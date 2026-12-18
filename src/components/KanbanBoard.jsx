import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CourseCard } from './CourseCard';
import { Layers, Plus } from 'lucide-react';
import { t } from '../lib/i18n';
import { canDeclareIn } from '../data/courses';

const septDay = (c) => {
  if (!c.septDate) return 999;
  const [d, m] = c.septDate.split('/').map(Number);
  return m * 100 + d;
};

export function SemesterColumn({ id, title, term, season = 'neutral', courses: rawCourses, isSept, onAddCourse, lang = 'el', activeCourse }) {
  const { setNodeRef, isOver } = useDroppable({ id });

  const courses = isSept ? [...rawCourses].sort((a, b) => septDay(a) - septDay(b)) : rawCourses;
  const totalEcts = courses.reduce((sum, c) => sum + c.ects, 0);

  const semNum = id.startsWith('sem-') ? parseInt(id.slice(4), 10) : null;

  let tempStatus = 'balanced';
  let isComplete = false;
  if (!isSept) {
    if (totalEcts < 20) {
      tempStatus = 'underload';
    } else if (totalEcts === 30) {
      tempStatus = 'complete';
      isComplete = true;
    } else if (totalEcts > 30) {
      tempStatus = 'overload';
    } else {
      tempStatus = 'balanced';
    }
  }

  let isDropValid = false;
  let isDropInvalid = false;
  if (activeCourse) {
    if (isSept) {
      isDropValid = activeCourse.status !== 'passed';
      isDropInvalid = !isDropValid;
    } else if (semNum) {
      isDropValid = canDeclareIn(activeCourse, semNum);
      isDropInvalid = !isDropValid;
    }
  }

  const columnClasses = [
    'semester-column',
    isOver ? 'is-over' : '',
    isSept ? 'sept-column' : '',
    season === 'fall' ? 'term-fall-column' : '',
    season === 'spring' ? 'term-spring-column' : '',
    isComplete ? 'is-complete' : '',
    isDropValid ? 'is-drop-valid' : (isDropInvalid ? 'is-drop-invalid' : ''),
    isOver ? (isDropValid ? 'is-over-valid' : (isDropInvalid ? 'is-over-invalid' : '')) : '',
  ].filter(Boolean).join(' ');
  const headingId = `${id}-heading`;

  return (
    <section
      ref={setNodeRef}
      id={id}
      data-col-id={id}
      data-season={season}
      className={columnClasses}
      aria-labelledby={headingId}
    >
      <header className="column-header ios-semester-header">
        <div className="column-header-top">
          <div id={headingId} className="column-title">
            <i className={`semester-term-dot semester-term-dot--${season}`} aria-hidden="true" />
            <span>{title}</span>
            {term && (
              <span
                className={`term-chip term-${term === 'ΧΕ' || term === 'Fall' || term === 'Winter' ? 'winter' : 'spring'}`}
                title={term === 'ΧΕ' || term === 'Fall' || term === 'Winter' ? t(lang, 'term_winter_title') : t(lang, 'term_spring_title')}
              >
                {term}
              </span>
            )}
          </div>

          <div className="column-stats">
            {isSept ? (
              <span className="sept-count-badge">
                {courses.length} {t(lang, 'courses_unit')}
              </span>
            ) : (
              <span className={`workload-temp-badge temp-${tempStatus}`}>
                <strong>{totalEcts}</strong> ECTS
              </span>
            )}
          </div>
        </div>

        {!isSept && (
          <div className={`temp-label-bar temp-${tempStatus}`}>
            <i aria-hidden="true" />
            <span className="temp-label-text">
              {tempStatus === 'underload' && t(lang, 'temp_underload')}
              {tempStatus === 'balanced' && t(lang, 'temp_balanced')}
              {tempStatus === 'complete' && t(lang, 'temp_complete')}
              {tempStatus === 'overload' && t(lang, 'temp_overload')}
            </span>
          </div>
        )}
      </header>

      <div className="column-content ios-course-list">
        <SortableContext items={courses.map(c => c.id)} strategy={verticalListSortingStrategy}>
          {courses.map(course => (
            <CourseCard key={course.id} course={course} lang={lang} />
          ))}
        </SortableContext>

        {onAddCourse && !isSept && (
          <button
            type="button"
            className="add-course-inline-btn"
            onClick={onAddCourse}
            aria-label={`${t(lang, 'add_btn')} — ${title}`}
          >
            <Plus size={18} aria-hidden="true" /> <span>{t(lang, 'add_btn')}</span>
          </button>
        )}
      </div>
    </section>
  );
}

export function ElectivePool({ id, courses, total, filter, setFilter, lang = 'el', activeCourse }) {
  const { setNodeRef, isOver } = useDroppable({ id });

  let isDropValid = false;
  let isDropInvalid = false;
  if (activeCourse) {
    isDropValid = activeCourse.type !== 'core';
    isDropInvalid = !isDropValid;
  }

  const poolClasses = [
    'semester-column',
    'pool-column',
    isOver ? 'is-over' : '',
    isDropValid ? 'is-drop-valid' : (isDropInvalid ? 'is-drop-invalid' : ''),
    isOver ? (isDropValid ? 'is-over-valid' : (isDropInvalid ? 'is-over-invalid' : '')) : '',
  ].filter(Boolean).join(' ');
  const headingId = `${id}-heading`;

  return (
    <section ref={setNodeRef} id={id} data-col-id={id} className={poolClasses} aria-labelledby={headingId}>
      <header className="column-header ios-semester-header">
        <div className="column-header-top">
          <div id={headingId} className="column-title">
            <Layers size={18} aria-hidden="true" />
            <span>{t(lang, 'available_title')}</span>
          </div>
          <div className="column-stats">
            <span className="sept-count-badge">
              {courses.length} / {total}
            </span>
          </div>
        </div>

        <div className="pool-filters segmented-control">
          <button
            type="button"
            className={`pool-filter-btn segmented-opt ${filter === 'targets' ? 'active is-active' : ''}`}
            onClick={() => setFilter('targets')}
            aria-pressed={filter === 'targets'}
          >
            {t(lang, 'filter_mine')}
          </button>
          <button
            type="button"
            className={`pool-filter-btn segmented-opt ${filter === 'all' ? 'active is-active' : ''}`}
            onClick={() => setFilter('all')}
            aria-pressed={filter === 'all'}
          >
            {t(lang, 'filter_all')}
          </button>
        </div>
      </header>

      <div className="column-content ios-course-list">
        <SortableContext items={courses.map(c => c.id)} strategy={verticalListSortingStrategy}>
          {courses.map(course => (
            <CourseCard key={course.id} course={course} lang={lang} />
          ))}
        </SortableContext>

        {courses.length === 0 && (
          <div className="pool-empty">{t(lang, 'pool_empty')}</div>
        )}
      </div>
    </section>
  );
}
