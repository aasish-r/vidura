import { test } from 'node:test';
import assert from 'node:assert/strict';
import { noticed } from '../noticed.ts';

/** What Playwright says of one test that failed, for this reason. */
const page = (...why: string[]) => `Running 1 test using 1 worker\n\n  ✘  1 a.spec.ts:5:1 › a test (6.1s)\n\n\n  1) a.spec.ts:5:1 › a test ─────\n\n${why.map((w) => `    ${w}\n`).join('\n')}\n    > 5 | test('a test', () => { throw new Error('no'); });\n\n    Error Context: test-results/a/error-context.md\n\n  1 failed\n    a.spec.ts:5:1 › a test\n`;
const of = (...why: string[]) => noticed(false, page(...why), /\d+ failed/);

test('a page on which something is wrong is noticed, also when something was waited for and never came', () => {
  for (const why of ['Error: expect(locator).toBeVisible() failed', 'Error: no error that nobody caught', 'TimeoutError: locator.click: Timeout 30000ms exceeded.', "Error: page.evaluate: TypeError: Cannot read properties of null (reading 'x')", 'Error: a minute, and nothing came']) assert.deepEqual(of(why), { is: 'noticed', why });
  assert.equal(of('Test timeout of 60000ms exceeded.', 'Error: expect(locator).toBeVisible() failed\n\n    Locator: getByText(\'y\')\n    Error: element(s) not found').is, 'noticed', 'an expectation failed as the time ended');
  assert.equal(noticed(false, page('\x1b[31mError: expect(received).toBe(expected)\x1b[39m'), /\d+ failed/).is, 'noticed', 'in colours');
});
test('a test that ran out of time, a crash and a browser that no longer answers are no notice', () => {
  for (const why of [['Test timeout of 60000ms exceeded.', 'Error: locator.click: Test timeout of 60000ms exceeded.'], ['Test timeout of 60000ms exceeded while running "afterEach" hook.'], ['Error: page.evaluate: Target crashed'], ['Error: page.click: Target page, context or browser has been closed'], ['Error: page.screenshot: Protocol error (Page.captureScreenshot): Unable to capture screenshot'], ['Error: TypeError: fetch failed'], ['Error: worker process exited unexpectedly (code=null, signal=SIGKILL)'], []]) assert.equal(of(...why).is, 'fell', why.join());
});
test('no failed test is no notice, and what an app says to the console is no reason', () => {
  assert.equal(noticed(true, '1 passed', /\d+ failed/).is, 'passed'); assert.equal(noticed(false, 'Error: No tests found', /\d+ failed/).is, 'passed');
  assert.equal(noticed(false, `Error: said by a server\n${page('Test timeout of 60000ms exceeded.')}`, /\d+ failed/).is, 'fell');
});
test('the same for the tests of the servers and for those of Node', () => {
  const server = (why: string) => noticed(false, `stderr: Error: said by a server\n\n⎯⎯⎯ Failed Tests 1 ⎯⎯⎯\n\n FAIL  |vault| a.test.ts > a test\n${why}\n ❯ a.test.ts:5:1\n\n      Tests  1 failed | 30 skipped (31)\n`, /Tests\s+\d+ failed/).is;
  assert.equal(server('AssertionError: expected 1 to be 2 // Object.is equality'), 'noticed'); assert.equal(server('Error: Test timed out in 5000ms.\nIf this is a long-running test, pass a timeout value'), 'fell');
  const node = (why: string) => noticed(false, `✖ a (1ms)\nℹ fail 1\n\n✖ failing tests:\n\ntest at a.test.ts:1:1\n✖ a (1ms)\n  ${why}\n`, /^ℹ (?:fail|cancelled) [1-9]/m).is;
  assert.equal(node('AssertionError [ERR_ASSERTION]: 1 == 2'), 'noticed'); assert.equal(node("'test timed out after 100ms'"), 'fell'); assert.equal(node("'test failed'"), 'fell', 'a file that could not even be read');
});
