// Every file of `npm test`. SHARD=2/5 plays the share of the second of five machines, dealt out by the time each file took (deal.ts). Each file says at the end how long it took, for times.ts.
import { spawnSync } from 'node:child_process';
import { globSync } from 'node:fs';
import path from 'node:path';
import { dealt, times } from './deal.ts';

const root = path.resolve(import.meta.dirname, '../..');
export const WHERE = ['packages/*/test/**/*.test.ts', 'workers/*/test/**/*.unit.test.ts', 'apps/*/test/**/*.test.ts', 'tools/*/test/**/*.test.ts'];
export const files = (): string[] => globSync(WHERE, { cwd: root }).map((f) => f.replaceAll('\\', '/')).sort();

if (import.meta.main) {
  const part = process.env.SHARD, mine = part ? dealt('tests', files(), part) : files(); if (!mine.length) { console.log('No test is in this share, so nothing was tested'); process.exit(1); }
  // The longest first, or the last machine processor waits for it alone at the end.
  const took = times('tests'); mine.sort((a, b) => (took[b] ?? 0) - (took[a] ?? 0));
  if (part) console.log(`${mine.length} files of ${files().length}, share ${part}`);
  const says = ['--test-reporter=spec', '--test-reporter-destination=stdout', `--test-reporter=${path.join(import.meta.dirname, 'files-took.mjs')}`, '--test-reporter-destination=stdout'];
  const { SHARD: _, ...env } = process.env; process.exit(spawnSync('node', ['--test', ...(part ? says : []), ...process.argv.slice(2), ...mine], { cwd: root, env, stdio: 'inherit' }).status ?? 1);
}
