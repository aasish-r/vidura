import { defineConfig } from '@playwright/test';

/** The whole way, against our own server code. One test at a time: they share a server, and some of them put it back to an earlier day.
 *  Chromium has a made-up authenticator, so it walks every way. WebKit on Linux has no passkeys at all, and shows what a person meets there. */
const use = { viewport: { width: 390, height: 844 }, locale: 'en-IN', timezoneId: 'Asia/Kolkata', reducedMotion: 'reduce', serviceWorkers: 'block', trace: 'retain-on-failure' } as const;
export default defineConfig({
  testDir: '.', testIgnore: /google|groups/, grep: /a1 |a3 |b1 |b2 |e3 |private window|one question at a time|before there is a key|for the minutes|somebody at an open|a stop that came|a new key on paper|a device that came in with a key|somebody came in with the new|a passkey beside|about use|forget everything|a picture handed|somebody new with|a page that may ring|an invite is used/, outputDir: `../../test-results${process.env.WORLD ? `/${process.env.WORLD}` : ''}`, workers: 1, fullyParallel: false, forbidOnly: true, retries: 0, timeout: 120_000, reporter: [['list']],
  projects: [{ name: 'chromium', use: { ...use, browserName: 'chromium' } }, { name: 'webkit', grep: /@anywhere/, testIgnore: /ways/, use: { ...use, browserName: 'webkit' } }],
  webServer: { command: 'node e2e/world/world.mjs', cwd: '../..', url: `http://localhost:${Number(process.env.WORLD ?? 4170) + 10}/ready`, reuseExistingServer: false, stdout: 'ignore' },
});
