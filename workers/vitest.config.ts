// Tests that need Cloudflare's own runtime. `npm run test:workers`.
import { cloudflareTest } from '@cloudflare/vitest-plugin';
import { defineConfig, defineProject } from 'vitest/config';

/** What falls here falls by what it finds and not by the clock. A machine of GitHub's was five times slower on 1 January 2027, and seventeen tests ran out of their five seconds. */
const PATIENT = 60_000;
// Made for the tests and used nowhere else.
const bindings = {
  ID_KEY: 'AQIDBAUGBwgJCgsMDQ4PEBESExQVFhcYGRobHB0eHyA', TICKET_KEY: 'a ticket key that only the tests use', OWNER_KEY: 'an owner key that only the tests use', USE_STEPS: '{"read":1,"words":1,"paper":1,"at":[1,100,200]}', COUNT_KEY: 'a counting key that only the tests use',
  VAPID: '{"kty":"EC","crv":"P-256","x":"axfR8uEsQkf4vOblY6RA8ncDfYEt6zOg9KE5RdiYwpY","y":"T-NC4v4af5uO5-tKfA-eFivOM1drMV7Oy7ZAaDe_UfU","d":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAE"}',
};
/** Stands in for the vault's Worker, which the relay asks for the totals of a month. A test says what they are: `PEOPLE.set(...)`; `null`: it does not answer. And for whether somebody may still ask: `say('yes' | 'no' | 'away')`, and `heard()` is what it was asked. */
const door = { name: 'vidura-vault', modules: true, compatibilityDate: '2026-12-01', script: `import { WorkerEntrypoint } from 'cloudflare:workers'; let months = [], says = 'yes', asked = [];
export class People extends WorkerEntrypoint { months() { if (!months) throw new Error('away'); return months; } set(m) { months = m; }
  mayAsk(way, worst) { if (says === 'away') throw new Error('away'); asked.push(['may', way.length, worst]); return says; } back(way, day, units) { asked.push(['back', way.length, day, units]); } say(s) { says = s; asked = []; } heard() { return asked; } }
export default { fetch: () => new Response(null, { status: 404 }) };` };
const relay = (name: string, include: string[], vars: object) => defineProject({
  root: `${import.meta.dirname}/relay`,
  plugins: [cloudflareTest({ wrangler: { configPath: './wrangler.jsonc' }, miniflare: { // The common limit is a number here, or its tests would prove nothing. As it goes online there is none, and share.workerd.test.ts plays that.
    bindings: { TICKET_KEY: bindings.TICKET_KEY, COUNT_KEY: 'a counting key that only the tests use', DAY_DOLLARS: '2', ...vars }, workers: [door] } })],
  test: { name, include, testTimeout: PATIENT },
});
const vault = (name: string, include: string[], more: object = {}, vars: object = {}, define: Record<string, string> = {}) => defineProject({
  define,
  root: `${import.meta.dirname}/vault`,
  plugins: [cloudflareTest({ wrangler: { configPath: './wrangler.jsonc' }, miniflare: { bindings: { ...bindings, ...vars }, ...more } })],
  test: { name, include, testTimeout: PATIENT },
});

export default defineConfig({
  test: {
    projects: [
      vault('vault', ['test/{vault,rules,suite,sync,change,people,r2,open}.workerd.test.ts']),
      vault('vault, files in its own database', ['test/{suite,vault}.workerd.test.ts'], {}, { FILES: 'object' }),
      vault('vault, after the move', ['test/move.workerd.test.ts'], {}, { APP_HOST: 'vidura.day', ALSO_HOSTS: 'vidura-app.pages.dev' }),
      // What is switched off for people, switched on (docs/decisions/248).
      vault('vault, with closed phones', ['test/{vault,rules,suite,sync}.workerd.test.ts'], {}, {}, { 'globalThis.CLOSED_PHONE': 'true' }),
      relay('relay', ['test/{relay,sums,tally,share}.workerd.test.ts'], { MODEL_KEY: 'a model key that only the tests use' }),
      relay('relay without a key', ['test/resting.workerd.test.ts'], {}),
    ],
  },
});
