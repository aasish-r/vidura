// Deploy takes over the check of a commit instead of playing it again. Nothing else than that may pass for it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allGreen, JOBS, type Job, mayCount, type Run } from '../green.ts';

const SHA = '14143a192bc18278055c6ce4f05d54c877e263e4', OTHER = '8b23cf7770000000000000000000000000000000', REPO = 'asha/vidura';
const RUN: Run = { id: 1, html_url: 'https://example.com/1', path: '.github/workflows/check.yml', event: 'workflow_dispatch', status: 'completed', conclusion: 'success', head_sha: SHA, head_branch: 'main', updated_at: '2027-01-01T04:00:00Z', repository: { full_name: REPO }, head_repository: { full_name: REPO } };

test('a whole green check of exactly this commit counts, from main and from the branch made for it', () => { for (const head_branch of ['main', `six/${SHA.slice(0, 10)}`]) assert.ok(mayCount({ ...RUN, head_branch }, SHA, REPO), head_branch); });
const FALSE: [string, Partial<Run>][] = [
  ['another commit', { head_sha: OTHER }], ['another branch with the same commit', { head_branch: 'build/first' }], ['the branch of another commit', { head_branch: `six/${OTHER.slice(0, 10)}` }], ['a branch that only looks like it', { head_branch: `six/${SHA.slice(0, 10)}-2` }], ['no branch', { head_branch: null }],
  ['a pull request', { event: 'pull_request' }], ['a push', { event: 'push' }], ['a copy of somebody else', { head_repository: { full_name: 'kiran/vidura' } }], ['a copy that is gone', { head_repository: null }], ['another repository', { repository: { full_name: 'kiran/vidura' } }],
  ['another workflow', { path: '.github/workflows/web.yml' }], ['one that still runs', { status: 'in_progress', conclusion: null }], ['a red one', { conclusion: 'failure' }], ['one that was passed over', { conclusion: 'skipped' }], ['one that was stopped', { conclusion: 'cancelled' }],
];
for (const [what, how] of FALSE) test(`it does not count: ${what}`, () => assert.equal(mayCount({ ...RUN, ...how }, SHA, REPO), false));
test('a short name of a commit counts for nothing', () => { assert.equal(mayCount({ ...RUN, head_sha: SHA.slice(0, 9) }, SHA.slice(0, 9), REPO), false); assert.equal(mayCount({ ...RUN, head_sha: '' }, '', REPO), false); });

const ALL: Job[] = JOBS.map((name) => ({ name, conclusion: 'success', head_sha: SHA }));
test('every job of the check has to be green, and for this commit', () => {
  assert.ok(allGreen(ALL, SHA)); assert.equal(allGreen([], SHA), false);
  for (const j of ALL) { const rest = ALL.filter((x) => x !== j); assert.equal(allGreen(rest, SHA), false, `${j.name} is missing`); for (const how of [{ conclusion: 'skipped' }, { conclusion: 'failure' }, { conclusion: null }, { head_sha: OTHER }]) assert.equal(allGreen([...rest, { ...j, ...how }], SHA), false, `${j.name} ${JSON.stringify(how)}`); }
  assert.equal(allGreen([...ALL, { name: 'one more', conclusion: 'failure', head_sha: SHA }], SHA), false);
});
