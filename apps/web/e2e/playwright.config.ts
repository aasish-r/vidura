import { defineConfig, type Project } from '@playwright/test';
import { PORT, SITE } from './port.ts';

/** Ways to look at every screen, in two browsers. `large` is text at 200% as a browser does it: the root size grows, and
 *  spacing in rem with it. `zoomed` is 200% as Android's web view does it: the words grow and nothing else.
 *  Only Chromium does that. `narrow` is the width of many Android phones, 30 px less than the drawings. */
export type Look = 'light' | 'dark' | 'large' | 'zoomed' | 'narrow' | 'laptop';
const LOOKS: Record<Look, Project['use']> = {
  light: { viewport: { width: 390, height: 844 }, colorScheme: 'light', hasTouch: true },
  dark: { viewport: { width: 390, height: 844 }, colorScheme: 'dark', hasTouch: true },
  large: { viewport: { width: 390, height: 844 }, colorScheme: 'light', hasTouch: true },
  zoomed: { viewport: { width: 390, height: 844 }, colorScheme: 'light', hasTouch: true, isMobile: true },
  narrow: { viewport: { width: 360, height: 740 }, colorScheme: 'light', hasTouch: true },
  laptop: { viewport: { width: 1360, height: 900 }, colorScheme: 'light' },
};

export default defineConfig<object, { look: Look }>({
  testDir: '.', testIgnore: ['world/**', 'two/**'],                // those need the server too: world/world.config.ts, two/README.md
  outputDir: '../test-results',
  globalSetup: './built.ts',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  timeout: 60_000,                 // some wait half a minute for what the app itself does only then
  reporter: [['list']],
  use: { baseURL: SITE, locale: 'en-IN', timezoneId: 'Asia/Kolkata', reducedMotion: 'reduce', serviceWorkers: 'block', trace: 'retain-on-failure', actionTimeout: 30_000 },       // a button that never comes ends its own wait, and not the whole test: see tools/safe/noticed.ts
  projects: (['chromium', 'webkit'] as const).flatMap((browserName) => (Object.keys(LOOKS) as Look[]).filter((look) => (look !== 'zoomed' && look !== 'narrow') || browserName === 'chromium').map((look) => ({ name: `${browserName}-${look}`, use: { ...LOOKS[look], browserName, look } }))),
  // Vite's own lock takes a server that was stopped a moment ago for one that still runs. The port, which is strict, tells the truth.
  webServer: { command: `npx vite preview --port ${PORT} --strictPort --bypass-lock`, cwd: '..', url: SITE, reuseExistingServer: false },
});
