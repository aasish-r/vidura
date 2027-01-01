// Every quick rule at once: `npm run quick`, and `npm run lines` for the lists alone. All of them run, several side by side, and every red one is named at the end.
// One after the other the first red hid the rest: on 27 December somebody ran the whole check four times for four rules of a second each.
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import path from 'node:path';

export interface Rule { name: string; run: string[]; /** It measures time, so nothing runs beside it. */ alone?: true; /** Not in `lines`. */ quick?: true }
export interface Red { name: string; out: string }
const root = path.resolve(import.meta.dirname, '../..'), node = (...a: string[]) => ['node', ...a];
export const RULES: Rule[] = [
  ...['packages/engine/tools/breaks.mjs', 'apps/web/e2e/breaks.mjs', 'workers/breaks.mjs', 'workers/count-breaks.mjs', 'tools/safe/breaks.mjs', 'packages/sync/tools/mutate.ts', 'apps/android/breaks.mjs'].map((f) => ({ name: `the planted faults of ${f}`, run: node(f, '--lines') })),
  ...['held', 'called', 'clocks', 'slashes', 'kept'].map((n) => ({ name: `tools/safe/${n}.ts`, run: node(`tools/safe/${n}.ts`) })),
  { name: 'who may import whom', run: node('--test', 'packages/core/test/imports.test.ts') },
  { name: 'the rules for workflows', run: node('--test', 'tools/safe/test/workflows.test.ts') },
  { name: 'types', quick: true, run: ['npm', 'run', '-s', 'types'] },
  { name: 'lint', quick: true, run: ['npm', 'run', '-s', 'lint', '--', '--diagnostic-level=error'] },
  { name: 'saved answers', quick: true, run: node('tools/safe/stale.ts') },
  { name: 'the opening and its limits', quick: true, alone: true, run: ['npm', 'run', '-s', 'opening', '-w', '@vidura/web'] },
];

const one = ([cmd, ...args]: string[], cwd: string) => new Promise<{ code: number; out: string }>((done) => { const p = spawn(cmd, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] }), out: Buffer[] = []; for (const s of [p.stdout, p.stderr]) s.on('data', (d: Buffer) => out.push(d)); p.on('error', (e) => done({ code: 1, out: String(e) })); p.on('close', (code) => done({ code: code ?? 1, out: Buffer.concat(out).toString() })); });
/** Runs all of `rules`, whatever becomes of the others, and answers with the red ones. */
export async function all(rules: Rule[], lanes = Math.max(1, availableParallelism()), cwd = root, say: (line: string) => void = () => {}): Promise<Red[]> {
  const red: Red[] = []; let next = 0; const beside = rules.filter((r) => !r.alone), take = async (r: Rule) => { const t = Date.now(), { code, out } = await one(r.run, cwd); say(`${code ? 'RED ' : 'ok  '} ${r.name}, ${((Date.now() - t) / 1000).toFixed(1)} s`); if (code) red.push({ name: r.name, out }); else for (const l of out.split('\n')) if (l.startsWith('GROWN')) say(`     ${l}`); };
  await Promise.all(Array.from({ length: Math.min(lanes, beside.length) }, async () => { while (next < beside.length) await take(beside[next++]); }));
  for (const r of rules.filter((x) => x.alone)) await take(r);
  return red;
}

if (import.meta.main) {
  const rules = process.argv[2] === 'lines' ? RULES.filter((r) => !r.quick) : RULES, say = (s: string) => { process.stdout.write(`${s}\n`); }, red = await all(rules, undefined, root, say);
  for (const r of red) say(`\n---- ${r.name}\n${r.out.trim().split('\n').slice(-40).join('\n')}`);
  say(red.length ? `\n${red.length} of ${rules.length} are red: ${red.map((r) => r.name).join('; ')}` : `All ${rules.length} are green`); process.exit(red.length ? 1 : 0);
}
