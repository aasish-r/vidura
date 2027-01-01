// The page on privacy is the same for everybody and knows no switch. So whoever turns memories on (docs/decisions/263) has to write them there first.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { along } from '@vidura/assistant/jobs';

test('the page on privacy speaks of memories that go along exactly when they do', () => { assert.equal(/tag Memory/.test(readFileSync(new URL('../privacy.html', import.meta.url), 'utf8')), along.on); });
