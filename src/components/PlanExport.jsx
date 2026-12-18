import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import { useModalAccessibility } from '../lib/useModalAccessibility';
import { t } from '../lib/i18n';
import '../styles/plan-print.css';

export function PlanExport({ isOpen, onClose, sections = [], poolSection = null, lang = 'el' }) {
  const dialogRef = useRef(null);
  const printBtnRef = useRef(null);

  useModalAccessibility({ isOpen, onClose, dialogRef, initialFocusRef: printBtnRef });

  if (!isOpen) return null;

  const planSections = sections.filter(s => s && Array.isArray(s.courses) && s.courses.length > 0);
  const grandTotal = planSections.reduce((sum, s) => sum + (s.totalEcts || 0), 0);

  const typeLabel = (course) =>
    course.type === 'core' ? t(lang, 'course_type_core') : t(lang, 'course_type_elective');

  const renderTable = (courses) => (
    <table className="plan-doc__table">
      <thead>
        <tr>
          <th className="plan-doc__th plan-doc__th--code">{t(lang, 'export_col_code')}</th>
          <th className="plan-doc__th">{t(lang, 'export_col_name')}</th>
          <th className="plan-doc__th plan-doc__th--num">{t(lang, 'export_col_ects')}</th>
          <th className="plan-doc__th plan-doc__th--type">{t(lang, 'export_col_type')}</th>
        </tr>
      </thead>
      <tbody>
        {courses.map(course => (
          <tr key={course.id}>
            <td className="plan-doc__td plan-doc__td--code">{course.id}</td>
            <td className="plan-doc__td">{course.name}</td>
            <td className="plan-doc__td plan-doc__td--num">{course.ects}</td>
            <td className="plan-doc__td plan-doc__td--type">{typeLabel(course)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return createPortal(
    <div
      className="plan-export__scrim"
      style={{ paddingBottom: 'calc(16px + env(safe-area-inset-bottom, 0px))', paddingTop: 'calc(16px + env(safe-area-inset-top, 0px))' }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="plan-export"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 16px)' }}
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="plan-export-title"
        tabIndex={-1}
      >
        <div className="plan-export__bar">
          <div className="plan-export__bar-text">
            <h3 id="plan-export-title" className="plan-export__title">
              {t(lang, 'export_title')}
            </h3>
            <p className="plan-export__desc">{t(lang, 'export_desc')}</p>
          </div>

          <div className="plan-export__bar-actions">
            <button
              type="button"
              ref={printBtnRef}
              className="plan-export__print"
              style={{ minHeight: '44px', minWidth: '44px' }}

              onClick={() => window.print()}
            >
              <Printer size={16} aria-hidden="true" />
              <span>{t(lang, 'export_cta')}</span>
            </button>
            <button
              type="button"
              className="plan-export__close"
              style={{ minHeight: '44px', minWidth: '44px' }}
              onClick={onClose}
              aria-label={t(lang, 'export_cancel')}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="plan-doc" id="plan-doc-root">
          <header className="plan-doc__header">
            <h1 className="plan-doc__doc-title">{t(lang, 'export_doc_title')}</h1>
            <p className="plan-doc__dept">{t(lang, 'export_doc_dept')}</p>
          </header>

          {planSections.map(section => (
            <section key={section.id} className="plan-doc__section">
              <h2 className="plan-doc__section-title">
                <span>{section.label}</span>
                <span className="plan-doc__section-total">
                  {t(lang, 'export_section_total')}: {section.totalEcts} ECTS
                </span>
              </h2>
              {renderTable(section.courses)}
            </section>
          ))}

          <p className="plan-doc__grand-total">
            {t(lang, 'export_grand_total')}: <strong>{grandTotal}</strong> / 240 ECTS
          </p>

          {poolSection && poolSection.courses?.length > 0 && (
            <section className="plan-doc__section plan-doc__section--appendix">
              <h2 className="plan-doc__section-title">
                <span>{t(lang, 'export_pool_appendix')}</span>
              </h2>
              {renderTable(poolSection.courses)}
            </section>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

export default PlanExport;
