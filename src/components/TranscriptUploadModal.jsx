import React, { useEffect, useState, useRef } from 'react';
import { X, FileText, CheckCircle2, AlertCircle } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { t } from '../lib/i18n';
import { useModalAccessibility } from '../lib/useModalAccessibility';
import { parseTranscriptFile, toProfileRows } from '../lib/transcriptParser';
import '../styles/ios-onboarding.css';

export function TranscriptUploadModal({
  isOpen,
  onClose,
  onTranscript,
  onUploadComplete = () => {},
  currentLang = 'el'
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [parseStatus, setParseStatus] = useState(null);
  const [pendingImport, setPendingImport] = useState(null);
  const prefersReducedMotion = useReducedMotion();

  const fileInputRef = useRef(null);
  const dialogRef = useRef(null);
  const dropzoneRef = useRef(null);
  const confirmButtonRef = useRef(null);

  const closeModal = () => onClose();

  useModalAccessibility({ isOpen, onClose: closeModal, dialogRef, initialFocusRef: dropzoneRef });

  useEffect(() => {
    if (!isOpen) return;
    setParseStatus(null);
    setPendingImport(null);
  }, [isOpen]);

  useEffect(() => {
    if (pendingImport) confirmButtonRef.current?.focus();
  }, [pendingImport]);

  if (!isOpen) return null;

  const handleTranscriptFile = async (file) => {
    if (!file) return;
    setParseStatus(null);
    setPendingImport(null);
    setIsLoading(true);

    const result = await parseTranscriptFile(file);
    setIsLoading(false);

    if (result.error) {
      const messages = {
        unreadable: currentLang === 'el'
          ? 'Δεν ήταν δυνατή η ανάγνωση. Δοκίμασε το συνθετικό δείγμα CSV ή XLSX.'
          : 'Could not read the file. Try the synthetic CSV or XLSX.',
        no_header: currentLang === 'el'
          ? 'Απαιτούνται οι στήλες course_id, grade και status.'
          : 'The sheet needs course_id, grade, and status columns.',
        no_courses: currentLang === 'el'
          ? 'Δεν βρέθηκαν έγκυρα μαθήματα του δοκιμαστικού καταλόγου.'
          : 'No valid courses from the fictional catalog were found.'
      };
      setParseStatus({ type: 'error', message: messages[result.error] || messages.no_courses });
      return;
    }

    const skipped = result.unmatched.length
      ? (currentLang === 'el'
          ? ` (${result.unmatched.length} εκτός προγράμματος σπουδών)`
          : ` (${result.unmatched.length} outside the curriculum)`)
      : '';

    const pending = result.pendingCount
      ? (currentLang === 'el'
          ? `, εκ των οποίων ${result.pendingCount} δηλωμένα χωρίς βαθμό`
          : `, of which ${result.pendingCount} declared but not yet graded`)
      : '';

    setParseStatus({
      type: 'success',
      message: currentLang === 'el'
        ? `Βρέθηκαν ${result.matched.length} μαθήματα: ${result.passedCount} περασμένα (${result.passedEcts} ECTS), ${result.owedCount} χρωστούμενα${pending}${skipped}.`
        : `Found ${result.matched.length} courses: ${result.passedCount} passed (${result.passedEcts} ECTS), ${result.owedCount} owed${pending}${skipped}.`
    });
    setPendingImport({ rows: toProfileRows(result), result });
  };

  const handleConfirmImport = () => {
    if (!pendingImport) return;
    onTranscript?.(pendingImport.rows, pendingImport.result);
    onClose();
    onUploadComplete(pendingImport.result);
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleTranscriptFile(e.dataTransfer.files[0]);
    }
  };

  return (
      <motion.div
        className="modal-overlay ios-modal-scrim"
        onClick={(event) => {
          if (event.target === event.currentTarget) closeModal();
        }}
        initial={prefersReducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
      >
        <motion.div
          className="modal-content ios-modal-sheet transcript-upload-modal"
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="transcript-upload-modal-title"
          aria-describedby="transcript-upload-modal-subtitle"
          tabIndex={-1}
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.94, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 32 }}
        >
          <div className="ios-modal-grabber" aria-hidden="true" />

          <header className="ios-modal-header transcript-modal-header">
            <button
              type="button"
              className="ios-modal-close modal-close-btn"
              onClick={closeModal}
              aria-label={currentLang === 'el' ? 'Κλείσιμο' : 'Close'}
            >
              <X size={18} aria-hidden="true" />
            </button>

            <div className="ios-modal-heading">
              <div className="ios-modal-heading__icon" aria-hidden="true">
                <FileText size={22} />
              </div>

              <div className="ios-modal-heading__copy">
                <h2 id="transcript-upload-modal-title">
                  {t(currentLang, 'transcript_upload_title')}
                </h2>
                <p id="transcript-upload-modal-subtitle">
                  {t(currentLang, 'transcript_upload_subtitle')}
                </p>
              </div>
            </div>

          </header>

          <div className="ios-modal-body">
              <div className="ios-onboarding-stack">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv, .xlsx, text/csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  onChange={(e) => handleTranscriptFile(e.target.files?.[0])}
                  className="ios-file-input"
                />

                <button
                  type="button"
                  ref={dropzoneRef}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isLoading}
                  aria-busy={isLoading}
                  className="ios-upload-well"
                  data-drag-active={dragActive || undefined}
                  data-loading={isLoading || undefined}
                >
                  <div className="ios-upload-well__icon" aria-hidden="true">
                    <FileText size={24} />
                  </div>

                  <div className="ios-upload-well__copy">
                    <h3>
                      {isLoading ? t(currentLang, 'dropzone_parsing') : t(currentLang, 'dropzone_title')}
                    </h3>
                    <p>
                      {t(currentLang, 'dropzone_subtitle')}
                    </p>
                  </div>
                </button>

                {parseStatus && (
                  <div
                    className={`ios-import-status ios-import-status--${parseStatus.type}`}
                    role={parseStatus.type === 'error' ? 'alert' : 'status'}
                  >
                    {parseStatus.type === 'success'
                      ? <CheckCircle2 size={19} aria-hidden="true" />
                      : <AlertCircle size={19} aria-hidden="true" />}
                    <span>{parseStatus.message}</span>
                  </div>
                )}

                {pendingImport && (
                  <button
                    ref={confirmButtonRef}
                    type="button"
                    className="ios-primary-action"
                    onClick={handleConfirmImport}
                  >
                    {currentLang === 'el' ? 'Επιβεβαίωση εισαγωγής' : 'Confirm imported result'}
                  </button>
                )}
              </div>
          </div>
        </motion.div>
      </motion.div>
  );
}
