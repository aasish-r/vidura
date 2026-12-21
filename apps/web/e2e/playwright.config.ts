import { defineConfig, type Project } from '@playwright/test';

/** Four ways to look at every screen, in two browsers. `large` is text at 200%. */
export type Look = 'light' | 'dark' | 'large' | 'laptop';
const LOOKS: Record<Look, Project['use']> = {
  light: { viewport: { width: 390, height: 844 }, colorScheme: 'light', hasTouch: true },
  dark: { viewport: { width: 390, height: 844 }, colorScheme: 'dark', hasTouch: true },
  large: { viewport: { width: 390, height: 844 }, colorScheme: 'light', hasTouch: true },
  laptop: { viewport: { width: 1360, height: 900 }, colorScheme: 'light' },
};

export default defineConfig<object, { look: Look }>({
  testDir: '.',
  outputDir: '../test-results',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4173', locale: 'en-IN', timezoneId: 'Asia/Kolkata', reducedMotion: 'reduce', trace: 'retain-on-failure' },
  projects: (['chromium', 'webkit'] as const).flatMap((browserName) => (Object.keys(LOOKS) as Look[]).map((look) => ({ name: `${browserName}-${look}`, use: { ...LOOKS[look], browserName, look } }))),
  webServer: { command: 'npx vite preview --port 4173 --strictPort', cwd: '..', url: 'http://localhost:4173', reuseExistingServer: false },
});
