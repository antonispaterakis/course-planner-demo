import { allCourses } from '../data/courses.js';

export const PROFILE_KEY = 'planner-demo-profile';

export const ALL_STORAGE_KEYS = [
  PROFILE_KEY,
  'planner-demo-plan',
  'planner-demo-specializations',
  'planner-demo-preferences',
  'planner-demo-theme',
  'planner-demo-language',
];

export function wipeAllLocalData() {
  ALL_STORAGE_KEYS.forEach(k => {
    try { localStorage.removeItem(k); } catch {   }
    try { sessionStorage.removeItem(k); } catch {   }
  });
  applyProfile(EMPTY_PROFILE);
}

export const EMPTY_PROFILE = {
  v: 1,

  status: {},

  selectedSpecs: [],

  examPicks: [],


  onboardedAt: null
};

export function loadProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return { ...EMPTY_PROFILE };
    const saved = JSON.parse(raw);
    return { ...EMPTY_PROFILE, ...saved };
  } catch {
    return { ...EMPTY_PROFILE };
  }
}

export function saveProfile(profile) {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {

  }
  applyProfile(profile);
  return profile;
}

export function clearProfile() {
  try {
    localStorage.removeItem(PROFILE_KEY);
  } catch {   }
  applyProfile(EMPTY_PROFILE);
}

export const hasProfile = (profile) =>
  Object.keys(profile?.status || {}).length > 0 || !!profile?.onboardedAt;

export function applyProfile(profile) {
  const status = profile?.status || {};
  const picks = new Set(profile?.examPicks || []);

  allCourses.forEach(course => {
    const value = status[course.id];
    if (value) course.status = value;
    else delete course.status;

    if (picks.has(course.id)) course.sept = true;
    else delete course.sept;
  });

  return allCourses;
}

export const statusOf = (course) => course?.status || 'future';

export function setCourseStatus(profile, courseId, value) {
  const next = { ...profile, status: { ...profile.status } };
  if (value === 'future' || !value) delete next.status[courseId];
  else next.status[courseId] = value;
  return next;
}

export function profileFromTranscript(rows, base = EMPTY_PROFILE) {
  const known = new Set(allCourses.map(c => c.id));
  const status = { ...base.status };

  rows.forEach(row => {
    if (!row?.id || !known.has(row.id)) return;
    status[row.id] = row.passed ? 'passed' : (row.pending ? 'pending' : 'owed');
  });

  return { ...base, ...EMPTY_PROFILE, ...base, status, onboardedAt: base.onboardedAt || Date.now() };
}

export function profileSummary(profile) {
  const status = profile?.status || {};
  const passed = allCourses.filter(c => status[c.id] === 'passed');
  const owed = allCourses.filter(c => status[c.id] === 'owed');
  const pending = allCourses.filter(c => status[c.id] === 'pending');
  const outstanding = [...owed, ...pending];
  return {
    passedCount: passed.length,
    passedEcts: passed.reduce((s, c) => s + c.ects, 0),

    owedCount: outstanding.length,
    owedEcts: outstanding.reduce((s, c) => s + c.ects, 0),
    pendingCount: pending.length,
    pendingEcts: pending.reduce((s, c) => s + c.ects, 0),
    isEmpty: passed.length === 0 && outstanding.length === 0
  };
}
