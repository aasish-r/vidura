import { defineConfig } from '@playwright/test';
import type { Ear } from '../errors.ts';

/** The version that is online beside the one that is to go online: README.md. One test at a time, because they share a server and move it from the one version to the other. */
if (!process.env.OLD) throw new Error('OLD=<a folder with the version that is online, built>. README.md says how.');
export default defineConfig<{ ear: Ear }>({
  testDir: '.', outputDir: `../../test-results/two${process.env.WORLD ?? ''}`, workers: 1, fullyParallel: false, forbidOnly: true, retries: 0, timeout: 240_000, reporter: [['list']],
  projects: [{ name: 'chromium', use: { browserName: 'chromium', trace: 'retain-on-failure', ear: 'nobody' } }],
  webServer: { command: 'node e2e/world/world.mjs', cwd: '../..', url: `http://localhost:${Number(process.env.WORLD ?? 4170) + 10}/ready`, reuseExistingServer: false, stdout: 'ignore' },
});
