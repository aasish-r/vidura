import { defineConfig } from '@playwright/test';

/** The whole way, against our own server code. One test at a time: they share a server, and some of them put it back to an earlier day.
 *  Chromium has a made-up authenticator, so it walks every way. WebKit on Linux has no passkeys at all, and shows what a person meets there. */
const use = { viewport: { width: 390, height: 844 }, locale: 'en-IN', timezoneId: 'Asia/Kolkata', reducedMotion: 'reduce', serviceWorkers: 'block', trace: 'retain-on-failure' } as const;
export default defineConfig({
  testDir: '.', grep: /from an empty app: a group|with two groups|whoever leaves the page of an invite|records from before Google stay: whoever|key on paper: shown/, repeatEach: 2, outputDir: `../../test-results${process.env.WORLD ? `/${process.env.WORLD}` : ''}`, workers: 1, fullyParallel: false, forbidOnly: true, retries: 0, timeout: 120_000, reporter: [['list']],
  projects: [{ name: 'chromium', use: { ...use, browserName: 'chromium' } }, { name: 'webkit', grep: /@anywhere/, testIgnore: /ways/, use: { ...use, browserName: 'webkit' } }],
  webServer: { command: 'node e2e/world/world.mjs', cwd: '../..', url: `http://localhost:${Number(process.env.WORLD ?? 4170) + 10}/ready`, reuseExistingServer: false, stdout: 'ignore' },
});
