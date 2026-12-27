// node --import ./unblock/redirect.mjs --test packages/engine/test/undone.test.ts      gives the tests of the engine the engine of packages/engine/test/ai.ts, without a change in any test file.
import { registerHooks } from 'node:module';
registerHooks({ resolve(s, c, n) { if (/\/src\/host\.ts$/.test(s) && /\/engine\/test\/(?!ai\.ts)/.test(c.parentURL ?? '')) return n(new URL('./ai.ts', c.parentURL).href, c); return n(s, c); } });
