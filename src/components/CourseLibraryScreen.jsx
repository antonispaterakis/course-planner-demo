import { useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpen, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { allCourses, courseTerm, specializations } from '../data/courses';
import { useModalAccessibility } from '../lib/useModalAccessibility';

const COPY = {
  el: {
    title: 'Μαθήματα', subtitle: 'Βρες τι ταιριάζει στο πλάνο σου.', search: 'Αναζήτηση ονόματος ή κωδικού',
    all: 'Όλα', core: 'Υποχρεωτικά', elective: 'Επιλογής', winter: 'Χειμερινά', spring: 'Εαρινά',
    planned: 'Στο πλάνο', available: 'Διαθέσιμα', passed: 'Περασμένα', owed: 'Χρωστούμενα',
    results: 'μαθήματα', details: 'Λεπτομέρειες', place: 'Τοποθέτηση', move: 'Μετακίνηση', inPlan: 'Στο πλάνο',
    noResults: 'Δεν βρέθηκαν μαθήματα με αυτά τα φίλτρα.', filters: 'Φίλτρα', closeFilters: 'Κλείσιμο φίλτρων',
    reset: 'Καθαρισμός', term: 'Περίοδος', specs: 'Ειδίκευση', status: 'Κατάσταση'
  },
  en: {
    title: 'Courses', subtitle: 'Find what fits your degree plan.', search: 'Search by name or code',
    all: 'All', core: 'Core', elective: 'Electives', winter: 'Winter', spring: 'Spring',
    planned: 'In plan', available: 'Available', passed: 'Passed', owed: 'Owed',
    results: 'courses', details: 'Details', place: 'Place', move: 'Move', inPlan: 'In plan',
    noResults: 'No courses match these filters.', filters: 'Filters', closeFilters: 'Close filters',
    reset: 'Reset', term: 'Term', specs: 'Specialization', status: 'Status'
  }
};

function FilterSheet({ copy, open, onClose, term, setTerm, spec, setSpec, status, setStatus, activeCount, onReset }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  useModalAccessibility({ isOpen: open, onClose, dialogRef, initialFocusRef: closeRef });

  if (!open) return null;

  return (
    <div className="premium-filter-sheet__layer">
      <button type="button" className="premium-filter-sheet__scrim" onClick={onClose} aria-label={copy.closeFilters} />
      <section ref={dialogRef} id="premium-filter-dialog" className="premium-filter-sheet" role="dialog" aria-modal="true" aria-labelledby="premium-filter-title" tabIndex={-1}>
        <div className="premium-filter-sheet__grabber" aria-hidden="true" />
        <header className="premium-filter-sheet__header">
          <button type="button" className="premium-filter-sheet__reset" onClick={onReset} disabled={!activeCount}>
            <RotateCcw size={16} aria-hidden="true" /> {copy.reset}
          </button>
          <h2 id="premium-filter-title">{copy.filters}</h2>
          <button ref={closeRef} type="button" className="premium-filter-sheet__close" onClick={onClose} aria-label={copy.closeFilters}>
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="premium-filter-sheet__body">
          <section className="premium-filter-group">
            <h3>{copy.term}</h3>
            <div className="premium-filter-row" aria-label={copy.term}>
              {[["all", copy.all], ["ΧΕ", copy.winter], ["ΕΕ", copy.spring]].map(([id, label]) => (
                <button key={id} type="button" className={term === id ? 'is-active' : ''} aria-pressed={term === id} onClick={() => setTerm(id)}>{label}</button>
              ))}
            </div>
          </section>

          <section className="premium-filter-group">
            <h3>{copy.specs}</h3>
            <div className="premium-filter-row premium-filter-row--specs" aria-label={copy.specs}>
              <button type="button" className={spec === 'all' ? 'is-active' : ''} aria-pressed={spec === 'all'} onClick={() => setSpec('all')}>{copy.all}</button>
              {specializations.map(item => (
                <button key={item.id} type="button" className={spec === item.id ? 'is-active' : ''} aria-pressed={spec === item.id} onClick={() => setSpec(item.id)}>{item.short}</button>
              ))}
            </div>
          </section>

          <section className="premium-filter-group">
            <h3>{copy.status}</h3>
            <div className="premium-filter-row" aria-label={copy.status}>
              {[["all", copy.all], ["planned", copy.planned], ["available", copy.available], ["passed", copy.passed], ["owed", copy.owed]].map(([id, label]) => (
                <button key={id} type="button" className={status === id ? 'is-active' : ''} aria-pressed={status === id} onClick={() => setStatus(id)}>{label}</button>
              ))}
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}

export function CourseLibraryScreen({ lang = 'el', coursesInPlan = [], onOpenCourse, onPlaceCourse }) {
  const copy = COPY[lang] || COPY.el;
  const [query, setQuery] = useState('');
  const [type, setType] = useState('all');
  const [term, setTerm] = useState('all');
  const [spec, setSpec] = useState('all');
  const [status, setStatus] = useState('all');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const inPlanIds = useMemo(() => new Set(coursesInPlan.map(course => course.id)), [coursesInPlan]);
  const activeAdvancedCount = Number(term !== 'all') + Number(spec !== 'all') + Number(status !== 'all');

  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase(lang === 'el' ? 'el-GR' : 'en');
    return allCourses.filter(course => {
      if (type !== 'all' && course.type !== type) return false;
      if (term !== 'all' && courseTerm(course) !== term) return false;
      if (spec !== 'all' && !course.specs?.includes(spec)) return false;
      if (status === 'planned' && !inPlanIds.has(course.id)) return false;
      if (status === 'available' && inPlanIds.has(course.id)) return false;
      if ((status === 'passed' || status === 'owed') && course.status !== status) return false;
      if (!normalized) return true;
      return `${course.id} ${course.name}`.toLocaleLowerCase(lang === 'el' ? 'el-GR' : 'en').includes(normalized);
    });
  }, [inPlanIds, lang, query, spec, status, term, type]);

  const resetAdvanced = () => {
    setTerm('all');
    setSpec('all');
    setStatus('all');
  };

  return (
    <main className="premium-view premium-library" data-app-view="courses">
      <header className="premium-library__header">
        <div><h1>{copy.title}</h1><p>{copy.subtitle}</p></div>
        <span className="premium-library__count">{filtered.length} {copy.results}</span>
      </header>

      <section className="premium-library__controls" aria-label={copy.search}>
        <label className="premium-search-field">
          <Search size={18} aria-hidden="true" />
          <input aria-label={copy.search} value={query} onChange={event => setQuery(event.target.value)} placeholder={copy.search} />
        </label>
        <div className="premium-library__filter-toolbar">
          <div className="premium-filter-row premium-filter-row--scope" aria-label={lang === 'el' ? 'Τύπος μαθήματος' : 'Course type'}>
            {[["all", copy.all], ["core", copy.core], ["elective", copy.elective]].map(([id, label]) => (
              <button key={id} type="button" className={type === id ? 'is-active' : ''} aria-pressed={type === id} onClick={() => setType(id)}>{label}</button>
            ))}
          </div>
          <button type="button" className={`premium-filter-trigger ${activeAdvancedCount ? 'has-active-filters' : ''}`} onClick={() => setFiltersOpen(true)} aria-expanded={filtersOpen} aria-haspopup="dialog" aria-controls="premium-filter-dialog">
            <SlidersHorizontal size={16} aria-hidden="true" />
            <span>{copy.filters}</span>
            {activeAdvancedCount > 0 && <strong aria-label={`${activeAdvancedCount}`}>{activeAdvancedCount}</strong>}
          </button>
        </div>
      </section>

      <div className="premium-course-grid">
        {filtered.length === 0 && <p className="premium-library__empty" role="status">{copy.noResults}</p>}
        {filtered.map(course => {
          const planned = inPlanIds.has(course.id);
          return (
            <article className="premium-course" key={course.id}>
              <header><span className="premium-course__code">{course.id}</span>{planned && <span className="premium-course__planned">{copy.inPlan}</span>}</header>
              <h2>{course.name}</h2>
              <p className="premium-course__meta"><span>{course.ects} ECTS</span><span>{courseTerm(course) || '—'}</span><span>{course.type === 'core' ? copy.core : copy.elective}</span></p>
              <div className="premium-course__specs">
                {course.specs?.map(id => <span key={id}>{specializations.find(item => item.id === id)?.short || id}</span>)}
              </div>
              <footer>
                <button type="button" className="premium-course__detail" onClick={() => onOpenCourse?.(course)}><BookOpen size={16} />{copy.details}</button>
                <button type="button" className="premium-course__place" onClick={() => onPlaceCourse?.(course)}>{planned ? copy.move : copy.place}<ArrowRight size={16} /></button>
              </footer>
            </article>
          );
        })}
      </div>

      <FilterSheet copy={copy} open={filtersOpen} onClose={() => setFiltersOpen(false)} term={term} setTerm={setTerm} spec={spec} setSpec={setSpec} status={status} setStatus={setStatus} activeCount={activeAdvancedCount} onReset={resetAdvanced} />
    </main>
  );
}

export default CourseLibraryScreen;
