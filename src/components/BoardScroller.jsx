import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { t } from '../lib/i18n';

const SCROLLABLE_OVERFLOW = /(auto|scroll|overlay)/;

const EPS = 2;

const LINE_HEIGHT_PX = 16;

function hasVerticalRoom(target, stopAt, deltaY) {
  let node = target instanceof Element ? target : null;

  while (node && node !== stopAt) {
    const overflowY = window.getComputedStyle(node).overflowY;

    if (SCROLLABLE_OVERFLOW.test(overflowY)) {
      const max = node.scrollHeight - node.clientHeight;
      if (max > EPS) {
        if (deltaY > 0 && node.scrollTop < max - EPS) return true;
        if (deltaY < 0 && node.scrollTop > EPS) return true;
      }
    }

    node = node.parentElement;
  }

  return false;
}

function wheelDeltaPx(event, el) {
  if (event.deltaMode === 1) return event.deltaY * LINE_HEIGHT_PX;
  if (event.deltaMode === 2) return event.deltaY * (el.clientWidth || LINE_HEIGHT_PX);
  return event.deltaY;
}

export function BoardScroller({ children, columns = [], lang = 'el', isDragActive = false }) {
  const scrollerRef = useRef(null);
  const pickerRef = useRef(null);
  const pickerTriggerRef = useRef(null);
  const [edges, setEdges] = useState({ canLeft: false, canRight: false });
  const [activeColId, setActiveColId] = useState('sem-1');
  const [semesterPickerOpen, setSemesterPickerOpen] = useState(false);
  const [semesterPickerHoverId, setSemesterPickerHoverId] = useState('sem-1');
  const activeColumn = columns.find(column => column.id === activeColId) || columns[0];
  const activeSeason = activeColumn?.season || 'neutral';

  const dragRef = useRef(isDragActive);
  useEffect(() => { dragRef.current = isDragActive; }, [isDragActive]);

  const updateActiveColumn = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;

    const columns = el.querySelectorAll('[data-col-id]');
    if (!columns || columns.length === 0) return;

    const elRect = el.getBoundingClientRect();
    let closestId = null;
    let minDistance = Infinity;

    columns.forEach(col => {
      const colRect = col.getBoundingClientRect();
      const dist = Math.abs(colRect.left - elRect.left);
      if (dist < minDistance) {
        minDistance = dist;
        closestId = col.getAttribute('data-col-id');
      }
    });

    if (closestId) {
      setActiveColId(closestId);
    }
  }, []);

  const measure = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const canLeft = max > EPS && el.scrollLeft > EPS;
    const canRight = max > EPS && el.scrollLeft < max - EPS;
    setEdges(prev => (prev.canLeft === canLeft && prev.canRight === canRight)
      ? prev
      : { canLeft, canRight });

    updateActiveColumn();
  }, [updateActiveColumn]);

  const scrollToColumn = useCallback((colId) => {
    const el = scrollerRef.current;
    if (!el) return;

    const target = el.querySelector(`[data-col-id="${colId}"], #${colId}`);
    if (target) {
      const elRect = el.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const targetLeft = targetRect.left - elRect.left + el.scrollLeft;

      el.scrollTo({
        left: Math.max(0, targetLeft - 10),
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
      });
      setActiveColId(colId);
    }
  }, []);

  const selectSemester = useCallback((colId) => {
    scrollToColumn(colId);
    setSemesterPickerOpen(false);
    pickerTriggerRef.current?.focus();
  }, [scrollToColumn]);

  useEffect(() => {
    if (!semesterPickerOpen) return undefined;

    const closeFromOutside = (event) => {
      if (!pickerRef.current?.contains(event.target)) {
        setSemesterPickerOpen(false);
      }
    };

    const closeFromKeyboard = (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setSemesterPickerOpen(false);
      pickerTriggerRef.current?.focus();
    };

    document.addEventListener('pointerdown', closeFromOutside);
    document.addEventListener('keydown', closeFromKeyboard);
    return () => {
      document.removeEventListener('pointerdown', closeFromOutside);
      document.removeEventListener('keydown', closeFromKeyboard);
    };
  }, [semesterPickerOpen]);

  const semesterAtPointer = useCallback((clientX, clientY) => {
    const target = document.elementFromPoint(clientX, clientY);
    const option = target?.closest?.('[data-semester-picker-option]');
    return option?.getAttribute('data-semester-picker-option') || null;
  }, []);

  const previewSemesterAtPointer = useCallback((event) => {
    const colId = semesterAtPointer(event.clientX, event.clientY);
    if (colId) setSemesterPickerHoverId(colId);
    return colId;
  }, [semesterAtPointer]);

  const handleSemesterPickerPointerDown = useCallback((event) => {
    if (event.pointerType === 'mouse') return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    previewSemesterAtPointer(event);
  }, [previewSemesterAtPointer]);

  const handleSemesterPickerPointerUp = useCallback((event) => {
    if (event.pointerType === 'mouse') return;
    const colId = previewSemesterAtPointer(event) || semesterPickerHoverId;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    if (colId) selectSemester(colId);
  }, [previewSemesterAtPointer, selectSemester, semesterPickerHoverId]);

  const focusPickerOption = useCallback((index) => {
    const options = pickerRef.current?.querySelectorAll('[data-semester-picker-option]');
    if (!options?.length) return;
    const normalized = (index + options.length) % options.length;
    options[normalized]?.focus();
    const colId = options[normalized]?.getAttribute('data-semester-picker-option');
    if (colId) setSemesterPickerHoverId(colId);
  }, []);

  const handlePickerTriggerKeyDown = useCallback((event) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const activeIndex = Math.max(0, columns.findIndex(column => column.id === activeColId));
    setSemesterPickerHoverId(activeColId);
    setSemesterPickerOpen(true);
    requestAnimationFrame(() => focusPickerOption(
      event.key === 'ArrowDown' ? activeIndex : activeIndex - 1
    ));
  }, [activeColId, columns, focusPickerOption]);

  const handlePickerOptionKeyDown = useCallback((event) => {
    const options = Array.from(pickerRef.current?.querySelectorAll('[data-semester-picker-option]') || []);
    const currentIndex = options.indexOf(event.currentTarget);

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      focusPickerOption(currentIndex + (event.key === 'ArrowDown' ? 1 : -1));
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      focusPickerOption(event.key === 'Home' ? 0 : options.length - 1);
    }
  }, [focusPickerOption]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return undefined;

    const onWheel = (event) => {
      if (event.ctrlKey) return;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;

      const deltaY = wheelDeltaPx(event, el);
      if (deltaY === 0) return;

      if (hasVerticalRoom(event.target, el, deltaY)) return;

      const max = el.scrollWidth - el.clientWidth;
      if (max <= EPS) return;

      if (deltaY > 0 && el.scrollLeft >= max - EPS) return;
      if (deltaY < 0 && el.scrollLeft <= EPS) return;

      event.preventDefault();
      el.scrollLeft += deltaY;
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return undefined;

    measure();

    const onScroll = () => measure();
    el.addEventListener('scroll', onScroll, { passive: true });

    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);

    return () => {
      el.removeEventListener('scroll', onScroll);
      ro.disconnect();
    };
  }, [measure]);

  const stepSize = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return 0;

    let step = Math.round(el.clientWidth * 0.8);
    const board = el.firstElementChild;

    if (board) {
      const gap = parseFloat(window.getComputedStyle(board).columnGap) || 0;
      const column = board.querySelector('.semester-column');
      if (column) step = Math.round(column.getBoundingClientRect().width + gap);
    }

    return Math.max(120, Math.min(step, el.clientWidth));
  }, []);

  const scrollBehavior = () =>
    (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

  const scrollByColumn = useCallback((direction) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * stepSize(), behavior: scrollBehavior() });
  }, [stepSize]);

  const scrollToEdge = useCallback((direction) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTo({ left: direction < 0 ? 0 : el.scrollWidth, behavior: scrollBehavior() });
  }, []);

  const handleKeyDown = (event) => {
    if (isDragActive) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    const target = event.target;
    const tag = target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;

    switch (event.key) {
      case 'ArrowRight':
        event.preventDefault();
        scrollByColumn(1);
        break;
      case 'ArrowLeft':
        event.preventDefault();
        scrollByColumn(-1);
        break;
      case 'Home':
        event.preventDefault();
        scrollToEdge(-1);
        break;
      case 'End':
        event.preventDefault();
        scrollToEdge(1);
        break;
      default:
        break;
    }
  };

  return (
    <div className="board-viewport" data-active-season={activeSeason}>
        <div className="ios-plan-toolbar">
          <div
            ref={pickerRef}
            className={`semester-picker ${semesterPickerOpen ? 'is-open' : ''}`}
          >
            <button
              ref={pickerTriggerRef}
              type="button"
              className="semester-picker__trigger"
              data-semester-picker-trigger
              data-semester-select
              onClick={() => {
                setSemesterPickerHoverId(activeColId);
                setSemesterPickerOpen(open => !open);
              }}
              onKeyDown={handlePickerTriggerKeyDown}
              aria-haspopup="listbox"
              aria-expanded={semesterPickerOpen}
              aria-controls="semester-picker-options"
              aria-label={semesterPickerOpen
                ? (lang === 'el' ? 'Κλείσιμο επιλογής εξαμήνου' : 'Close semester picker')
                : (lang === 'el' ? `Επιλογή εξαμήνου, ${activeColumn?.label || ''}` : `Choose semester, ${activeColumn?.label || ''}`)}
            >
              <span className="semester-picker__trigger-label">
                {activeColumn?.label || (lang === 'el' ? 'Εξάμηνο' : 'Semester')}
              </span>
              <ChevronDown className="semester-picker__trigger-chevron" size={17} aria-hidden="true" />
            </button>

          {semesterPickerOpen && (
            <div
              id="semester-picker-options"
              className="semester-picker__options"
              role="listbox"
              aria-label={lang === 'el' ? 'Επιλογή εξαμήνου με σύρσιμο' : 'Choose semester by dragging'}
              onPointerDown={handleSemesterPickerPointerDown}
              onPointerMove={previewSemesterAtPointer}
              onPointerUp={handleSemesterPickerPointerUp}
              onPointerCancel={() => setSemesterPickerOpen(false)}
            >
              {columns.map(column => (
                <button
                  key={column.id}
                  type="button"
                  role="option"
                  data-semester-picker-option={column.id}
                  className={`semester-picker__option ${semesterPickerHoverId === column.id ? 'is-hovered' : ''} ${activeColId === column.id ? 'is-active' : ''}`}
                  aria-selected={activeColId === column.id}
                  aria-label={column.label}
                  title={column.label}
                  onClick={() => selectSemester(column.id)}
                  onKeyDown={handlePickerOptionKeyDown}
                >
                  <span>{column.label}</span>
                  {activeColId === column.id && <Check size={17} aria-hidden="true" />}
                </button>
              ))}
            </div>
          )}
          </div>
        </div>

        <div
          ref={scrollerRef}
          className="timeline-scroll full-width"
          tabIndex={0}
          role="region"
          aria-label={t(lang, 'board_scroll_region')}
          onKeyDown={handleKeyDown}
        >
          {children}
        </div>

        <button
          type="button"
          className={`lg-btn board-nav-btn board-nav-btn--prev ${edges.canLeft ? '' : 'is-edge'}`}
          onClick={() => scrollByColumn(-1)}
          disabled={!edges.canLeft}
          aria-label={t(lang, 'board_scroll_prev')}
          title={t(lang, 'board_scroll_prev')}
        >
          <ChevronLeft size={20} aria-hidden="true" />
        </button>

        <button
          type="button"
          className={`lg-btn board-nav-btn board-nav-btn--next ${edges.canRight ? '' : 'is-edge'}`}
          onClick={() => scrollByColumn(1)}
          disabled={!edges.canRight}
          aria-label={t(lang, 'board_scroll_next')}
          title={t(lang, 'board_scroll_next')}
        >
          <ChevronRight size={20} aria-hidden="true" />
        </button>
    </div>
  );
}

export default BoardScroller;
