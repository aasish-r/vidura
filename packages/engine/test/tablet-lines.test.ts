// A name in the letters of India is the same name.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fold } from '@vidura/core';

test('a name in the letters of Tamil and Malayalam is found as the one in Latin letters', () => { assert.deepEqual(['മെറ്റ്ഫോർമിൻ', 'Metformin'].map(fold), ['metformi', 'metformi']); });
