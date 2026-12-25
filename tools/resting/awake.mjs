// Wakes what rests (packages/core/src/resting.ts) for the tests of the resting parts: node --import ./tools/resting/awake.mjs --test ...
// No file is changed: the constants are turned while Node loads them, as the planted faults are.
import { registerHooks } from 'node:module';

registerHooks({ load: (url, context, next) => {
  const got = next(url, context); if (!url.split('?')[0].endsWith('/packages/core/src/resting.ts')) return got;
  const source = String(got.source), awake = source.replace(/(_RESTS?) = true/g, '$1 = false'); if (awake === source) throw new Error('nothing was woken: the constants of resting.ts look different now');
  return { ...got, source: awake };
} });
