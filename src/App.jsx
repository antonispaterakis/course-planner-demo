import React, { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  pointerWithin,
  getFirstCollision,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors
} from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { createPortal } from 'react-dom';
import { allCourses, termOf, courseTerm, canDeclareIn, specializations, THESIS_ID } from './data/courses';
import { Menu, X, Search, Sun, Moon, Monitor, SlidersHorizontal, Save, FileText, Compass, Settings, ChevronDown } from 'lucide-react';
import { motion } from 'framer-motion';

import { CourseCard } from './components/CourseCard';
import { AppNavigation } from './components/AppNavigation';
import { OverviewScreen } from './components/OverviewScreen';
import { CourseLibraryScreen } from './components/CourseLibraryScreen';
import { UtilitySheet } from './components/UtilitySheet';
import { CourseDetailSheet } from './components/CourseDetailSheet';
import { SemesterColumn, ElectivePool } from './components/KanbanBoard';
import { BoardScroller } from './components/BoardScroller';
import { Toast } from './components/Toast';
import { TranscriptUploadModal } from './components/TranscriptUploadModal';
import { loadProfile, saveProfile, applyProfile, profileFromTranscript, profileSummary, wipeAllLocalData, hasProfile } from './lib/studentProfile';
import { computeMissing, computeDegreeEctsSummary } from './lib/requirements';
import { computeFlowState } from './lib/onboardingFlow';
import { t } from './lib/i18n';

import './styles/mobile-shell.css';

import './styles/move-sheet.css';
import './styles/ects-review-sheet.css';
import './styles/premium-shell.css';
import './styles/ios-sheets.css';
import './styles/ios-plan.css';

const CourseSyllabusModal = lazy(() =>
  import('./components/CourseSyllabusModal').then(({ CourseSyllabusModal: Modal }) => ({ default: Modal }))
);
const loadPreferenceQuizModal = () =>
  import('./components/PreferenceQuizModal').then(({ PreferenceQuizModal: Modal }) => ({ default: Modal }));
const PreferenceQuizModal = lazy(loadPreferenceQuizModal);
const loadPreferenceSolver = () => import('./lib/preferenceSolver');
const CourseSearchModal = lazy(() =>
  import('./components/CourseSearchModal').then(({ CourseSearchModal: Modal }) => ({ default: Modal }))
);
const CourseSwapModal = lazy(() =>
  import('./components/CourseSwapModal').then(({ CourseSwapModal: Modal }) => ({ default: Modal }))
);
const SmartSwapModal = lazy(() =>
  import('./components/SmartSwapModal').then(({ SmartSwapModal: Modal }) => ({ default: Modal }))
);
const ConfirmModal = lazy(() =>
  import('./components/ConfirmModal').then(({ ConfirmModal: Modal }) => ({ default: Modal }))
);
const MoveCourseSheet = lazy(() =>
  import('./components/MoveCourseSheet').then(({ MoveCourseSheet: Sheet }) => ({ default: Sheet }))
);
const EctsReviewSheet = lazy(() =>
  import('./components/EctsReviewSheet').then(({ EctsReviewSheet: Sheet }) => ({ default: Sheet }))
);
const PlanExport = lazy(() =>
  import('./components/PlanExport').then(({ PlanExport: Export }) => ({ default: Export }))
);

function LoadingFallback({ lang = 'el' }) {
  return (
    <div className="premium-loading" role="status" aria-live="polite">
      <span aria-hidden="true" />
      {lang === 'el' ? 'Φόρτωση…' : 'Loading…'}
    </div>
  );
}

export const SEPT_ID = 'exam-a';
export const SEPT_ID_27 = 'exam-b';
export const POOL_ID = 'pool';

const CONTAINERS = [
  'sem-1', 'sem-2', 'sem-3', 'sem-4', SEPT_ID,
  'sem-5', 'sem-6', SEPT_ID_27, 'sem-7', 'sem-8', POOL_ID
];

const SEPT_CONTAINERS = [SEPT_ID, SEPT_ID_27];
const semNumOf = (containerId) =>
  containerId.startsWith('sem-') ? parseInt(containerId.slice(4), 10) : null;

function canDrop(course, containerId) {
  if (!course) return false;
  if (containerId === POOL_ID) return course.id === THESIS_ID || course.type !== 'core';
  if (SEPT_CONTAINERS.includes(containerId)) return course.status !== 'passed';
  const sem = semNumOf(containerId);
  if (!sem) return false;
  return canDeclareIn(course, sem);
}

const BOARD_AUTO_SCROLL = {
  acceleration: 18,
  threshold: { x: 0.24, y: 0.2 }
};

const STORAGE_KEY = 'planner-demo-plan';

const emptyBoard = () => Object.fromEntries(CONTAINERS.map(k => [k, []]));

function defaultContainer(c) {
  if (c.sept) return SEPT_ID;
  if (c.type === 'core' && c.semester) return `sem-${c.semester}`;
  return POOL_ID;
}

function getStarterPlan() {
  const initial = emptyBoard();
  allCourses.forEach(c => {
    initial[defaultContainer(c)].push(c);
  });
  return initial;
}

function getInitialItems() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      const map = JSON.parse(saved);
      const initial = emptyBoard();
      const indexedItems = {};
      CONTAINERS.forEach(id => { indexedItems[id] = []; });

      allCourses.forEach(c => {
        const entry = map[c.id];
        let containerId = typeof entry === 'object' && entry !== null ? entry.containerId : entry;
        let index = typeof entry === 'object' && entry !== null && typeof entry.index === 'number' ? entry.index : Infinity;

        if (!containerId || !CONTAINERS.includes(containerId)) {
          containerId = defaultContainer(c);
        }

        if (!canDrop(c, containerId)) {
          containerId = defaultContainer(c);
        }

        indexedItems[containerId].push({ course: c, index });
      });

      CONTAINERS.forEach(containerId => {
        indexedItems[containerId].sort((a, b) => a.index - b.index);
        initial[containerId] = indexedItems[containerId].map(item => item.course);
      });

      return initial;
    } catch (e) {
      console.error('Failed to parse localStorage', e);
    }
  }
  return getStarterPlan();
}

function serializePlan(its) {
  const map = {};
  Object.entries(its).forEach(([containerId, list]) => {
    list.forEach((c, index) => { map[c.id] = { containerId, index }; });
  });
  return JSON.stringify(
    Object.keys(map).sort().reduce((o, k) => { o[k] = map[k]; return o; }, {})
  );
}

function App() {
  const [activeView, setActiveView] = useState('overview');
  const [items, setItems] = useState(getInitialItems);
  const [activeId, setActiveId] = useState(null);
  const [selectedSpecIds, setSelectedSpecIds] = useState(() => {
    const saved = localStorage.getItem('planner-demo-specializations');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        console.error('Failed to parse selected specs', e);
      }
    }

    return [];
  });

  const [toast, setToast] = useState(null);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [swapModalOpen, setSwapModalOpen] = useState(false);
  const [syllabusModalOpen, setSyllabusModalOpen] = useState(false);
  const [syllabusCourse, setSyllabusCourse] = useState(null);
  const [courseDetailCourse, setCourseDetailCourse] = useState(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);

  const [fullWipeModalOpen, setFullWipeModalOpen] = useState(false);
  const [quizModalOpen, setQuizModalOpen] = useState(false);

  const [moveSheetCourse, setMoveSheetCourse] = useState(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [, setGuideDismissed] = useState(false);
  const [ectsReviewOpen, setEctsReviewOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSettingsOpen, setMobileSettingsOpen] = useState(false);

  const [planIsAutofilled, setPlanIsAutofilled] = useState(false);
  const [smartSwapModalOpen, setSmartSwapModalOpen] = useState(false);
  const [smartSwapProposal, setSmartSwapProposal] = useState(null);
  const [userPreferences, setUserPreferences] = useState(() => {
    const saved = localStorage.getItem('planner-demo-preferences');
    if (saved) {
      try { return JSON.parse(saved); } catch {}
    }
    return { liked: [], disliked: [] };
  });

  const [courseToSwap, setCourseToSwap] = useState(null);

  const [poolFilter, setPoolFilter] = useState(() => (selectedSpecIds.length > 0 ? 'targets' : 'all'));
  const [savedSnapshot, setSavedSnapshot] = useState(() => serializePlan(getInitialItems()));

  const [theme, setTheme] = useState(() => localStorage.getItem('planner-demo-theme') || 'system');
  const [lang, setLang] = useState(() => localStorage.getItem('planner-demo-language') || 'en');

  const [profile, setProfile] = useState(() => {
    const p = loadProfile();
    applyProfile(p);
    return p;
  });

  const handleTranscript = useCallback((rows, result) => {

    void loadPreferenceQuizModal();
    setProfile(prev => {
      const next = saveProfile(profileFromTranscript(rows, prev));
      setItems(getInitialItems());
      return next;
    });

    setToast({
      title: t(lang, 'transcript_imported'),
      message: lang === 'el'
        ? `${result.passedCount} περασμένα (${result.passedEcts} ECTS), ${result.owedCount} χρωστούμενα.`
        : `${result.passedCount} passed (${result.passedEcts} ECTS), ${result.owedCount} owed.`,
      type: 'success',
      duration: 5000
    });
  }, [lang]);

  const [transcriptModalOpen, setTranscriptModalOpen] = useState(() => !hasProfile(profile));

  useEffect(() => {
    if (quizModalOpen) void loadPreferenceSolver();
  }, [quizModalOpen]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;

    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setMobileSettingsOpen(false);
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [mobileMenuOpen]);

  const handleApplyPreferences = async ({ liked, disliked }) => {
    setUserPreferences({ liked, disliked });
    localStorage.setItem('planner-demo-preferences', JSON.stringify({ liked, disliked }));

    const { optimizePlanWithPreferences } = await loadPreferenceSolver();
    const result = optimizePlanWithPreferences({
      items,
      likedCategories: liked,
      dislikedCategories: disliked,
      selectedSpecIds
    });

    if (result.smartSwapProposal) {
      setSmartSwapProposal(result.smartSwapProposal);
      setSmartSwapModalOpen(true);
      if (result.changesCount > 0) {
        setItems(result.updatedItems);
      }
    } else if (result.changesCount > 0) {
      setItems(result.updatedItems);
      setToast({
        message: t(lang, 'toast_preferences_applied', { dislikedCount: result.changesCount }),
        type: 'success',
        duration: 3000
      });
    } else {
      setToast({
        message: t(lang, 'toast_no_changes_needed'),
        type: 'info',
        duration: 2500
      });
    }
  };

  const handleApplySpecsFromQuiz = (specIds, prefs) => {
    if (!Array.isArray(specIds) || specIds.length === 0) return;

    if (prefs) {
      setUserPreferences(prefs);
      localStorage.setItem('planner-demo-preferences', JSON.stringify(prefs));
    }

    setSelectedSpecIds(specIds);

    setPlanIsAutofilled(false);

    const labels = specIds
      .map(id => specializations.find(s => s.id === id))
      .filter(Boolean)
      .map(s => s.short || s.name)
      .join(' + ');

    setToast({
      title: t(lang, 'toast_specs_applied_title'),
      message: t(lang, 'toast_specs_applied', { specs: labels }),
      type: 'success',
      duration: 3600
    });
  };

  const handleConfirmSmartSwap = (proposedItems) => {
    setItems(proposedItems);
    setToast({
      message: t(lang, 'toast_preferences_applied', { dislikedCount: 1 }),
      type: 'success',
      duration: 3000
    });
  };

  useEffect(() => {
    localStorage.setItem('planner-demo-specializations', JSON.stringify(selectedSpecIds));
  }, [selectedSpecIds]);

  useEffect(() => {
    localStorage.setItem('planner-demo-language', lang);
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const applyTheme = () => {
      const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark ? '#0b0b0f' : '#f2f2f7');
      localStorage.setItem('planner-demo-theme', theme);
    };
    applyTheme();

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = () => { if (theme === 'system') applyTheme(); };
    mediaQuery.addEventListener('change', listener);
    return () => mediaQuery.removeEventListener('change', listener);
  }, [theme]);

  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const isDirty = savedSnapshot !== serializePlan(items);

  const dismissToast = useCallback(() => setToast(null), []);

  const savePlan = useCallback(() => {
    const snap = serializePlan(itemsRef.current);
    localStorage.setItem(STORAGE_KEY, snap);
    setSavedSnapshot(snap);
    setToast({ message: t(lang, 'toast_plan_saved'), type: 'success', duration: 2200 });
  }, [lang]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        savePlan();
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setActiveView('courses');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [savePlan]);

  useEffect(() => {
    if (!isDirty) return;
    const warn = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty]);

  useEffect(() => {
    window.addEventListener('save-plan', savePlan);
    return () => window.removeEventListener('save-plan', savePlan);
  }, [savePlan]);

  useEffect(() => {
    const handleSwapRequest = (e) => {
      setCourseToSwap(e.detail.course);
      setSwapModalOpen(true);
    };
    window.addEventListener('request-swap', handleSwapRequest);
    return () => window.removeEventListener('request-swap', handleSwapRequest);
  }, []);

  useEffect(() => {
    const handleMoveRequest = (e) => setMoveSheetCourse(e.detail.course);
    window.addEventListener('request-move', handleMoveRequest);
    return () => window.removeEventListener('request-move', handleMoveRequest);
  }, []);

  useEffect(() => {
    const handleSyllabusRequest = (e) => {
      setSyllabusCourse(e.detail.course);
      setSyllabusModalOpen(true);
    };
    window.addEventListener('request-syllabus', handleSyllabusRequest);
    return () => window.removeEventListener('request-syllabus', handleSyllabusRequest);
  }, []);

  const handlePerformSwap = (oldCourse, newCourse) => {
    if (!oldCourse || !newCourse || oldCourse.id === newCourse.id) return;
    if (oldCourse.type === 'core' || newCourse.type === 'core') return;
    let currentContainer = null;
    for (const containerId of CONTAINERS) {
      if (items[containerId]?.some(c => c.id === oldCourse.id)) {
        currentContainer = containerId;
        break;
      }
    }

    if (!currentContainer) return;

    setItems(prev => {
      const next = { ...prev };
      next[currentContainer] = next[currentContainer].filter(c => c.id !== oldCourse.id);
      next[POOL_ID] = (next[POOL_ID] || []).filter(c => c.id !== newCourse.id);
      next[POOL_ID] = [...(next[POOL_ID] || []), oldCourse];
      next[currentContainer] = [...(next[currentContainer] || []), newCourse];
      return next;
    });

    setSwapModalOpen(false);
    setToast({
      message: t(lang, 'toast_swap_success', { oldId: oldCourse.id, newId: newCourse.id }),
      type: 'success',
      duration: 2600
    });
  };

  const handleHardReset = () => {
    setConfirmModalOpen(true);
  };

  const executeHardReset = () => {
    setConfirmModalOpen(false);
    localStorage.removeItem(STORAGE_KEY);
      const resetState = getStarterPlan();
    setItems(resetState);
    setPlanIsAutofilled(false);
    setSavedSnapshot(serializePlan(resetState));
    setToast({ message: t(lang, 'toast_hard_reset'), type: 'success', duration: 2200 });
  };

  const executeFullWipe = () => {
    setFullWipeModalOpen(false);
    wipeAllLocalData();

    const fresh = getStarterPlan();
    setItems(fresh);
    setSavedSnapshot(serializePlan(fresh));
    setProfile(loadProfile());
    setSelectedSpecIds([]);
    setUserPreferences({ liked: [], disliked: [] });
    setPlanIsAutofilled(false);
    setExamPicks([]);
    setReadiness({});
    setPoolFilter('targets');

    setTranscriptModalOpen(true);

    setToast({
      title: t(lang, 'full_wipe_done_title'),
      message: t(lang, 'full_wipe_done'),
      type: 'success',
      duration: 5000
    });
  };

  const handleAutoFill = (customSpecIds = null) => {
    const targetSpecsToFill = (Array.isArray(customSpecIds) && customSpecIds.length > 0)
      ? customSpecIds
      : selectedSpecIds;

    if (!targetSpecsToFill || targetSpecsToFill.length === 0) {
      setToast({ message: t(lang, 'toast_autofill_select_spec'), type: 'error', duration: 2600 });
      return;
    }

    const coursesInPlan = CONTAINERS.filter(k => k !== POOL_ID).flatMap(k => items[k]);
    const plannedElectives = coursesInPlan.filter(c => c.type === 'elective');
    const availablePool = items[POOL_ID] || [];

    const autoFillResult = computeMissing(plannedElectives, availablePool, targetSpecsToFill);

    if (autoFillResult.picks.length === 0) {
      setToast({ message: t(lang, 'toast_autofill_already_enough'), type: 'info', duration: 2600 });
      return;
    }

    const newItems = { ...items };
    let addedCount = 0;

    autoFillResult.picks.forEach(({ course }) => {
      newItems[POOL_ID] = (newItems[POOL_ID] || []).filter(c => c.id !== course.id);

      const term = courseTerm(course);
      const possibleSems = term === 'ΧΕ' ? ['sem-5', 'sem-7'] : ['sem-6', 'sem-8'];

      let bestSem = possibleSems[0];
      let minEcts = Infinity;

      possibleSems.forEach(sem => {
        const ects = (newItems[sem] || []).reduce((sum, c) => sum + c.ects, 0);
        if (ects < minEcts) {
          minEcts = ects;
          bestSem = sem;
        }
      });

      newItems[bestSem] = [...(newItems[bestSem] || []), course];
      addedCount++;
    });

    setItems(newItems);
    setToast({ message: t(lang, 'toast_autofill_added', { count: addedCount }), type: 'success', duration: 2600 });
  };

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 }
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const collisionDetection = (args) => {
    const pointerCollisions = pointerWithin(args);
    if (pointerCollisions.length > 0 && getFirstCollision(pointerCollisions)) {
      return pointerCollisions;
    }
    return closestCorners(args);
  };

  const findContainer = (id) => {
    if (id in items) return id;
    return Object.keys(items).find((key) => items[key].some((item) => item.id === id));
  };

  const handleMoveCourse = (course, containerId) => {
    if (!course || !containerId) return;
    if (!canDrop(course, containerId)) return;

    setItems((prev) => {
      const from = Object.keys(prev).find((key) => prev[key].some((i) => i.id === course.id));
      if (!from || from === containerId) return prev;

      return {
        ...prev,
        [from]: prev[from].filter((i) => i.id !== course.id),

        [containerId]: [...prev[containerId], course]
      };
    });
  };

  const dragOriginRef = useRef(null);
  const blockedRef = useRef(null);

  const handleDragStart = (event) => {
    const id = event.active.id;
    const container = findContainer(id);
    dragOriginRef.current = container
      ? { id, container, index: items[container].findIndex(c => c.id === id) }
      : null;
    blockedRef.current = null;
    setActiveId(id);
    document.body.classList.add('is-dragging');
  };

  const revertDrag = () => {
    const origin = dragOriginRef.current;
    if (!origin) return;
    setItems((prev) => {
      const current = CONTAINERS.find(k => prev[k].some(c => c.id === origin.id));
      if (!current || current === origin.container) return prev;
      const course = prev[current].find(c => c.id === origin.id);
      const next = { ...prev, [current]: prev[current].filter(c => c.id !== origin.id) };
      const list = [...next[origin.container]];
      list.splice(Math.min(origin.index, list.length), 0, course);
      next[origin.container] = list;
      return next;
    });
  };

  const finishDrag = () => {
    document.body.classList.remove('is-dragging');
    dragOriginRef.current = null;
    setActiveId(null);
  };

  const handleDragCancel = () => {
    revertDrag();
    finishDrag();
  };

  const handleDragOver = (event) => {
    const { active, over } = event;
    if (!over) return;
    const activeId = active.id;
    const overId = over.id;

    const activeCourse = allCourses.find(c => c.id === activeId);

    setItems((prev) => {
      const activeContainer = Object.keys(prev).find((key) => prev[key].some((item) => item.id === activeId));
      const overContainer = prev[overId]
        ? overId
        : Object.keys(prev).find((key) => prev[key].some((item) => item.id === overId));

      if (!activeContainer || !overContainer || activeContainer === overContainer) {
        return prev;
      }

      if (!canDrop(activeCourse, overContainer)) {
        blockedRef.current = { course: activeCourse, container: overContainer };
        return prev;
      }
      blockedRef.current = null;

      const activeItems = prev[activeContainer];
      const overItems = prev[overContainer];
      const activeIndex = activeItems.findIndex((i) => i.id === activeId);
      const overIndex = overItems.findIndex((i) => i.id === overId);

      let newIndex;
      if (overId in prev) {
        newIndex = overItems.length;
      } else {
        const isBelowOverItem =
          over &&
          active.rect.current?.translated &&
          active.rect.current.translated.top > over.rect.top + over.rect.height;

        const modifier = isBelowOverItem ? 1 : 0;
        newIndex = overIndex >= 0 ? overIndex + modifier : overItems.length;
      }

      return {
        ...prev,
        [activeContainer]: prev[activeContainer].filter((item) => item.id !== activeId),
        [overContainer]: [
          ...prev[overContainer].slice(0, newIndex),
          activeItems[activeIndex],
          ...prev[overContainer].slice(newIndex, prev[overContainer].length),
        ],
      };
    });
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;

    if (!over) {
      revertDrag();
      finishDrag();
      return;
    }

    const blocked = blockedRef.current;
    if (blocked) {
      const tTerm = courseTerm(blocked.course);
      const sem = semNumOf(blocked.container);
      setToast(
        sem
          ? {
              title: t(lang, 'toast_cannot_drop_title'),
              message: t(lang, 'toast_cannot_drop_term_msg', {
                name: blocked.course.name,
                termType: tTerm === 'ΧΕ' ? t(lang, 'term_winter_type') : t(lang, 'term_spring_type'),
                allowedSems: tTerm === 'ΧΕ' ? t(lang, 'term_winter_allowed') : t(lang, 'term_spring_allowed')
              }),
              type: 'error',
              duration: 4500
            }
          : {
              title: t(lang, 'toast_cannot_drop_generic_title'),
              message: blocked.container === POOL_ID
                ? t(lang, 'toast_cannot_drop_core_msg')
                : t(lang, 'toast_cannot_drop_sept_msg'),
              type: 'error',
              duration: 3500
            }
      );
      blockedRef.current = null;
      revertDrag();
      finishDrag();
      return;
    }

    const activeContainer = findContainer(active.id);
    const overContainer = findContainer(over.id);

    if (activeContainer && overContainer && activeContainer === overContainer) {
      const activeIndex = items[activeContainer].findIndex((i) => i.id === active.id);
      const overIndex = items[overContainer].findIndex((i) => i.id === over.id);

      if (overIndex >= 0 && activeIndex !== overIndex) {
        setItems((prev) => ({
          ...prev,
          [activeContainer]: arrayMove(prev[activeContainer], activeIndex, overIndex),
        }));
      }
    }

    finishDrag();
  };

  const activeCourse = activeId ? allCourses.find(c => c.id === activeId) : null;
  const coursesInPlan = CONTAINERS.filter(k => k !== POOL_ID).flatMap(k => items[k]);

  const poolCourses = (items[POOL_ID] || []).filter(c =>
    poolFilter === 'all' || c.id === activeId || c.specs.some(s => selectedSpecIds.includes(s))
  );

  const ectsSummary = computeDegreeEctsSummary(coursesInPlan);
  const studentSummary = profileSummary(profile);
  const flowState = computeFlowState({
    hasProfile: hasProfile(profile),
    hasQuiz: (userPreferences.liked?.length || 0) > 0 || (userPreferences.disliked?.length || 0) > 0,
    selectedSpecIds,
    planIsAutofilled,
    ectsSummary
  });

  const revealEctsReview = () => {
    setGuideDismissed(true);
    closeMobileMenu();
    setEctsReviewOpen(true);
  };

  const handleFlowAction = (stepId) => {
    if (stepId === 'upload') return setTranscriptModalOpen(true);
    if (stepId === 'quiz') return setQuizModalOpen(true);

    if (stepId === 'specs') return setQuizModalOpen(true);
    if (stepId === 'autofill') {
      handleAutoFill();

      setPlanIsAutofilled(true);
      return;
    }
    if (stepId === 'ects') return revealEctsReview();
    if (stepId === 'export') return setExportOpen(true);
  };

  const semConfig = CONTAINERS.filter(id => id !== POOL_ID).map(id => {
    if (id === SEPT_ID) return { id, title: t(lang, 'exam_col_a'), isSept: true, season: 'september' };
    if (id === SEPT_ID_27) return { id, title: t(lang, 'exam_col_b'), isSept: true, season: 'september' };
    const n = semNumOf(id);
    const term = termOf(n);
    const localizedTerm = term === 'ΧΕ' ? t(lang, 'winter_term') : t(lang, 'spring_term');
    return {
      id,
      title: t(lang, 'semester_n', { n }),
      term: localizedTerm,
      season: term === 'ΧΕ' ? 'fall' : 'spring'
    };
  });

  const semesterLoads = semConfig.map(({ id, title }) => ({
    id,
    title,
    ects: (items[id] || []).reduce((sum, course) => sum + (course.ects || 0), 0)
  }));

  const exportSections = semConfig.map(cfg => {
    const courses = items[cfg.id] || [];
    return {
      id: cfg.id,
      label: cfg.title,
      courses,
      totalEcts: courses.reduce((s, c) => s + (c.ects || 0), 0)
    };
  });

  const exportPoolSection = {
    id: POOL_ID,
    label: t(lang, 'export_pool_appendix'),
    courses: items[POOL_ID] || [],
    totalEcts: 0
  };

  const boardColumns = [
    ...semConfig.map(cfg => {
      const shortLabel = cfg.id === SEPT_ID
        ? (lang === 'el' ? 'ΕΑ' : 'EA')
        : cfg.id === SEPT_ID_27
          ? (lang === 'el' ? 'ΕΒ' : 'EB')
          : String(semNumOf(cfg.id));
      return { id: cfg.id, label: cfg.title, shortLabel, season: cfg.season };
    }),
    { id: POOL_ID, label: t(lang, 'available_title'), shortLabel: 'Pool', season: 'neutral' }
  ];
  const moveTargets = boardColumns;

  const closeMobileMenu = () => {
    setMobileSettingsOpen(false);
    setMobileMenuOpen(false);
  };

  const openTranscript = () => {
    setTranscriptModalOpen(true);
    closeMobileMenu();
  };

  const openQuiz = () => {
    setQuizModalOpen(true);
    closeMobileMenu();
  };

  const openSearch = () => {
    setSearchModalOpen(true);
    closeMobileMenu();
  };

  const saveFromMenu = () => {
    savePlan();
    closeMobileMenu();
  };

  const toggleGuideFromMenu = () => {
    setGuideDismissed(prev => !prev);
    closeMobileMenu();
  };

  const openExport = () => {
    setExportOpen(true);
    closeMobileMenu();
  };

  const _mobileSettingsPanel = (
    <section className={`mobile-settings ${mobileSettingsOpen ? 'is-open' : ''}`}>
      {mobileSettingsOpen && (
        <motion.div
          id="mobile-settings-content"
          className="mobile-settings__content"
          initial={{ opacity: 0, y: -12, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 380, damping: 28, mass: 0.72 }}
        >
          <div className="mobile-settings__row">
            <span className="mobile-settings__label">{t(lang, 'theme_label')}</span>
            <div className="mobile-settings__segment" role="radiogroup" aria-label={t(lang, 'theme_label')}>
              {[
                { id: 'light', label: t(lang, 'light'), icon: Sun },
                { id: 'system', label: t(lang, 'auto'), icon: Monitor },
                { id: 'dark', label: t(lang, 'dark'), icon: Moon }
              ].map(opt => {
                const Icon = opt.icon;
                const isActive = theme === opt.id;
                return (
                  <motion.button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    className={`mobile-settings__option ${isActive ? 'is-active' : ''}`}
                    onClick={() => setTheme(opt.id)}
                    whileTap={{ scale: 0.9 }}
                    transition={{ type: 'spring', stiffness: 600, damping: 24 }}
                    title={opt.label}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="mobileThemePill"
                        className="mobile-settings__indicator"
                        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      />
                    )}
                    <Icon size={16} aria-hidden="true" />
                  </motion.button>
                );
              })}
            </div>
          </div>

          <div className="mobile-settings__row">
            <span className="mobile-settings__label">{t(lang, 'lang_label')}</span>
            <div className="mobile-settings__segment mobile-settings__segment--language" role="radiogroup" aria-label={t(lang, 'lang_label')}>
              {[
                { id: 'el', label: 'EL' },
                { id: 'en', label: 'EN' }
              ].map(opt => {
                const isActive = lang === opt.id;
                return (
                  <motion.button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    className={`mobile-settings__option mobile-settings__option--language ${isActive ? 'is-active' : ''}`}
                    onClick={() => setLang(opt.id)}
                    whileTap={{ scale: 0.9 }}
                    transition={{ type: 'spring', stiffness: 600, damping: 24 }}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="mobileLanguagePill"
                        className="mobile-settings__indicator"
                        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      />
                    )}
                    <span>{opt.label}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          <nav className="mobile-menu-actions" aria-label={t(lang, 'mobile_actions_nav')}>
            <motion.button
              type="button"
              data-action="transcript"
              className="mobile-menu-action"
              onClick={openTranscript}
              whileTap={{ scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 560, damping: 24 }}
            >
              <FileText size={18} />
              <span>{t(lang, 'update_transcript')}</span>
            </motion.button>

            <motion.button
              type="button"
              data-action="quiz"
              className="mobile-menu-action"
              onClick={openQuiz}
              whileTap={{ scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 560, damping: 24 }}
            >
              <SlidersHorizontal size={18} />
              <span>{t(lang, 'pref_quiz_btn')}</span>
            </motion.button>

            <motion.button
              type="button"
              data-action="save"
              className={`mobile-menu-action ${isDirty ? 'is-dirty' : ''}`}
              onClick={saveFromMenu}
              whileTap={{ scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 560, damping: 24 }}
              disabled={!isDirty}
              title={isDirty ? t(lang, 'save') : t(lang, 'saved')}
            >
              <Save size={18} />
              <span>{t(lang, 'mobile_action_save')}</span>
            </motion.button>

            <motion.button
              type="button"
              data-action="search"
              className="mobile-menu-action"
              onClick={openSearch}
              whileTap={{ scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 560, damping: 24 }}
              title={t(lang, 'search')}
            >
              <Search size={18} />
              <span>{t(lang, 'mobile_action_search')}</span>
            </motion.button>

            <motion.button
              type="button"
              data-action="guide"
              className="mobile-menu-action"
              onClick={toggleGuideFromMenu}
              whileTap={{ scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 560, damping: 24 }}
              title={t(lang, 'mobile_action_guide')}
            >
              <Compass size={18} />
              <span>{t(lang, 'mobile_action_guide')}</span>
            </motion.button>

            <motion.button
              type="button"
              data-action="export"
              className="mobile-menu-action"
              onClick={openExport}
              whileTap={{ scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 560, damping: 24 }}
              title={t(lang, 'export_title')}
            >
              <FileText size={18} />
              <span>{t(lang, 'mobile_action_export')}</span>
            </motion.button>
          </nav>
        </motion.div>
      )}
    </section>
  );

  return (
    <div className={`app-shell has-premium-nav ${mobileMenuOpen ? 'mobile-menu-is-open' : ''}`} data-active-view={activeView}>
      <div className="app-bg" aria-hidden="true">
        <div className="blob blob-1"></div>
        <div className="blob blob-2"></div>
        <div className="blob blob-3"></div>
        <div className="blob blob-4"></div>
      </div>

      <header className="premium-app-header">
        <div className="premium-app-header__identity">
          <span className="premium-app-header__product">{lang === 'el' ? 'Δοκιμαστικό πλάνο' : 'Course Planner Demo'}</span>
          <strong>{activeView === 'overview'
            ? (lang === 'el' ? 'Σύνοψη' : 'Overview')
            : activeView === 'plan'
              ? (lang === 'el' ? 'Πλάνο' : 'Plan')
              : (lang === 'el' ? 'Μαθήματα' : 'Courses')}</strong>
        </div>
        <div className="premium-app-header__actions">
          {activeView === 'plan' && (
            <>
              <button type="button" className="premium-header-action" onClick={() => setActiveView('courses')}>
                <Search size={17} aria-hidden="true" />
                <span>{lang === 'el' ? 'Προσθήκη' : 'Add course'}</span>
              </button>
              <button
                type="button"
                className={`premium-header-action ${isDirty ? 'is-primary' : ''}`}
                onClick={savePlan}
                disabled={!isDirty}
              >
                <Save size={17} aria-hidden="true" />
                <span>{isDirty ? t(lang, 'save') : t(lang, 'saved')}</span>
              </button>
            </>
          )}
          <button
            type="button"
            className="premium-header-action premium-header-action--icon"
            onClick={() => setMobileMenuOpen(true)}
            aria-label={lang === 'el' ? 'Ρυθμίσεις και δεδομένα' : 'Settings and data'}
            data-utility-trigger
          >
            <Settings size={19} aria-hidden="true" />
          </button>
        </div>
      </header>

      <header className="app-topbar" hidden>
        <button
          type="button"
          className={`mobile-menu-trigger lg-btn lg-btn--quiet ${mobileMenuOpen ? 'is-open' : ''}`}
          data-mobile-menu-trigger
          onClick={() => {
            if (mobileMenuOpen) {
              closeMobileMenu();
            } else {
              setMobileMenuOpen(true);
            }
          }}
          aria-label={mobileMenuOpen
            ? (lang === 'el' ? 'Κλείσιμο μενού' : 'Close menu')
            : (lang === 'el' ? 'Άνοιγμα μενού' : 'Open menu')}
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          <span className="mobile-menu-trigger__label">{lang === 'el' ? 'Μενού' : 'Menu'}</span>
        </button>
        {mobileMenuOpen && (
          <motion.button
            type="button"
            className="mobile-settings-trigger lg-btn lg-btn--quiet"
            data-mobile-settings-trigger
            aria-label={lang === 'el' ? 'Ρυθμίσεις' : 'Settings'}
            aria-expanded={mobileSettingsOpen}
            aria-controls="mobile-settings-content"
            onClick={() => setMobileSettingsOpen(open => !open)}
            whileTap={{ scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 520, damping: 25, mass: 0.55 }}
          >
            <Settings size={20} aria-hidden="true" />
            <span>{lang === 'el' ? 'Ρυθμίσεις' : 'Settings'}</span>
            <motion.span
              className="mobile-settings-trigger__chevron"
              animate={{ rotate: mobileSettingsOpen ? 180 : 0 }}
              transition={{ type: 'spring', stiffness: 460, damping: 28 }}
              aria-hidden="true"
            >
              <ChevronDown size={19} />
            </motion.span>
          </motion.button>
        )}
        <div className="app-topbar__brand">
          <span className="app-topbar__title">{lang === 'el' ? 'Δοκιμαστικό πλάνο' : 'Course Planner Demo'}</span>
          <span className="lg-chip lg-chip--solid" style={{ background: 'var(--fill-tertiary)', color: 'var(--label-primary)', fontSize: '10px', padding: '2px 8px' }}>
            {lang === 'el' ? 'Δοκιμαστικός κατάλογος' : 'Fictional catalog'}
          </span>
        </div>

        <div className="app-topbar__actions">
          <div className="segmented-control airpods-theme-slider" role="radiogroup" aria-label={t(lang, 'theme_label')}>
            {[
              { id: 'light', label: t(lang, 'light'), icon: Sun },
              { id: 'system', label: t(lang, 'auto'), icon: Monitor },
              { id: 'dark', label: t(lang, 'dark'), icon: Moon }
            ].map(opt => {
              const Icon = opt.icon;
              const isActive = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  className={`segmented-opt airpods-theme-opt ${isActive ? 'is-active' : ''}`}
                  onClick={() => setTheme(opt.id)}
                  title={`${t(lang, 'theme_label')}: ${opt.label}`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="airpodsThemePill"
                      className="segmented-pill airpods-theme-pill"
                      transition={{ type: "spring", stiffness: 450, damping: 30 }}
                    />
                  )}
                  <span className="segmented-content airpods-theme-content">
                    <Icon size={13} />
                    <span className="segmented-label airpods-theme-label">{opt.label}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="segmented-control airpods-theme-slider lang-slider" role="radiogroup" aria-label={t(lang, 'lang_label')}>
            {[
              { id: 'el', label: 'EL' },
              { id: 'en', label: 'EN' }
            ].map(opt => {
              const isActive = lang === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  className={`segmented-opt airpods-theme-opt ${isActive ? 'is-active' : ''}`}
                  onClick={() => setLang(opt.id)}
                  title={opt.id === 'el' ? 'Ελληνικά' : 'English'}
                  style={{ paddingInline: '8px' }}
                >
                  {isActive && (
                    <motion.div
                      layoutId="airpodsLangPill"
                      className="segmented-pill airpods-theme-pill"
                      transition={{ type: "spring", stiffness: 450, damping: 30 }}
                    />
                  )}
                  <span className="segmented-content airpods-theme-content">
                    <span className="segmented-label airpods-theme-label" style={{ fontWeight: 700, fontSize: '0.72rem' }}>{opt.label}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="lg-btn lg-btn--quiet transcript-trigger-btn"
            onClick={openTranscript}
            title={t(lang, 'update_transcript')}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <FileText size={15} />
            <span className="topbar-btn-text">{t(lang, 'update_transcript')}</span>
          </button>

          <button
            type="button"
            className="lg-btn lg-btn--quiet quiz-trigger-btn"
            onClick={openQuiz}
            title={t(lang, 'pref_quiz_btn')}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <SlidersHorizontal size={15} />
            <span className="topbar-btn-text">{t(lang, 'pref_quiz_btn')}</span>
          </button>

          <button
            type="button"
            className="lg-btn lg-btn--quiet search-trigger-btn"
            onClick={openSearch}
            title={t(lang, 'search')}
          >
            <Search size={15} />
            <span className="topbar-btn-text">{t(lang, 'search')}</span>
            <kbd className="lg-kbd topbar-kbd">⌘K</kbd>
          </button>
          <button
            type="button"
            className={`lg-btn save-btn ${isDirty ? 'lg-btn--primary is-dirty' : 'lg-btn--quiet'}`}
            onClick={saveFromMenu}
            disabled={!isDirty}
            title={isDirty ? t(lang, 'save') : t(lang, 'saved')}
          >
            <Save size={15} aria-hidden="true" />
            <span className="topbar-save-label">{isDirty ? t(lang, 'save') : t(lang, 'saved')}</span>
          </button>
        </div>
      </header>

      {activeView === 'overview' && (
        <OverviewScreen
          lang={lang}
          ectsSummary={ectsSummary}
          passedEcts={studentSummary.passedEcts}
          flowState={flowState}
          onFlowAction={handleFlowAction}
          selectedSpecIds={selectedSpecIds}
          coursesInPlan={coursesInPlan}
          semesterLoads={semesterLoads}
          onReviewEcts={revealEctsReview}
          onOpenPlan={() => setActiveView('plan')}
          onOpenTranscript={openTranscript}
          onOpenQuiz={openQuiz}
          onExport={openExport}
        />
      )}

      {activeView === 'courses' && (
        <CourseLibraryScreen
          lang={lang}
          coursesInPlan={coursesInPlan}
          onOpenCourse={setCourseDetailCourse}
          onPlaceCourse={setMoveSheetCourse}
        />
      )}

      {activeView === 'plan' && (
      <main className="app-view app-view--board premium-plan-view" data-app-view="plan">
      <div className="main-content">
        <DndContext
          sensors={sensors}
          collisionDetection={collisionDetection}
          autoScroll={BOARD_AUTO_SCROLL}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <div className="workspace">
            <div id="debug-origin" style={{ display: 'none' }}>
              {dragOriginRef.current ? dragOriginRef.current.container : 'null'}
            </div>
            <BoardScroller columns={boardColumns} lang={lang} isDragActive={activeId !== null}>
              <div className="timeline-board">
                {semConfig.map(col => (
                  <SemesterColumn
                    key={col.id}
                    id={col.id}
                    title={col.title}
                    term={col.term}
                    season={col.season}
                    courses={items[col.id]}
                    isSept={col.isSept}
                    onAddCourse={() => setActiveView('courses')}
                    lang={lang}
                    activeCourse={activeCourse}
                  />
                ))}
                <ElectivePool
                  id={POOL_ID}
                  courses={poolCourses}
                  total={(items[POOL_ID] || []).length}
                  filter={poolFilter}
                  setFilter={setPoolFilter}
                  lang={lang}
                  activeCourse={activeCourse}
                />
              </div>
            </BoardScroller>
          </div>

          {createPortal(
            <DragOverlay dropAnimation={{ duration: 220, easing: 'cubic-bezier(0.18, 0.67, 0.6, 1.22)' }}>
              {activeCourse ? <CourseCard course={activeCourse} isOverlay lang={lang} /> : null}
            </DragOverlay>,
            document.body
          )}
        </DndContext>
      </div>
      </main>
      )}

      <AppNavigation
        activeView={activeView}
        lang={lang}
        onChange={(view) => {
          closeMobileMenu();
          setActiveView(view);
        }}
      />

      <UtilitySheet
        isOpen={mobileMenuOpen}
        onClose={closeMobileMenu}
        lang={lang}
        theme={theme}
        setTheme={setTheme}
        setLang={setLang}
        onTranscript={openTranscript}
        onPreferences={openQuiz}
        onExport={openExport}
        ectsGap={ectsSummary.ectsGap}
        onSave={savePlan}
        isDirty={isDirty}
        onResetPlan={handleHardReset}
        onWipeData={() => setFullWipeModalOpen(true)}
      />

      <CourseDetailSheet
        isOpen={Boolean(courseDetailCourse)}
        course={courseDetailCourse}
        currentContainerId={courseDetailCourse ? findContainer(courseDetailCourse.id) : null}
        containers={moveTargets}
        canDrop={canDrop}
        onPlace={(containerId) => {
          handleMoveCourse(courseDetailCourse, containerId);
          setCourseDetailCourse(null);
        }}
        onClose={() => setCourseDetailCourse(null)}
        lang={lang}
      />

      <Suspense fallback={<LoadingFallback lang={lang} />}>
        {searchModalOpen && (
          <CourseSearchModal
            isOpen={searchModalOpen}
            onClose={() => setSearchModalOpen(false)}
            items={items}
            setItems={setItems}
            setToast={setToast}
            lang={lang}
          />
        )}
        {swapModalOpen && (
          <CourseSwapModal
            isOpen={swapModalOpen}
            onClose={() => setSwapModalOpen(false)}
            courseToSwap={courseToSwap}
            poolCourses={items[POOL_ID] || []}
            onSwap={handlePerformSwap}
            lang={lang}
          />
        )}
        {moveSheetCourse && (
          <MoveCourseSheet
            isOpen={Boolean(moveSheetCourse)}
            course={moveSheetCourse}
            containers={moveTargets}
            currentContainerId={findContainer(moveSheetCourse.id)}
            canDrop={canDrop}
            onMove={(containerId) => handleMoveCourse(moveSheetCourse, containerId)}
            onClose={() => setMoveSheetCourse(null)}
            lang={lang}
          />
        )}
        {ectsReviewOpen && (
          <EctsReviewSheet
            isOpen={ectsReviewOpen}
            summary={ectsSummary}
            coursesInPlan={coursesInPlan}
            onClose={() => setEctsReviewOpen(false)}
            lang={lang}
          />
        )}
        {exportOpen && (
          <PlanExport
            isOpen={exportOpen}
            onClose={() => setExportOpen(false)}
            sections={exportSections}
            poolSection={exportPoolSection}
            lang={lang}
          />
        )}
        {smartSwapModalOpen && (
          <SmartSwapModal
            isOpen={smartSwapModalOpen}
            onClose={() => setSmartSwapModalOpen(false)}
            proposal={smartSwapProposal}
            onConfirm={handleConfirmSmartSwap}
            lang={lang}
          />
        )}
        {confirmModalOpen && (
          <ConfirmModal
            isOpen={confirmModalOpen}
            onClose={() => setConfirmModalOpen(false)}
            onConfirm={executeHardReset}
            title={t(lang, 'confirm_hard_reset_title')}
            message={t(lang, 'confirm_hard_reset')}
            confirmLabel={t(lang, 'confirm_btn')}
            cancelLabel={t(lang, 'cancel_btn')}
            closeLabel={t(lang, 'move_sheet_close')}
          />
        )}
        {fullWipeModalOpen && (
          <ConfirmModal
            isOpen={fullWipeModalOpen}
            onClose={() => setFullWipeModalOpen(false)}
            onConfirm={executeFullWipe}
            title={t(lang, 'full_wipe_title')}
            message={t(lang, 'full_wipe_body')}
            confirmLabel={t(lang, 'full_wipe_confirm')}
            cancelLabel={t(lang, 'cancel_btn')}
            closeLabel={t(lang, 'move_sheet_close')}
          />
        )}
      </Suspense>
      {quizModalOpen && (
        <Suspense fallback={<LoadingFallback lang={lang} />}>
          <PreferenceQuizModal
            isOpen={quizModalOpen}
            onClose={() => setQuizModalOpen(false)}
            onApplyPreferences={handleApplyPreferences}
            onApplySpecs={handleApplySpecsFromQuiz}
            initialLiked={userPreferences.liked}
            initialDisliked={userPreferences.disliked}
            lang={lang}
          />
        </Suspense>
      )}
      <TranscriptUploadModal
        isOpen={transcriptModalOpen}
        onClose={() => setTranscriptModalOpen(false)}
        onTranscript={handleTranscript}
        onUploadComplete={() => {
          void loadPreferenceSolver();
          setQuizModalOpen(true);
        }}
        currentLang={lang}
      />

      {syllabusModalOpen && (
        <Suspense fallback={<LoadingFallback lang={lang} />}>
          <CourseSyllabusModal
            isOpen={syllabusModalOpen}
            onClose={() => setSyllabusModalOpen(false)}
            course={syllabusCourse}
            lang={lang}
          />
        </Suspense>
      )}

      <Toast toast={toast} onClose={dismissToast} />
    </div>
  );
}

export default App;
