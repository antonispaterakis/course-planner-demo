import test from 'node:test';
import assert from 'node:assert/strict';
import { allCourses, canDeclareIn, INTERNSHIP_ID, SPEC_TARGET, THESIS_ID } from '../src/data/courses.js';
import { computeDegreeEctsSummary, computeMissing } from '../src/lib/requirements.js';

test('fictional catalog has unique IDs and its graduation targets reconcile', () => {
  assert.equal(new Set(allCourses.map(course => course.id)).size, allCourses.length);
  assert.ok(allCourses.every(course => /^DEMO-\d{3}$/.test(course.id)));
  const core = allCourses.filter(course => course.type === 'core' && course.id !== THESIS_ID);
  const optional = allCourses.filter(course => [THESIS_ID, INTERNSHIP_ID].includes(course.id));

  const baseline = computeDegreeEctsSummary(core);
  assert.equal(baseline.fixedCoreEcts, baseline.totalPlannedEcts);
  assert.equal(baseline.ectsGap, 96);

  const withOptional = computeDegreeEctsSummary([...core, ...optional]);
  assert.equal(withOptional.totalPlannedEcts, 174);
  assert.equal(withOptional.requiredElectiveEcts, 66);
  assert.equal(withOptional.ectsGap, 66);
});

test('course placement respects the term and autofill can satisfy a specialization', () => {
  const suggestions = computeMissing([], [], ['S1']);
  assert.equal(suggestions.picks.length, SPEC_TARGET);
  assert.equal(suggestions.shortfall.length, 0);
  const course = suggestions.picks[0].course;
  assert.ok(canDeclareIn(course, course.defaultSemester));
  assert.equal(canDeclareIn(course, course.defaultSemester + 1), false);
});
