// The reader of the device before and after a change, over every sentence in `evals/`: what is read otherwise, line by line. For whoever changes a rule of the reader, before it is called done.
//   node tools/read-both.ts [origin/build/step9]        beside which commit; left out: the last one
// It says what changed and not what is right: read every line of it.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..'), ref = process.argv[2] ?? 'HEAD', old = mkdtempSync(path.join(tmpdir(), 'read-both-')); process.on('exit', () => rmSync(old, { recursive: true, force: true }));
execFileSync('tar', ['-x', '-C', old], { input: execFileSync('git', ['archive', ref, 'packages'], { cwd: root, maxBuffer: 1 << 30 }) });
cpSync(path.join(root, 'node_modules/@vidura'), path.join(old, 'node_modules/@vidura'), { recursive: true, verbatimSymlinks: true });      // links to packages/..., which are the old ones there

const said = new Set<string>(), look = (dir: string): void => {
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    const at = path.join(dir, f.name); if (f.isDirectory()) { if (f.name !== 'trials' && f.name !== 'recorded') look(at); continue; } if (!f.name.endsWith('.jsonl')) continue;
    for (const line of readFileSync(at, 'utf8').split('\n')) { if (!line.trim()) continue; const o = JSON.parse(line) as Record<string, unknown>; for (const k of ['text', 'said', 'q', 'question', 's']) if (typeof o[k] === 'string') said.add(o[k]); }
  }
};
look(path.join(root, 'evals'));
type Read = (s: string, o: { today: string; names: string[] }) => unknown;
const reader = async (at: string): Promise<Read> => (await import(path.join(at, 'packages/assistant/src/reader.ts')) as { read: Read }).read, [was, is] = [await reader(old), await reader(root)];
const read = (r: Read, s: string): string => { try { return JSON.stringify(r(s, { today: '2026-12-17', names: ['Kiran', 'Asha'] }), (_, v: unknown) => (v === '' ? undefined : v)) ?? 'null'; } catch (e) { return `ends with ${(e as Error).name}`; } };
let n = 0; for (const s of said) { const [a, b] = [read(was, s), read(is, s)]; if (a !== b) { n++; process.stdout.write(`\n${s}\n  before: ${a}\n  now:    ${b}\n`); } }
process.stdout.write(`\n${said.size} sentences, ${n} are read otherwise than at ${ref}\n`);
