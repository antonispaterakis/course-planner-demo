import { readXlsx, readCsv } from './xlsxReader.js';
import { allCourses } from '../data/courses.js';

const requiredColumns = ['course_id', 'grade', 'status'];
const validStatuses = new Set(['passed', 'pending', 'owed']);
const cellText = value => String(value ?? '').trim();
const failure = error => ({ error, rows: [] });

export function parseTranscript(buffer) {
  let sheet;
  try {
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    const isWorkbook = bytes[0] === 0x50 && bytes[1] === 0x4b;
    sheet = isWorkbook ? readXlsx(bytes) : readCsv(new TextDecoder().decode(bytes));
  } catch {
    return failure('unreadable');
  }

  const header = sheet[0]?.map(cellText) ?? [];
  const [idColumn, gradeColumn, statusColumn] = requiredColumns.map(column => header.indexOf(column));
  if ([idColumn, gradeColumn, statusColumn].includes(-1)) return failure('no_header');

  const catalog = new Map(allCourses.map(course => [course.id, course]));
  const matchedById = new Map();
  const unmatched = [];
  for (const row of sheet.slice(1)) {
    const id = cellText(row[idColumn]);
    if (!/^DEMO-\d{3}$/.test(id)) continue;

    const status = cellText(row[statusColumn]).toLowerCase();
    const gradeText = cellText(row[gradeColumn]);
    const grade = gradeText ? Number(gradeText) : null;
    if (!validStatuses.has(status) || (grade !== null && (!Number.isFinite(grade) || grade < 0 || grade > 10))) {
      continue;
    }

    const course = catalog.get(id);
    if (!course) {
      unmatched.push({ id });
      continue;
    }
    matchedById.set(id, {
      id,
      name: course.name,
      passed: status === 'passed',
      pending: status === 'pending',
      grade,
      ects: course.ects
    });
  }

  const matched = [...matchedById.values()];
  if (!matched.length) return failure('no_courses');

  const passed = matched.filter(row => row.passed);
  return {
    error: null,
    rows: matched,
    matched,
    unmatched,
    passedCount: passed.length,
    pendingCount: matched.filter(row => row.pending).length,
    owedCount: matched.length - passed.length,
    passedEcts: passed.reduce((total, row) => total + row.ects, 0)
  };
}

export const toProfileRows = result =>
  result.matched.map(({ id, passed, pending }) => ({ id, passed, pending }));

export async function parseTranscriptFile(file) {
  try {
    return parseTranscript(await file.arrayBuffer());
  } catch {
    return failure('unreadable');
  }
}
