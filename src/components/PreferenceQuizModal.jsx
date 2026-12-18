import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  DndContext,
  useDroppable,
  useDraggable,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  KeyboardSensor,
  useSensor,
  useSensors
} from '@dnd-kit/core';
import { useReducedMotion } from 'framer-motion';
import {
  X, ThumbsUp, ThumbsDown, Sparkles, RotateCcw, SlidersHorizontal, Grid,
  Target, ChevronLeft, TriangleAlert, Info, Check
} from 'lucide-react';
import { CATEGORY_TAGS, rankSpecializations } from '../lib/preferenceSolver';
import { t } from '../lib/i18n';
import { useModalAccessibility } from '../lib/useModalAccessibility';
import '../styles/quiz-results.css';
import '../styles/ios-quiz.css';

const MAX_WHY_CHIPS = 4;

function DroppableZone({ id, title, icon: Icon, children, emptyText }) {
  const { isOver, setNodeRef } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={`pref-zone pref-zone--${id} ${isOver ? 'is-over' : ''}`}
      role="group"
      aria-labelledby={`quiz-zone-${id}`}
    >
      <div className="pref-zone__header">
        <Icon size={18} className="pref-zone__icon" aria-hidden="true" />
        <span id={`quiz-zone-${id}`} className="pref-zone__title">{title}</span>
        <span className="ios-quiz-zone-count">{React.Children.count(children)}</span>
      </div>
      <div className="pref-zone__content">
        {React.Children.count(children) === 0 ? (
          <div className="pref-zone__placeholder">{emptyText}</div>
        ) : (
          children
        )}
      </div>
    </div>
  );
}

function DraggableTag({ tag, lang, zone, onClickTag }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: tag.id
  });

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`
  } : undefined;

  const label = t(lang, `cat_${tag.id}`) || (lang === 'el' ? tag.nameEl : tag.nameEn);
  const nextZone = zone === 'liked' ? 'disliked' : zone === 'disliked' ? 'unassigned' : 'liked';
  const actionLabel = lang === 'el' ? 'Μετακίνηση σε' : 'Move to';

  return (
    <button
      type="button"
      ref={setNodeRef}
      style={style}
      className={`pref-tag ${isDragging ? 'is-dragging' : ''}`}
      data-quiz-tag={tag.id}
      onClick={(event) => onClickTag?.(tag.id, event.detail === 0)}
      {...listeners}
      {...attributes}
      aria-label={`${label}. ${t(lang, `${zone}_container`)}. ${actionLabel} ${t(lang, `${nextZone}_container`)}`}
      aria-describedby="ios-quiz-keyboard-hint"
      onKeyDown={(event) => {

        if (event.key === 'Enter' && !isDragging) {
          event.preventDefault();
          onClickTag?.(tag.id, true);
        } else {
          listeners?.onKeyDown?.(event);
        }
      }}
    >
      <span className="pref-tag__text">{label}</span>
    </button>
  );
}

function TagOverlay({ tag, lang }) {
  if (!tag) return null;
  const label = t(lang, `cat_${tag.id}`) || (lang === 'el' ? tag.nameEl : tag.nameEn);
  return (
    <div
      className="pref-tag ios-quiz-drag-preview"
      aria-hidden="true"
    >
      <span className="pref-tag__text">{label}</span>
    </div>
  );
}

function QuizResults({ result, lang, picked, onTogglePick }) {
  const catLabel = (id) => t(lang, `cat_${id}`) || id;
  const shortsOf = (ids) =>
    ids.map(id => result.ranking.find(r => r.id === id)?.short || id).join(' · ');

  if (!result.hasSignal) {
    return (
      <div className="qr-empty">
        <SlidersHorizontal size={28} className="qr-empty__icon" />
        <h4 className="qr-empty__title">{t(lang, 'pref_need_more_title')}</h4>
        <p className="qr-empty__desc">
          {t(lang, 'pref_need_more_desc', { min: result.minRequired, count: result.sortedCount })}
        </p>
      </div>
    );
  }

  const renderChips = (list, kind) => {
    const shown = list.slice(0, MAX_WHY_CHIPS);
    const rest = list.length - shown.length;
    return (
      <>
        {shown.map(c => (
          <span key={c.id} className={`qr-chip qr-chip--${kind}`}>
            {catLabel(c.id)}
            <span className="qr-chip__hits">×{c.hits}</span>
          </span>
        ))}
        {rest > 0 && <span className={`qr-chip qr-chip--${kind}`}>+{rest}</span>}
      </>
    );
  };

  return (
    <div className="qr-panel">
      <p className="qr-lead">{t(lang, 'pref_results_lead')}</p>

      {result.recommendedIds.length > 0 ? (
        <div className="qr-headline">
          <span className="qr-headline__label">{t(lang, 'pref_results_title')}:</span>
          {result.recommendedIds.map(id => {
            const spec = result.ranking.find(r => r.id === id);
            return (
              <span key={id} className="qr-headline__spec">
                {spec.short}
                <span className="qr-headline__pct">{spec.matchPct}%</span>
              </span>
            );
          })}
        </div>
      ) : (
        <div className="qr-note">
          <TriangleAlert size={14} className="qr-note__icon" />
          <span>{t(lang, 'pref_no_recommendation')}</span>
        </div>
      )}

      {result.basis === 'least_bad' && (
        <div className="qr-note">
          <TriangleAlert size={14} className="qr-note__icon" />
          <span>{t(lang, 'pref_least_bad_note')}</span>
        </div>
      )}

      {result.uncertainty === 'tie' && (
        <div className="qr-note">
          <TriangleAlert size={14} className="qr-note__icon" />
          <span>{t(lang, 'pref_tie_note', { specs: shortsOf(result.tiedIds) })}</span>
        </div>
      )}

      {result.uncertainty === 'close' && (
        <div className="qr-note">
          <TriangleAlert size={14} className="qr-note__icon" />
          <span>
            {t(lang, 'pref_close_note', {
              gap: result.gapCut ?? result.gapTop,
              specs: shortsOf(result.tiedIds)
            })}
          </span>
        </div>
      )}

      {result.confidence === 'low' && (
        <div className="qr-note qr-note--info">
          <Info size={14} className="qr-note__icon" />
          <span>{t(lang, 'pref_low_confidence')}</span>
        </div>
      )}

      <p className="qr-lead">{t(lang, 'pref_pick_hint')}</p>

      <ol className="qr-list">
        {result.ranking.map((spec, index) => {
          const isPicked = picked.includes(spec.id);
          return (
            <li
              key={spec.id}
              className={`qr-row ${spec.recommended ? 'is-recommended' : ''} ${!isPicked ? 'is-dimmed' : ''}`}
            >
              <label className="qr-row__pick">
                <input
                  type="checkbox"
                  className="qr-row__check"
                  checked={isPicked}
                  onChange={() => onTogglePick(spec.id)}
                />
                <span className="qr-row__rank" aria-hidden="true">{index + 1}</span>
                <span className="ios-quiz-result-copy">
                  <span className="qr-row__short">{spec.short}</span>
                  <span className="qr-row__name">{t(lang, `spec_${spec.id}`)}</span>
                  {spec.recommended && (
                    <span className="qr-row__badge">{t(lang, 'pref_recommended_badge')}</span>
                  )}
                </span>
                <span className="qr-row__pct">{spec.matchPct}%</span>
              </label>

              <div
                className="qr-bar"
                role="img"
                aria-label={`${spec.matchPct}% ${t(lang, 'pref_match_label')} (${t(lang, 'pref_neutral_hint')})`}
              >
                <span
                  className={`qr-bar__fill ${spec.matchPct < 50 ? 'is-negative' : ''}`}
                  style={{ width: `${spec.matchPct}%` }}
                />
                <span className="qr-bar__neutral" />
              </div>

              {spec.pros.length > 0 && (
                <div className="qr-why">
                  <span className="qr-why__label">{t(lang, 'pref_pros_label')}</span>
                  {renderChips(spec.pros, 'pro')}
                </div>
              )}

              {spec.cons.length > 0 && (
                <div className="qr-why">
                  <span className="qr-why__label">{t(lang, 'pref_cons_label')}</span>
                  {renderChips(spec.cons, 'con')}
                </div>
              )}

              {spec.pros.length === 0 && spec.cons.length === 0 && (
                <p className="qr-meta">{t(lang, 'pref_no_signal_spec')}</p>
              )}

              <p className="qr-meta">
                {t(lang, 'pref_spec_stats', {
                  liked: spec.likedHits,
                  disliked: spec.dislikedHits,
                  slots: spec.slots,
                  courses: spec.electiveCount
                })}
              </p>

              {spec.recommended && spec.fitCourses.length > 0 && (
                <p className="qr-meta qr-meta--courses">
                  {t(lang, 'pref_example_courses', {
                    courses: spec.fitCourses.map(c => c.name).join(' · ')
                  })}
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function PreferenceQuizModal({
  isOpen,
  onClose,
  onApplyPreferences,
  onApplySpecs = () => {},
  initialLiked = [],
  initialDisliked = [],
  lang = 'el'
}) {
  const [containers, setContainers] = useState({
    unassigned: [],
    liked: [],
    disliked: []
  });
  const [activeTagId, setActiveTagId] = useState(null);

  const [step, setStep] = useState('sort');

  const [pickedSpecIds, setPickedSpecIds] = useState([]);
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const bodyRef = useRef(null);
  const headingRef = useRef(null);
  const previousStepRef = useRef(step);
  const pendingTagFocusRef = useRef(null);
  const reduceMotion = useReducedMotion();

  useModalAccessibility({ isOpen, onClose, dialogRef, initialFocusRef: closeButtonRef });

  useEffect(() => {
    if (isOpen && previousStepRef.current !== step) {
      bodyRef.current?.scrollTo({ top: 0, behavior: 'instant' });
      headingRef.current?.focus({ preventScroll: true });
    }
    previousStepRef.current = step;
  }, [isOpen, step]);

  useEffect(() => {
    const pending = pendingTagFocusRef.current;
    if (!pending) return;
    const tag = [...(dialogRef.current?.querySelectorAll('[data-quiz-tag]') || [])]
      .find(element => element.dataset.quizTag === pending.tagId);
    tag?.focus({ preventScroll: true });

    if (pending.keyboard) tag?.scrollIntoView({ block: 'nearest' });
    pendingTagFocusRef.current = null;
  }, [containers]);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
    useSensor(KeyboardSensor)
  );

  useEffect(() => {
    if (isOpen) {
      const liked = [...initialLiked];
      const disliked = [...initialDisliked];
      const unassigned = CATEGORY_TAGS.map(t => t.id).filter(id => !liked.includes(id) && !disliked.includes(id));
      setContainers({ unassigned, liked, disliked });

      setStep('sort');
      setPickedSpecIds([]);
    }
  }, [isOpen, initialLiked, initialDisliked]);

  const rankResult = useMemo(
    () => rankSpecializations(containers.liked, containers.disliked),
    [containers.liked, containers.disliked]
  );

  const sortedCount = containers.liked.length + containers.disliked.length;

  const handleTagClick = (tagId, keyboard = false) => {
    if (keyboard || document.activeElement?.dataset.quizTag === tagId) {
      pendingTagFocusRef.current = { tagId, keyboard };
    }
    setContainers(prev => {
      let source = 'unassigned';
      if (prev.liked.includes(tagId)) source = 'liked';
      if (prev.disliked.includes(tagId)) source = 'disliked';

      let target = 'liked';
      if (source === 'liked') target = 'disliked';
      if (source === 'disliked') target = 'unassigned';

      return {
        unassigned: prev.unassigned.filter(id => id !== tagId).concat(target === 'unassigned' ? [tagId] : []),
        liked: prev.liked.filter(id => id !== tagId).concat(target === 'liked' ? [tagId] : []),
        disliked: prev.disliked.filter(id => id !== tagId).concat(target === 'disliked' ? [tagId] : [])
      };
    });
  };

  const handleDragStart = (event) => {
    setActiveTagId(event.active.id);
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    setActiveTagId(null);
    if (!over) return;

    const tagId = active.id;
    const targetZone = over.id;

    if (!['unassigned', 'liked', 'disliked'].includes(targetZone)) return;

    setContainers(prev => {
      const next = {
        unassigned: prev.unassigned.filter(id => id !== tagId),
        liked: prev.liked.filter(id => id !== tagId),
        disliked: prev.disliked.filter(id => id !== tagId)
      };
      next[targetZone].push(tagId);
      return next;
    });
  };

  const handleReset = () => {
    setContainers({
      unassigned: CATEGORY_TAGS.map(t => t.id),
      liked: [],
      disliked: []
    });
    setPickedSpecIds([]);
  };

  const handleOptimize = () => {
    onApplyPreferences({
      liked: containers.liked,
      disliked: containers.disliked
    });
    onClose();
  };

  const handleShowResults = () => {

    setPickedSpecIds(rankResult.recommendedIds);
    setStep('results');
  };

  const handleTogglePick = (specId) => {
    setPickedSpecIds(prev =>
      prev.includes(specId) ? prev.filter(id => id !== specId) : [...prev, specId]
    );
  };

  const handleApplySpecs = () => {
    if (pickedSpecIds.length === 0) return;
    onApplySpecs(pickedSpecIds, {
      liked: containers.liked,
      disliked: containers.disliked
    });
    onClose();
  };

  const activeTag = CATEGORY_TAGS.find(t => t.id === activeTagId);

  return isOpen ? (
        <div
          className="modal-overlay ios-quiz-scrim"
          onClick={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <div
            className="modal-content pref-quiz-modal ios-quiz-sheet"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="preference-quiz-title"
            tabIndex={-1}
          >
            <div className="modal-header ios-quiz-header">
              <div className="modal-header__title-row">
                {step === 'results' ? (
                  <Target size={20} className="modal-header__icon modal-header__icon--quiz" />
                ) : (
                  <SlidersHorizontal size={20} className="modal-header__icon modal-header__icon--quiz" />
                )}
                <div className="ios-quiz-heading-copy">
                  <p className="ios-quiz-step">
                    {lang === 'el' ? 'Βήμα' : 'Step'} {step === 'sort' ? '1' : '2'} / 2
                  </p>
                  <h3 id="preference-quiz-title" ref={headingRef} tabIndex={-1} className="modal-header__title">
                    {t(lang, step === 'results' ? 'pref_results_title' : 'pref_quiz_title')}
                  </h3>
                </div>
              </div>
              <button ref={closeButtonRef} type="button" className="ios-quiz-close" onClick={onClose} aria-label={lang === 'el' ? 'Κλείσιμο quiz' : 'Close quiz'}>
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <div className="modal-body ios-quiz-body" ref={bodyRef}>
              {step === 'results' ? (
                <QuizResults
                  result={rankResult}
                  lang={lang}
                  picked={pickedSpecIds}
                  onTogglePick={handleTogglePick}
                />
              ) : (
                <>
                <div className="ios-quiz-intro">
                  <p className="modal-body__description">
                    {t(lang, 'pref_quiz_subtitle')}
                  </p>
                  <p className="ios-quiz-tap-hint">
                    {lang === 'el'
                      ? 'Με κάθε πάτημα: Χωρίς επιλογή → Μ’ αρέσει → Δε μ’ αρέσει → Χωρίς επιλογή.'
                      : 'Each tap cycles: Unassigned → Liked → Disliked → Unassigned.'}
                  </p>
                  <p id="ios-quiz-keyboard-hint" className="ios-quiz-sr-only">
                    {lang === 'el'
                      ? 'Enter για αλλαγή επιλογής. Space για μεταφορά, βέλη για μετακίνηση και Space για τοποθέτηση.'
                      : 'Enter changes your choice. Space picks up a category, arrow keys move it, and Space drops it.'}
                  </p>
                  <span className="qr-counter" role="status" aria-live="polite" aria-atomic="true">
                    {t(lang, 'pref_sorted_counter', { count: sortedCount, total: CATEGORY_TAGS.length })}
                  </span>
                </div>

                <DndContext
                  sensors={sensors}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                  onDragCancel={() => setActiveTagId(null)}
                >
                  <DroppableZone
                    id="unassigned"
                    title={t(lang, 'unassigned_container')}
                    icon={Grid}
                    emptyText={lang === 'el' ? 'Όλες οι κατηγορίες έχουν τοποθετηθεί' : 'All categories placed'}
                  >
                    {containers.unassigned.map(id => {
                      const tagObj = CATEGORY_TAGS.find(t => t.id === id);
                      return tagObj ? <DraggableTag key={id} tag={tagObj} lang={lang} zone="unassigned" onClickTag={handleTagClick} /> : null;
                    })}
                  </DroppableZone>

                  <div className="pref-zones-grid">
                    <DroppableZone
                      id="liked"
                      title={t(lang, 'liked_container')}
                      icon={ThumbsUp}
                      emptyText={lang === 'el' ? 'Σύρετε εδώ κατηγορίες που σας αρέσουν' : 'Drag liked categories here'}
                    >
                      {containers.liked.map(id => {
                        const tagObj = CATEGORY_TAGS.find(t => t.id === id);
                        return tagObj ? <DraggableTag key={id} tag={tagObj} lang={lang} zone="liked" onClickTag={handleTagClick} /> : null;
                      })}
                    </DroppableZone>

                    <DroppableZone
                      id="disliked"
                      title={t(lang, 'disliked_container')}
                      icon={ThumbsDown}
                      emptyText={lang === 'el' ? 'Σύρετε εδώ κατηγορίες που δε σας αρέσουν' : 'Drag disliked categories here'}
                    >
                      {containers.disliked.map(id => {
                        const tagObj = CATEGORY_TAGS.find(t => t.id === id);
                        return tagObj ? <DraggableTag key={id} tag={tagObj} lang={lang} zone="disliked" onClickTag={handleTagClick} /> : null;
                      })}
                    </DroppableZone>
                  </div>

                  {createPortal(
                    <DragOverlay dropAnimation={reduceMotion ? null : undefined}>
                      {activeTag ? <TagOverlay tag={activeTag} lang={lang} /> : null}
                    </DragOverlay>,
                    document.body
                  )}
                </DndContext>
                </>
              )}
            </div>

            <div className="modal-footer pref-quiz-footer ios-quiz-footer">
              {step === 'results' ? (
                <>
                  <div className="pref-quiz-footer__secondary-row">
                    <button type="button" className="ios-quiz-button ios-quiz-button--plain" onClick={() => setStep('sort')}>
                      <ChevronLeft size={14} />
                      <span>{t(lang, 'pref_back_to_sort_btn')}</span>
                    </button>
                    <button type="button" className="ios-quiz-button ios-quiz-button--secondary" onClick={handleOptimize}>
                      <Sparkles size={15} />
                      <span>{t(lang, 'optimize_plan_btn')}</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    className="ios-quiz-button ios-quiz-button--primary"
                    onClick={handleApplySpecs}
                    disabled={pickedSpecIds.length === 0}
                  >
                    <Check size={15} />
                    <span>
                      {t(lang, 'pref_apply_specs_btn')}
                      {pickedSpecIds.length > 0 ? ` (${pickedSpecIds.length})` : ''}
                    </span>
                  </button>
                </>
              ) : (
                <>
                  <div className="pref-quiz-footer__secondary-row">
                    <button type="button" className="ios-quiz-button ios-quiz-button--plain" onClick={handleReset}>
                      <RotateCcw size={14} />
                      <span>{t(lang, 'pref_reset_btn')}</span>
                    </button>
                  </div>
                  <button type="button" className="ios-quiz-button ios-quiz-button--primary" onClick={handleShowResults}>
                    <Sparkles size={15} />
                    <span>{t(lang, 'pref_see_results_btn')}</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
  ) : null;
}
