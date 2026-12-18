import { allCourses, specializations, SPEC_TARGET, THESIS_ID, INTERNSHIP_ID } from '../data/courses.js';

export const targetSpecs = (selectedSpecIds = []) =>
  specializations.filter(s => selectedSpecIds.includes(s.id));

export function computeMissing(planned = [], available = [], selectedSpecIds = null) {
  const targets = specializations.filter(
    s => Array.isArray(selectedSpecIds) && selectedSpecIds.includes(s.id)
  );

  const safePlanned = Array.isArray(planned) ? planned.filter(Boolean) : [];
  const safeAvailable = Array.isArray(available) ? available.filter(Boolean) : [];

  const need = {};
  const progress = targets.map(spec => {
    const have = safePlanned.filter(c => c.specs && c.specs.includes(spec.id)).length;
    need[spec.id] = Math.max(0, SPEC_TARGET - have);
    return { ...spec, have, missing: need[spec.id] };
  });

  const candidateMap = new Map();
  safeAvailable.forEach(c => candidateMap.set(c.id, c));
  allCourses
    .filter(c => c.type === 'elective' && !safePlanned.some(p => p.id === c.id))
    .forEach(c => {
      if (!candidateMap.has(c.id)) candidateMap.set(c.id, c);
    });

  const pool = Array.from(candidateMap.values());
  const picks = [];

  while (targets.some(s => need[s.id] > 0)) {
    let best = null;
    let bestScore = 0;

    for (const c of pool) {
      if (!c.specs) continue;
      const covers = targets.filter(s => need[s.id] > 0 && c.specs.includes(s.id));
      if (covers.length > bestScore) {
        bestScore = covers.length;
        best = { course: c, covers };
      }
    }

    if (!best) break;

    picks.push(best);
    best.covers.forEach(s => { need[s.id] -= 1; });
    pool.splice(pool.indexOf(best.course), 1);
  }

  const shortfall = targets
    .filter(s => need[s.id] > 0)
    .map(s => ({ ...s, remaining: need[s.id] }));

  return { progress, picks, shortfall, done: picks.length === 0 && shortfall.length === 0 };
}

const TOTAL_GRADUATION_ECTS = 240;
const FIXED_CORE_ECTS = allCourses
  .filter(course => course.type === 'core' && course.id !== THESIS_ID)
  .reduce((total, course) => total + course.ects, 0);

export function computeDegreeEctsSummary(coursesInPlan = []) {

  const hasThesis = coursesInPlan.some(c => c.id === THESIS_ID);
  const hasInternship = coursesInPlan.some(c => c.id === INTERNSHIP_ID);

  const thesisEcts = hasThesis ? 20 : 0;
  const internshipEcts = hasInternship ? 10 : 0;

  const totalPlannedEcts = coursesInPlan.reduce((sum, c) => sum + (c.ects || 0), 0);
  const ectsGap = Math.max(0, TOTAL_GRADUATION_ECTS - totalPlannedEcts);

  const requiredElectiveEcts = Math.max(0, TOTAL_GRADUATION_ECTS - FIXED_CORE_ECTS - thesisEcts - internshipEcts);

  const thesisGapEcts = hasThesis ? 0 : 20;

  return {
    totalGraduationEcts: TOTAL_GRADUATION_ECTS,
    fixedCoreEcts: FIXED_CORE_ECTS,
    hasThesis,
    hasInternship,
    thesisEcts,
    internshipEcts,
    totalPlannedEcts,
    ectsGap,
    requiredElectiveEcts,
    thesisGapEcts,
    extraElectiveCoursesNeeded: Math.ceil(thesisGapEcts / 5)
  };
}
