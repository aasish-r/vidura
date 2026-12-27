// node packages/engine/tools/first-say.ts [rounds]   What the very first sentence after an opening costs, with 20,000 records and no browser: every rule meets its first words then. About ten seconds.
// Machines differ, so it is judged beside a work that never changes, in turn with it, each in a process of its own; the middle counts. What a person waits for is measured by `npm run speed` (docs/decisions/073).
// On 25 December 2026 two joins made it a third slower, and it was found in the evening by the limit of the whole opening. This shows it at the join.
import { execFileSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';

/** Folding words and looking for them with long expressions, which is what a first sentence is made of. Do not change it: figures are compared across days. */
function fixed(): number {
  const word = (i: number) => `w${((i * 7919) % 100_003).toString(36)}`, t = performance.now(); let n = 0; const text = Array.from({ length: 400 }, (_, i) => word(i * 3)).join(' ');
  for (let i = 0; i < 12; i++) n += [...text.matchAll(new RegExp(`(?<![\\p{L}])(?:${Array.from({ length: 150 }, (_, k) => `${word(i * 150 + k)}\\p{L}{0,3}`).join('|')})`, 'giu'))].length;
  const all = new Map<string, number>(); for (let i = 0; i < 60_000; i++) all.set(word(i).normalize('NFD').toLowerCase(), i); if (n + all.size < 1) throw new Error('nothing was done'); return performance.now() - t;
}
async function first(): Promise<number> {
  const { createEngine } = await import('../src/host.ts'), { longLife, NOW } = await import('./life.ts');
  const e = createEngine({ rules: true, clock: () => NOW, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', me: 'meera' }); e.store.join(longLife(20_000).snapshot());
  await e.run({ do: 'connect', source: 'model', on: false }); e.tick(); await e.idle(); const t = performance.now(), said = await e.say('Lunch 400'), ms = performance.now() - t; if (said.state === 'reading') throw new Error('it was not read'); return ms;
}
if (process.argv[2] === '--one') { console.log(await (process.argv[3] === 'fixed' ? fixed() : first())); process.exit(0); }
const rounds = +(process.argv[2] ?? 5), one = (what: string) => Number(execFileSync(process.execPath, [import.meta.filename, '--one', what], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })), up = (a: number, b: number) => a - b;
const pairs = Array.from({ length: rounds }, () => [one('say'), one('fixed')]), say = pairs.map((p) => p[0]).sort(up), beside = pairs.map((p) => p[1]).sort(up), m = rounds >> 1;
console.log(`The first sentence: ${Math.round(say[m])} ms, the middle of ${rounds} (${Math.round(say[0])} to ${Math.round(say[rounds - 1])}). The fixed work: ${Math.round(beside[m])} ms, so ${(say[m] / beside[m]).toFixed(2)} times as long`);
