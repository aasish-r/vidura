// node tools/safe/lives.ts [minutes]   Throws the dice about medicines and two devices until the time is up, on every processor at once.
//
// Each check throws a dozen lives, and that is enough for what goes wrong often. On 26 December one fault came in the twelfth life of one run, after it had been there for days; four hundred more lives did not meet it.
// So once a day thousands are thrown (.github/workflows/sync.yml). What fails is named with its seed: put it into `fc.assert`'s options in that test, and the same life comes again.
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import path from 'node:path';

export interface Dice { file: string; name: string; env: string; each: number }
/** The tests that throw, by a part of their name; the switch that says how many lives; and how many at a time, about a quarter of a minute of each. The first stands twice, because it asks the most: what rings. */
const RINGS: Dice = { file: 'both-said', name: 'by dice: whenever they meet', env: 'DICE', each: 20 };
export const ALL: Dice[] = [
  RINGS, { file: 'twins', name: 'dice for the medicine', env: 'RUNS', each: 40 }, { file: 'both-said', name: 'by dice: whatever is done to a day', env: 'DICE', each: 15 },
  RINGS, { file: 'undone', name: 'dice: said, taken back, brought back', env: 'RUNS', each: 30 },
];

/** What came of one throw. A test that did not run proves nothing, so it is no `ok`. */
export function came(out: string, code: number | null): 'ok' | 'failed' | 'did not run' {
  const n = (word: string) => Number(new RegExp(`^(?:#|ℹ) ${word} (\\d+)$`, 'm').exec(out)?.[1] ?? 0);
  return n('fail') || (code && n('tests')) ? 'failed' : n('pass') && code === 0 ? 'ok' : 'did not run';
}
/** What somebody needs to see it again: the seed, the life, and what was wrong with it. */
export const seen = (out: string): string => out.split('\n').filter((l) => /seed:|Counterexample|AssertionError|^\s*[+-] +\S/.test(l)).slice(0, 14).join('\n');

const root = path.resolve(import.meta.dirname, '../..');
const once = (d: Dice): Promise<{ out: string; code: number | null }> => new Promise((done) => {
  const { NODE_TEST_CONTEXT: _, ...env } = process.env, p = spawn('node', ['--test', '--test-name-pattern', d.name, `packages/engine/test/${d.file}.test.ts`], { cwd: root, env: { ...env, [d.env]: String(d.each) }, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = ''; for (const s of [p.stdout, p.stderr]) s.on('data', (x) => { out += x; }); p.on('close', (code) => done({ out, code }));
});
/** Until the time is up; what has begun then is waited for. A fault does not stop the others: there may be a second one. */
export async function lives(minutes: number, throwOne = once, say = (s: string): void => { console.log(s); }, hands = availableParallelism()): Promise<number> {
  const end = Date.now() + minutes * 60_000, n = new Map<string, number>(); let next = 0, bad = 0;
  await Promise.all(Array.from({ length: hands }, async () => { do {
    const d = ALL[next++ % ALL.length], { out, code } = await throwOne(d), what = came(out, code);
    if (what === 'ok') n.set(d.name, (n.get(d.name) ?? 0) + d.each); else { bad++; say(`${what === 'failed' ? 'FAILED ' : 'NOT RUN'} ${d.file}: ${d.name}\n${seen(out) || out.slice(-1500)}`); }
  } while (Date.now() < end); }));
  for (const [name, k] of n) say(`${k} lives went well: ${name}`); if (!n.size) say('Not one life went well'); return bad || !n.size ? 1 : 0;
}
if (process.argv[1] === import.meta.filename) process.exit(await lives(Number(process.argv[2] ?? 1)));
