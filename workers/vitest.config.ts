// Tests that need Cloudflare's own runtime. `npm run test:workers`.
import { cloudflareTest } from '@cloudflare/vitest-plugin';
import { defineConfig, defineProject } from 'vitest/config';

// Made for the tests and used nowhere else.
const bindings = {
  ID_KEY: 'AQIDBAUGBwgJCgsMDQ4PEBESExQVFhcYGRobHB0eHyA', TICKET_KEY: 'a ticket key that only the tests use', OWNER_KEY: 'an owner key that only the tests use', USE_STEPS: '{"read":1,"words":1,"paper":1,"at":[1,100,200]}', COUNT_KEY: 'a counting key that only the tests use',
  VAPID: '{"kty":"EC","crv":"P-256","x":"axfR8uEsQkf4vOblY6RA8ncDfYEt6zOg9KE5RdiYwpY","y":"T-NC4v4af5uO5-tKfA-eFivOM1drMV7Oy7ZAaDe_UfU","d":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAE"}',
};
const relay = (name: string, include: string[], vars: object) => defineProject({
  root: `${import.meta.dirname}/relay`,
  plugins: [cloudflareTest({ wrangler: { configPath: './wrangler.jsonc' }, miniflare: { bindings: { TICKET_KEY: bindings.TICKET_KEY, COUNT_KEY: 'a counting key that only the tests use', ...vars } } })],
  test: { name, include },
});
const vault = (name: string, include: string[], more: object = {}, vars: object = {}) => defineProject({
  root: `${import.meta.dirname}/vault`,
  plugins: [cloudflareTest({ wrangler: { configPath: './wrangler.jsonc' }, miniflare: { bindings: { ...bindings, ...vars }, ...more } })],
  test: { name, include },
});

export default defineConfig({
  test: {
    projects: [
      vault('vault', ['test/{vault,rules,suite,sync,change,people,r2}.workerd.test.ts']),
      vault('vault, files in its own database', ['test/{suite,vault}.workerd.test.ts'], {}, { FILES: 'object' }),
      vault('vault, after the move', ['test/move.workerd.test.ts'], {}, { APP_HOST: 'vidura.day', ALSO_HOSTS: 'vidura-app.pages.dev' }),
      relay('relay', ['test/{relay,sums,tally}.workerd.test.ts'], { MODEL_KEY: 'a model key that only the tests use' }),
      relay('relay without a key', ['test/resting.workerd.test.ts'], {}),
    ],
  },
});
