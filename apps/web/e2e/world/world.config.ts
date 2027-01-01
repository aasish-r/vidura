import { defineConfig } from '@playwright/test';
import type { Ear } from '../errors.ts';

/** The whole way, against our own server code. One test at a time: they share a server, and some of them put it back to an earlier day.
 *  Chromium has a made-up authenticator, so it walks every way. WebKit on Linux has no passkeys at all, and shows what a person meets there. */
const use = { viewport: { width: 390, height: 844 }, locale: 'en-IN', timezoneId: 'Asia/Kolkata', reducedMotion: 'reduce', serviceWorkers: 'block', trace: 'retain-on-failure', actionTimeout: 60_000, ear: 'nobody', hour: 'as it is' } as const;
export default defineConfig<{ ear: Ear; hour: 'by day' | 'as it is' }>({
  // Links that wait for a day are off as it goes online. DAY_LINK=on, for the build and for this, plays the walk about them and no other.
  ...(process.env.DAY_LINK === 'on' ? { testMatch: /groups-day\.spec\.ts$/ } : { testIgnore: /groups-day\.spec\.ts$/ }),
  testDir: '.', outputDir: `../../test-results${process.env.WORLD ? `/${process.env.WORLD}` : ''}`, workers: 1, fullyParallel: false, forbidOnly: true, retries: 0, timeout: 120_000, reporter: [['list']],
  projects: [{ name: 'chromium', use: { ...use, browserName: 'chromium' } }, { name: 'webkit', grep: /@anywhere/, testIgnore: [/ways/, ...(process.env.DAY_LINK === 'on' ? [] : [/groups-day\.spec\.ts$/])], use: { ...use, browserName: 'webkit' } }],
  webServer: { command: 'node e2e/world/world.mjs', cwd: '../..', url: `http://localhost:${Number(process.env.WORLD ?? 4170) + 10}/ready`, reuseExistingServer: false, stdout: 'ignore' },
});
