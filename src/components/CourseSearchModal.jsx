import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Plus, Trash2 } from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { allCourses, specializations } from '../data/courses';
import { t } from '../lib/i18n';
import { useModalAccessibility } from '../lib/useModalAccessibility';
import '../styles/ios-auxiliary.css';

export function CourseSearchModal({ isOpen, onClose, items, setItems, setToast, lang = 'el' }) {
  const [search, setSearch] = useState('');
  const [filterSpec, setFilterSpec] = useState('all');
  const dialogRef = useRef(null);
  const searchInputRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  useModalAccessibility({ isOpen, onClose, dialogRef, initialFocusRef: searchInputRef });

  useEffect(() => {
    if (isOpen) {
      setSearch('');
      setFilterSpec('all');
    }
  }, [isOpen]);

  const electiveCourses = allCourses.filter(c => c.type === 'elective');

  const coursesInPlan = Object.entries(items)
    .filter(([key]) => key !== 'pool')
    .flatMap(([_, list]) => list);

  const filteredCourses = electiveCourses.filter(c => {
    const matchesFilter = filterSpec === 'all' || (c.specs && c.specs.includes(filterSpec));
    const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase()) ||
                          c.id.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const getSpecColor = (specId) => {
    const spec = specializations.find(s => s.id === specId);
    return spec ? spec.color : '#cbd5e1';
  };

  const getSpecName = (specId) => {
    const spec = specializations.find(s => s.id === specId);
    return spec ? spec.name : '';
  };

  const handleToggleCourse = (course) => {
    const isInPlan = coursesInPlan.some(c => c.id === course.id);

    if (isInPlan) {
      setItems(prev => {
        const newItems = { ...prev };
        for (let key in newItems) {
          if (key !== 'pool') {
            newItems[key] = newItems[key].filter(c => c.id !== course.id);
          }
        }
        newItems.pool = [...(newItems.pool || []).filter(c => c.id !== course.id), course];
        return newItems;
      });
      setToast({
        message: t(lang, 'returned_to_pool', { name: course.name }),
        type: 'info',
        duration: 2600
      });
    } else {
      const semKey = `sem-${course.defaultSemester || 8}`;
      setItems(prev => {
        const newItems = { ...prev };
        if (!newItems[semKey]) newItems[semKey] = [];
        newItems.pool = (newItems.pool || []).filter(c => c.id !== course.id);
        newItems[semKey] = [...newItems[semKey], course];
        return newItems;
      });
      setToast({
        message: t(lang, 'added_to_semester', { sem: course.defaultSemester || 8 }),
        title: course.name,
        type: 'success',
        duration: 2600
      });
    }
  };

  const handleKeyDownInput = (e) => {
    if (e.key === 'Enter' && filteredCourses.length > 0) {
      e.preventDefault();
      handleToggleCourse(filteredCourses[0]);
    }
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
            className="modal-content command-palette-modal ios-auxiliary-sheet"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={t(lang, 'search_placeholder')}
            tabIndex={-1}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 32 }}
          >
            <div className="modal-header">
              <div className="ios-auxiliary-search-field">
                <Search size={20} className="modal-header__icon" aria-hidden="true" />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder={t(lang, 'search_placeholder')}
                  aria-label={t(lang, 'search_placeholder')}
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  onKeyDown={handleKeyDownInput}
                />
                {search && (
                  <button
                    className="icon-btn search-clear-btn"
                    onClick={() => setSearch('')}
                    type="button"
                    aria-label={lang === 'el' ? 'Καθαρισμός αναζήτησης' : 'Clear search'}
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
              <button type="button" className="icon-btn modal-close-btn" onClick={onClose} aria-label={lang === 'el' ? 'Κλείσιμο αναζήτησης' : 'Close search'}>
                <X size={20} />
              </button>
            </div>

            <div className="modal-filters">
              <button
                className={`filter-btn ${filterSpec === 'all' ? 'active' : ''}`}
                type="button"
                aria-pressed={filterSpec === 'all'}
                onClick={() => setFilterSpec('all')}
              >
                {t(lang, 'filter_all')}
              </button>
              {specializations.map(s => (
                <button
                  key={s.id}
                  className={`filter-btn ${filterSpec === s.id ? 'active' : ''}`}
                  type="button"
                  aria-pressed={filterSpec === s.id}
                  onClick={() => setFilterSpec(s.id)}
                  style={{ '--filter-color': s.color }}
                >
                  <span className="filter-spec-dot" style={{ '--spec-color': s.color }}></span>
                  {s.id} {s.short || s.name}
                </button>
              ))}
            </div>

            <div className="modal-body">
              {filteredCourses.length === 0 ? (
                <div className="no-results" role="status">{t(lang, 'no_results_found')}</div>
              ) : (
                <div className="course-list">
                  {filteredCourses.map(course => {
                    const inPlan = coursesInPlan.some(c => c.id === course.id);
                    return (
                      <button
                        type="button"
                        key={course.id}
                        className={`list-item ${inPlan ? 'in-plan' : ''}`}
                        onClick={() => handleToggleCourse(course)}
                        aria-label={`${inPlan ? t(lang, 'returned_to_pool', { name: course.name }) : t(lang, 'added_to_semester', { sem: course.defaultSemester || 8 })}: ${course.name}`}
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
                        <div className="list-item-action" aria-hidden="true">
                          {inPlan ? <Trash2 size={18} /> : <Plus size={18} />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
