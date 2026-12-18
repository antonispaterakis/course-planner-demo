import { useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { getCourseSyllabus } from '../data/syllabi';
import { useModalAccessibility } from '../lib/useModalAccessibility';
import { t } from '../lib/i18n';

export function CourseSyllabusModal({ isOpen, onClose, course, lang = 'en' }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const titleId = useId();
  useModalAccessibility({ isOpen, onClose, dialogRef, initialFocusRef: closeRef });

  if (!isOpen || !course) return null;
  const outline = getCourseSyllabus(course);

  return createPortal(
    <div className="modal-overlay syllabus-sheet__scrim" onClick={event => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="modal-content syllabus-modal-content" ref={dialogRef} role="dialog"
        aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
        <header className="modal-header">
          <div className="syllabus-header-info">
            <p className="syllabus-course-id">{course.id} · {course.ects} ECTS</p>
            <h2 className="modal-title" id={titleId}>{course.name}</h2>
          </div>
          <button type="button" className="close-btn" ref={closeRef} onClick={onClose}
            aria-label={t(lang, 'move_sheet_close')}>
            <X size={20} />
          </button>
        </header>
        <div className="modal-body">
          <p>{outline.description}</p>
          {outline.activities.length > 0 && (
            <ul>{outline.activities.map(activity => <li key={activity}>{activity}</li>)}</ul>
          )}
        </div>
      </section>
    </div>,
    document.body
  );
}
