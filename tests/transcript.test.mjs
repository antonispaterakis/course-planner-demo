import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseTranscript, parseTranscriptFile, toProfileRows } from '../src/lib/transcriptParser.js';
import { profileFromTranscript, profileSummary } from '../src/lib/studentProfile.js';

for (const extension of ['csv', 'xlsx']) {
  test(`imports the synthetic ${extension.toUpperCase()} through the file adapter`, async () => {
    const source = new URL(`../examples/synthetic-transcript.${extension}`, import.meta.url);
    const file = new File([await readFile(source)], `synthetic-transcript.${extension}`);
    const result = await parseTranscriptFile(file);

    assert.equal(result.error, null);
    assert.deepEqual(result.matched.map(({ id, grade }) => [id, grade]), [
      ['DEMO-101', 8.2], ['DEMO-102', 6.4], ['DEMO-103', null], ['DEMO-104', 3.8]
    ]);
    const profile = profileFromTranscript(toProfileRows(result));
    assert.deepEqual(profile.status, {
      'DEMO-101': 'passed', 'DEMO-102': 'passed', 'DEMO-103': 'pending', 'DEMO-104': 'owed'
    });
    assert.equal(profileSummary(profile).passedEcts, 12);
    assert.equal(result.owedCount, 2);
    assert.equal(result.pendingCount, 1);
  });
}

test('rejects missing headers and matches only the demo catalog', () => {
  const encode = text => new TextEncoder().encode(text);
  assert.equal(parseTranscript(encode('id,grade\nPLACEHOLDER,6')).error, 'no_header');
  const result = parseTranscript(encode('course_id,grade,status\nDEMO-999,7,passed\nDEMO-101,9,passed'));
  assert.equal(result.passedEcts, 6);
  assert.deepEqual(result.unmatched, [{ id: 'DEMO-999' }]);
});
