// Tests that need Cloudflare's own runtime. `npm run test:workers`.
import { cloudflareTest } from '@cloudflare/vitest-plugin';
import { defineConfig, defineProject } from 'vitest/config';

// Google's part is played here: a key made for this one run, whose open half is all the vault gets when it asks for Google's keys. It reaches nothing else outside.
const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) }, true, ['sign', 'verify']);
const [secret, open] = await Promise.all([pair.privateKey, pair.publicKey].map((k) => crypto.subtle.exportKey('jwk', k)));
const google = (req: { url: string }) => (req.url === 'https://www.googleapis.com/oauth2/v3/certs' ? Response.json({ keys: [{ kid: 'test', kty: 'RSA', n: open.n, e: open.e }] }, { headers: { 'cache-control': 'public, max-age=20000' } }) : new Response(null, { status: 404 }));

// Made for the tests and used nowhere else.
const bindings = {
  GOOGLE_CLIENT: 'a-client-that-only-the-tests-use.apps.googleusercontent.com', GOOGLE_SECRET: JSON.stringify(secret),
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
  plugins: [cloudflareTest({ wrangler: { configPath: './wrangler.jsonc' }, miniflare: { bindings: { ...bindings, ...vars }, outboundService: google as never, ...more } })],
  test: { name, include },
});

export default defineConfig({
  test: {
    projects: [
      vault('vault', ['test/{vault,rules,suite,sync,change,people}.workerd.test.ts']),
      vault('vault on R2', ['test/{r2,suite,vault}.workerd.test.ts'], { r2Buckets: ['BUCKET'] }, { FILES: 'r2' }),
      vault('vault, after the move', ['test/move.workerd.test.ts'], {}, { APP_HOST: 'vidura.day', ALSO_HOSTS: 'vidura-app.pages.dev' }),
      relay('relay', ['test/{relay,sums,tally}.workerd.test.ts'], { MODEL_KEY: 'a model key that only the tests use' }),
      relay('relay without a key', ['test/resting.workerd.test.ts'], {}),
    ],
  },
});
