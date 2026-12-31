// To whom the phone app is offered, as far as a browser says what it is.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { machine } from '../src/phone-app.ts';

test('an Android phone, a computer, and an iPhone or an iPad, for which there is no app', () => {
  const is = (userAgent: string, maxTouchPoints = 0) => machine({ userAgent, maxTouchPoints });
  assert.equal(is('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Mobile Safari/537.36', 5), 'phone');
  assert.equal(is('Mozilla/5.0 (Android 16; Mobile; rv:148.0) Gecko/148.0 Firefox/148.0', 5), 'phone');
  for (const x of ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15']) assert.equal(is(x, 5), 'none');
  assert.equal(is('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15'), 'computer');
  assert.equal(is('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36', 10), 'computer');
});
