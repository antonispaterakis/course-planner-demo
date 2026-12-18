import { canDeclareIn, allCourses, specializations } from '../data/courses.js';

export const CATEGORY_TAGS = [
  { id: 'Math', nameEl: 'Μαθηματικά', nameEn: 'Math', color: '#ec4899' },
  { id: 'Programming', nameEl: 'Προγραμματισμός', nameEn: 'Programming', color: '#3b82f6' },
  { id: 'AI', nameEl: 'Τεχνητή Νοημοσύνη', nameEn: 'AI & Machine Learning', color: '#22d3ee' },
  { id: 'Data', nameEl: 'Δεδομένα & Στατιστική', nameEn: 'Data & Statistics', color: '#14b8a6' },
  { id: 'Theory', nameEl: 'Θεωρία & Αλγόριθμοι', nameEn: 'Theory & Algorithms', color: '#a78bfa' },
  { id: 'Hardware', nameEl: 'Υλικό & Ενσωματωμένα', nameEn: 'Hardware & Embedded', color: '#f59e0b' },
  { id: 'Networks', nameEl: 'Δίκτυα & Επικοινωνίες', nameEn: 'Networks', color: '#8b5cf6' },
  { id: 'Security', nameEl: 'Ασφάλεια', nameEn: 'Security', color: '#ef4444' },
  { id: 'Signals', nameEl: 'Σήματα & Εικόνα', nameEn: 'Signals & Imaging', color: '#10b981' },
  { id: 'Biology', nameEl: 'Βιολογία & Γονιδιωματική', nameEn: 'Biology & Genomics', color: '#84cc16' },
  { id: 'Health', nameEl: 'Ιατρική & Συστήματα Υγείας', nameEn: 'Medicine & Health Systems', color: '#fb7185' }
];

export const POOL_ID = 'pool';
export const ELECTIVE_SEMESTERS = ['sem-5', 'sem-6', 'sem-7', 'sem-8'];

export const DISLIKE_PENALTY = 10;
export const LIKE_BONUS = 2;

export function computeCoursePenalty(course, dislikedCategories = [], likedCategories = []) {
  if (!course || !course.categories || course.categories.length === 0) return 0;
  let penalty = 0;
  course.categories.forEach(cat => {
    if (dislikedCategories.includes(cat)) {
      penalty += DISLIKE_PENALTY;
    }
    if (likedCategories.includes(cat)) {
      penalty -= LIKE_BONUS;
    }
  });
  return penalty;
}

export const MIN_SORTED_CATEGORIES = 2;

export const MAX_RECOMMENDED = 2;

export const CLOSE_GAP = 3;

export function rankSpecializations(likedCategories = [], dislikedCategories = [], options = {}) {
  const courses = options.courses || allCourses;
  const liked = (likedCategories || []).filter(Boolean);

  const disliked = (dislikedCategories || []).filter(cat => cat && !liked.includes(cat));
  const sortedCount = liked.length + disliked.length;

  const ranking = specializations.map(spec => {
    const specCourses = courses.filter(
      c => c.type === 'elective' && Array.isArray(c.specs) && c.specs.includes(spec.id)
    );

    let slots = 0;
    let likedHits = 0;
    let dislikedHits = 0;
    const likedByCat = new Map();
    const dislikedByCat = new Map();
    const fits = [];
    const clashes = [];

    specCourses.forEach(course => {
      const cats = course.categories || [];
      slots += cats.length;
      cats.forEach(cat => {
        if (liked.includes(cat)) {
          likedHits += 1;
          likedByCat.set(cat, (likedByCat.get(cat) || 0) + 1);
        } else if (disliked.includes(cat)) {
          dislikedHits += 1;
          dislikedByCat.set(cat, (dislikedByCat.get(cat) || 0) + 1);
        }
      });

      const penalty = computeCoursePenalty(course, disliked, liked);
      const entry = { id: course.id, name: course.name, ects: course.ects, penalty };
      if (penalty < 0) fits.push(entry);
      else if (penalty > 0) clashes.push(entry);
    });

    const net = likedHits - dislikedHits;
    const matchPct = slots > 0 ? Math.round(50 + (50 * net) / slots) : 50;

    const toCatList = (map) =>
      [...map.entries()]
        .map(([id, hits]) => ({ id, hits }))
        .sort((a, b) => b.hits - a.hits || a.id.localeCompare(b.id));

    return {
      id: spec.id,
      name: spec.name,
      short: spec.short,
      color: spec.color,
      matchPct,
      slots,
      likedHits,
      dislikedHits,

      coverage: slots > 0 ? (likedHits + dislikedHits) / slots : 0,
      electiveCount: specCourses.length,
      pros: toCatList(likedByCat),
      cons: toCatList(dislikedByCat),

      fitCourses: fits.sort((a, b) => a.penalty - b.penalty).slice(0, 3),
      clashCourses: clashes.sort((a, b) => b.penalty - a.penalty).slice(0, 3),
      fitCount: fits.length,
      clashCount: clashes.length
    };
  });

  ranking.sort(
    (a, b) =>
      b.matchPct - a.matchPct ||
      b.likedHits - a.likedHits ||
      a.dislikedHits - b.dislikedHits ||
      a.id.localeCompare(b.id)
  );

  const hasSignal = sortedCount >= MIN_SORTED_CATEGORIES;

  const positive = hasSignal ? ranking.filter(r => r.matchPct > 50) : [];
  const spread = ranking.length > 1 ? ranking[0].matchPct - ranking[ranking.length - 1].matchPct : 0;

  let basis = 'none';
  let recommended = [];
  if (positive.length > 0) {
    basis = 'positive';
    recommended = positive.slice(0, MAX_RECOMMENDED);
  } else if (hasSignal && spread > 0) {
    basis = 'least_bad';
    recommended = ranking.slice(0, MAX_RECOMMENDED);
  }
  const recommendedIds = recommended.map(r => r.id);
  ranking.forEach(r => {
    r.recommended = recommendedIds.includes(r.id);
  });

  const gapTop = ranking.length > 1 ? ranking[0].matchPct - ranking[1].matchPct : null;
  const cutIndex = recommended.length;
  const gapCut =
    cutIndex > 0 && cutIndex < ranking.length
      ? ranking[cutIndex - 1].matchPct - ranking[cutIndex].matchPct
      : null;

  let uncertainty = 'clear';
  let tiedIds = [];
  if (hasSignal && recommended.length > 0) {
    if (gapCut === 0 || gapTop === 0) {
      uncertainty = 'tie';
      const tieValue = gapCut === 0 ? ranking[cutIndex].matchPct : ranking[0].matchPct;
      tiedIds = ranking.filter(r => r.matchPct === tieValue).map(r => r.id);
    } else if ((gapCut !== null && gapCut < CLOSE_GAP) || (gapTop !== null && gapTop < CLOSE_GAP)) {
      uncertainty = 'close';
      tiedIds = ranking.slice(0, Math.min(ranking.length, cutIndex + 1)).map(r => r.id);
    }
  }

  let confidence = 'high';
  if (!hasSignal || basis === 'none') confidence = 'none';
  else if (basis === 'least_bad' || sortedCount < 4 || (ranking[0] && ranking[0].coverage < 0.2)) {
    confidence = 'low';
  } else if (uncertainty !== 'clear') confidence = 'medium';

  return {
    hasSignal,

    reason: sortedCount === 0 ? 'empty' : hasSignal ? null : 'few',
    sortedCount,
    minRequired: MIN_SORTED_CATEGORIES,
    liked,
    disliked,
    ranking,
    basis,
    recommendedIds,
    uncertainty,
    tiedIds,
    gapTop,
    gapCut,
    confidence
  };
}

export function optimizePlanWithPreferences({
  items,
  likedCategories = [],
  dislikedCategories = [],
  selectedSpecIds = []
}) {
  if (!dislikedCategories || dislikedCategories.length === 0) {
    return {
      updatedItems: items,
      changesCount: 0,
      smartSwapProposal: null,
      removedDislikedCount: 0
    };
  }

  const newItems = {};
  Object.keys(items).forEach(k => {
    newItems[k] = [...items[k]];
  });

  let smartSwapProposal = null;
  let removedDislikedCount = 0;

  ELECTIVE_SEMESTERS.forEach(semKey => {
    const semNum = parseInt(semKey.replace('sem-', ''), 10);
    const coursesInSem = newItems[semKey] || [];

    const dislikedInSem = coursesInSem.filter(c =>
      c.type === 'elective' &&
      c.categories &&
      c.categories.some(cat => dislikedCategories.includes(cat))
    );

    dislikedInSem.forEach(dislikedCourse => {

      const candidates = (newItems[POOL_ID] || []).filter(c => {
        if (c.type !== 'elective' || c.id === dislikedCourse.id) return false;
        if (!canDeclareIn(c, semNum)) return false;
        const penalty = computeCoursePenalty(c, dislikedCategories, likedCategories);
        return penalty <= 0;
      });

      candidates.sort((a, b) => {
        const specMatchesA = (a.specs || []).filter(s => selectedSpecIds.includes(s)).length;
        const specMatchesB = (b.specs || []).filter(s => selectedSpecIds.includes(s)).length;
        if (specMatchesB !== specMatchesA) return specMatchesB - specMatchesA;
        const penA = computeCoursePenalty(a, dislikedCategories, likedCategories);
        const penB = computeCoursePenalty(b, dislikedCategories, likedCategories);
        return penA - penB;
      });

      if (candidates.length > 0) {

        const sameEctsCandidate = candidates.find(c => c.ects === dislikedCourse.ects);
        if (sameEctsCandidate) {

          newItems[semKey] = newItems[semKey].filter(c => c.id !== dislikedCourse.id);

          newItems[POOL_ID] = newItems[POOL_ID].filter(c => c.id !== sameEctsCandidate.id);

          newItems[semKey].push(sameEctsCandidate);

          newItems[POOL_ID].push(dislikedCourse);
          removedDislikedCount++;
        } else if (candidates.length >= 2 && !smartSwapProposal) {

          const courseA = candidates[0];
          const courseB = candidates[1];

          const proposedState = {};
          Object.keys(newItems).forEach(k => { proposedState[k] = [...newItems[k]]; });

          proposedState[semKey] = proposedState[semKey].filter(c => c.id !== dislikedCourse.id);
          proposedState[POOL_ID] = proposedState[POOL_ID].filter(c => c.id !== courseA.id && c.id !== courseB.id);

          proposedState[semKey].push(courseA);
          proposedState[semKey].push(courseB);
          proposedState[POOL_ID].push(dislikedCourse);

          const matchedCat = dislikedCourse.categories.find(cat => dislikedCategories.includes(cat)) || dislikedCategories[0];

          smartSwapProposal = {
            dislikedCategory: matchedCat,
            dislikedCourse,
            replacementCourses: [courseA, courseB],
            proposedItems: proposedState,
            netCourseCountDelta: 1
          };
        }
      }
    });
  });

  return {
    updatedItems: newItems,
    changesCount: removedDislikedCount,
    smartSwapProposal,
    removedDislikedCount
  };
}
