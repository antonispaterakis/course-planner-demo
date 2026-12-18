import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  FileText,
  Monitor,
  Moon,
  Printer,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sun,
  Trash2,
  X
} from 'lucide-react';
import { useModalAccessibility } from '../lib/useModalAccessibility';
import '../styles/utility-sheet.css';

const COPY = {
  el: {
    title: 'Ρυθμίσεις και δεδομένα',
    subtitle: 'Διαχειρίσου τα προσωπικά δεδομένα και τις προτιμήσεις της εφαρμογής.',
    close: 'Κλείσιμο ρυθμίσεων',
    personalData: 'Προσωπικά δεδομένα',
    transcript: 'Ενημέρωση αναλυτικής',
    transcriptHint: 'Αντικατάστησε με ασφάλεια τους βαθμούς και τα περασμένα μαθήματα.',
    preferences: 'Quiz προτιμήσεων',
    preferencesHint: 'Ενημέρωσε τα ενδιαφέροντα που επηρεάζουν τις προτάσεις.',
    appearance: 'Εμφάνιση',
    theme: 'Θέμα',
    themeLight: 'Φωτεινό',
    themeSystem: 'Σύστημα',
    themeDark: 'Σκοτεινό',
    language: 'Γλώσσα',
    greek: 'Ελληνικά',
    english: 'English',
    plan: 'Αρχείο και πλάνο',
    export: 'Εξαγωγή PDF',
    exportHint: 'Δημιούργησε ένα καθαρό αντίγραφο του πλάνου σου.',
    save: 'Αποθήκευση πλάνου',
    saveHintDirty: 'Υπάρχουν αλλαγές που δεν έχουν αποθηκευτεί.',
    saveHintClean: 'Το πλάνο είναι ήδη αποθηκευμένο.',
    reset: 'Επαναφορά πλάνου',
    resetHint: 'Ξεκίνα ξανά την οργάνωση μαθημάτων χωρίς να σβήσεις την αναλυτική.',
    danger: 'Επικίνδυνη ζώνη',
    wipe: 'Διαγραφή όλων των δεδομένων',
    wipeHint: 'Σβήνει αναλυτική, πλάνο, quiz και ρυθμίσεις από αυτή τη συσκευή.'
  },
  en: {
    title: 'Settings and data',
    subtitle: 'Manage your personal data and app preferences.',
    close: 'Close settings',
    personalData: 'Personal data',
    transcript: 'Update transcript',
    transcriptHint: 'Safely replace grades and completed-course data.',
    preferences: 'Preference quiz',
    preferencesHint: 'Update the interests that shape your recommendations.',
    appearance: 'Appearance',
    theme: 'Theme',
    themeLight: 'Light',
    themeSystem: 'System',
    themeDark: 'Dark',
    language: 'Language',
    greek: 'Ελληνικά',
    english: 'English',
    plan: 'File and plan',
    export: 'Export PDF',
    exportHint: 'Create a clean copy of your plan.',
    save: 'Save plan',
    saveHintDirty: 'You have changes that have not been saved.',
    saveHintClean: 'Your plan is already saved.',
    reset: 'Reset plan',
    resetHint: 'Start course planning again without deleting your transcript.',
    danger: 'Danger zone',
    wipe: 'Erase all data',
    wipeHint: 'Deletes the transcript, plan, quiz, and settings from this device.'
  }
};

function ActionRow({ icon: Icon, label, hint, action, onClick, disabled = false, danger = false }) {
  return (
    <button
      type="button"
      className={`utility-sheet__action${danger ? ' utility-sheet__action--danger' : ''}`}
      data-action={action}
      onClick={onClick}
      disabled={disabled}
    >
      <span className="utility-sheet__action-icon" aria-hidden="true">
        <Icon size={19} strokeWidth={1.8} />
      </span>
      <span className="utility-sheet__action-copy">
        <strong>{label}</strong>
        <span>{hint}</span>
      </span>
      <span className="utility-sheet__action-arrow" aria-hidden="true">→</span>
    </button>
  );
}

export function UtilitySheet({
  isOpen,
  onClose,
  lang = 'el',
  theme = 'system',
  setTheme,
  setLang,
  onTranscript,
  onPreferences,
  onExport,
  ectsGap = 0,
  onSave,
  isDirty = false,
  onResetPlan,
  onWipeData
}) {
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();
  const prefersReducedMotion = useReducedMotion();
  const copy = COPY[lang] || COPY.el;

  useModalAccessibility({
    isOpen,
    onClose,
    dialogRef,
    initialFocusRef: closeButtonRef
  });

  useEffect(() => {
    if (!isOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const closeThen = (callback) => {
    onClose();
    if (callback) window.requestAnimationFrame(() => callback());
  };

  const themeOptions = [
    { id: 'light', label: copy.themeLight, icon: Sun },
    { id: 'system', label: copy.themeSystem, icon: Monitor },
    { id: 'dark', label: copy.themeDark, icon: Moon }
  ];

  const languageOptions = [
    { id: 'el', label: copy.greek, shortLabel: 'EL' },
    { id: 'en', label: copy.english, shortLabel: 'EN' }
  ];

  return createPortal(
    <motion.div
      className="utility-sheet__scrim"
      data-utility-sheet
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: [0.16, 1, 0.3, 1] }}
    >
      <motion.section
        className="utility-sheet"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={prefersReducedMotion
          ? { duration: 0 }
          : { type: 'spring', stiffness: 430, damping: 40, mass: 0.85 }}
      >
        <div className="utility-sheet__grabber" aria-hidden="true" />

        <header className="utility-sheet__header">
          <div>
            <h2 id={titleId}>{copy.title}</h2>
            <p id={descriptionId}>{copy.subtitle}</p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="utility-sheet__close"
            onClick={onClose}
            aria-label={copy.close}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className="utility-sheet__body">
          <section className="utility-sheet__section" aria-labelledby={`${titleId}-personal`}>
            <h3 id={`${titleId}-personal`}>{copy.personalData}</h3>
            <div className="utility-sheet__action-list">
              <ActionRow
                icon={FileText}
                label={copy.transcript}
                hint={copy.transcriptHint}
                action="transcript"
                onClick={() => closeThen(onTranscript)}
              />
              <ActionRow
                icon={SlidersHorizontal}
                label={copy.preferences}
                hint={copy.preferencesHint}
                action="preferences"
                onClick={() => closeThen(onPreferences)}
              />
            </div>
          </section>

          <section className="utility-sheet__section" aria-labelledby={`${titleId}-appearance`}>
            <h3 id={`${titleId}-appearance`}>{copy.appearance}</h3>

            <fieldset className="utility-sheet__field">
              <legend>{copy.theme}</legend>
              <div
                className="utility-sheet__segments utility-sheet__segments--theme"
                role="radiogroup"
                aria-label={copy.theme}
              >
                {themeOptions.map((option) => {
                  const Icon = option.icon;
                  const isActive = theme === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      className={isActive ? 'is-active' : ''}
                      data-theme-option={option.id}
                      onClick={() => setTheme?.(option.id)}
                    >
                      <Icon size={17} aria-hidden="true" />
                      <span>{option.label}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="utility-sheet__field">
              <legend>{copy.language}</legend>
              <div
                className="utility-sheet__segments utility-sheet__segments--language"
                role="radiogroup"
                aria-label={copy.language}
              >
                {languageOptions.map((option) => {
                  const isActive = lang === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      className={isActive ? 'is-active' : ''}
                      data-language-option={option.id}
                      onClick={() => setLang?.(option.id)}
                    >
                      <strong aria-hidden="true">{option.shortLabel}</strong>
                      <span>{option.label}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </section>

          <section className="utility-sheet__section" aria-labelledby={`${titleId}-plan`}>
            <h3 id={`${titleId}-plan`}>{copy.plan}</h3>
            <div className="utility-sheet__action-list">
              <ActionRow
                icon={Printer}
                label={ectsGap > 0
                  ? (lang === 'el' ? 'Εξαγωγή πρόχειρου PDF' : 'Export draft PDF')
                  : copy.export}
                hint={ectsGap > 0
                  ? (lang === 'el' ? `Το πλάνο υπολείπεται ${ectsGap} ECTS.` : `The plan is ${ectsGap} ECTS short.`)
                  : copy.exportHint}
                action="export"
                onClick={() => closeThen(onExport)}
              />
              <ActionRow
                icon={Save}
                label={copy.save}
                hint={isDirty ? copy.saveHintDirty : copy.saveHintClean}
                action="save"
                onClick={() => closeThen(onSave)}
                disabled={!isDirty}
              />
              <ActionRow
                icon={RotateCcw}
                label={copy.reset}
                hint={copy.resetHint}
                action="reset-plan"
                onClick={() => closeThen(onResetPlan)}
              />
            </div>
          </section>

          <section className="utility-sheet__section utility-sheet__danger" aria-labelledby={`${titleId}-danger`}>
            <h3 id={`${titleId}-danger`}>{copy.danger}</h3>
            <ActionRow
              icon={Trash2}
              label={copy.wipe}
              hint={copy.wipeHint}
              action="wipe-data"
              onClick={() => closeThen(onWipeData)}
              danger
            />
          </section>
        </div>
      </motion.section>
    </motion.div>,
    document.body
  );
}

export default UtilitySheet;
